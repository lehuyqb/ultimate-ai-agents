import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Task, TaskResult, Plan } from '@ultimate-ai-agents/contracts';
import { 
  createResearcherQueue, 
  createWriterQueue, 
  createCriticQueue,
  createMarketerQueue,
  createProjectManagerQueue,
  createEngineerQueue,
  createDesignerQueue,
  createAnalystQueue,
  createResultsQueue,
  createResultsWorker,
  TaskJob,
  ResultJob 
} from '@ultimate-ai-agents/queue';
import { PolicyEnforcer } from '@ultimate-ai-agents/toolbelt';
import { DependencyResolver } from './deps-resolver';
import { RunsRepository } from '../storage/runs.repository';
import { ApiClientService } from '../communication/api-client.service';
import { AggregatorService } from '../aggregator/aggregator.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private readonly policyEnforcer: PolicyEnforcer;
  private readonly researcherQueue = createResearcherQueue();
  private readonly writerQueue = createWriterQueue();
  private readonly criticQueue = createCriticQueue();
  private readonly marketerQueue = createMarketerQueue();
  private readonly projectManagerQueue = createProjectManagerQueue();
  private readonly engineerQueue = createEngineerQueue();
  private readonly designerQueue = createDesignerQueue();
  private readonly analystQueue = createAnalystQueue();
  private readonly resultsQueue = createResultsQueue();
  private readonly resultsWorker: any;
  private readonly dependencyResolvers = new Map<string, DependencyResolver>();
  private readonly runBudgets = new Map<string, number>();

  constructor(
    private readonly configService: ConfigService,
    private readonly runsRepository: RunsRepository,
    private readonly apiClientService: ApiClientService,
    private readonly aggregatorService: AggregatorService
  ) {
    this.policyEnforcer = new PolicyEnforcer({
      maxDepth: configService.get('system.maxDepth'),
      maxChildren: configService.get('system.maxChildren'),
      globalBudgetUSD: configService.get('system.globalBudgetUSD'),
    });

    // Create results worker to process task results from workers
    this.resultsWorker = createResultsWorker(async (job: any) => {
      return this.processTaskResult(job);
    });

    this.setupResultsWorkerEvents();
    this.logger.log('Results worker initialized and ready to process task results');
  }

  async startRun(runId: string, plan: Plan): Promise<void> {
    try {
      this.logger.log(`Starting run ${runId} with ${plan.plan.length} tasks`);

      // Initialize dependency resolver
      const resolver = new DependencyResolver(plan.plan);
      this.dependencyResolvers.set(runId, resolver);

      // Initialize budget tracking
      this.runBudgets.set(runId, plan.executionConfig.globalBudgetUSD);

      // Enqueue initial tasks (those with no dependencies)
      const readyTasks = resolver.getReadyTasks();
      await this.enqueueTasks(runId, readyTasks);

      this.logger.log(`Run ${runId} started with ${readyTasks.length} initial tasks`);
    } catch (error) {
      this.logger.error(`Failed to start run ${runId}:`, error);
      throw new Error(`Failed to start run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private setupResultsWorkerEvents(): void {
    this.resultsWorker.on('completed', (job: any) => {
      this.logger.log(`Result job ${job.id} processed successfully`);
    });

    this.resultsWorker.on('failed', (job: any, err: Error) => {
      this.logger.error(`Result job ${job.id} failed:`, err);
    });

    this.resultsWorker.on('error', (err: Error) => {
      this.logger.error('Results worker error:', err);
    });

    this.resultsWorker.on('ready', () => {
      this.logger.log('Results worker is ready and listening for jobs');
    });

    this.resultsWorker.on('active', (job: any) => {
      this.logger.log(`Results worker processing job ${job.id}`);
    });
  }

  private async processTaskResult(job: any): Promise<void> {
    this.logger.log(`Results worker received job: ${JSON.stringify(job.data)}`);
    
    const { result, runId } = job.data as ResultJob;
    
    this.logger.log(`Processing task result for task ${result.taskId} in run ${runId}`);
    this.logger.log(`Task result details: ok=${result.ok}, cost=${result.cost}, tokens=${result.tokens}`);
    
    try {
      await this.handleTaskResult(runId, result);
      this.logger.log(`Successfully processed task result for task ${result.taskId}`);
    } catch (error) {
      this.logger.error(`Failed to process task result for task ${result.taskId}:`, error);
      throw error;
    }
  }

  async handleTaskResult(runId: string, result: TaskResult): Promise<void> {
    try {
      this.logger.log(`Processing result for task ${result.taskId} in run ${runId}`);

      const resolver = this.dependencyResolvers.get(runId);
      if (!resolver) {
        throw new Error(`No dependency resolver found for run ${runId}`);
      }

      // Save task result to database
      await this.runsRepository.saveTaskResult(result);
      this.logger.log(`Saved task result for task ${result.taskId} to database`);

      // Update task status in database
      await this.runsRepository.updateTaskStatus(result.taskId, result.ok ? 'COMPLETED' : 'FAILED');

      // Update budget
      const currentBudget = this.runBudgets.get(runId) || 0;
      this.runBudgets.set(runId, currentBudget - result.cost);

      // Mark task as completed
      if (result.ok) {
        resolver.markTaskCompleted(result.taskId, result);
      } else {
        resolver.markTaskFailed(result.taskId, result.error || 'Unknown error');
      }

      // Find newly ready tasks
      const readyTasks = resolver.getReadyTasks();
      this.logger.log(`Found ${readyTasks.length} ready tasks after completing task ${result.taskId}`);
      
      // Log task payloads for debugging
      for (const task of readyTasks) {
        this.logger.log(`Ready task ${task.id} (${task.type}) payload: ${JSON.stringify(task.payload)}`);
      }
      
      await this.enqueueTasks(runId, readyTasks);

      // Check if run is complete
      if (resolver.isAllCompleted()) {
        this.logger.log(`Run ${runId} completed successfully`);
        await this.completeRun(runId);
      }

      this.logger.log(`Processed result for task ${result.taskId}, ${readyTasks.length} new tasks ready`);
    } catch (error) {
      this.logger.error(`Failed to handle task result for run ${runId}:`, error);
      throw new Error(`Failed to handle task result: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async enqueueTasks(runId: string, tasks: Task[]): Promise<void> {
    for (const task of tasks) {
      try {
        // Debug: Log task details before enqueueing
        this.logger.log(`Enqueueing task ${task.id} (${task.type}) for run ${runId}`);
        this.logger.log(`Task payload: ${JSON.stringify(task.payload)}`);
        this.logger.log(`Task description: ${task.description}`);
        
        // Validate task against policies
        const validation = this.policyEnforcer.validateTask(task);
        if (!validation.allowed) {
          this.logger.warn(`Task ${task.id} failed validation: ${validation.reasons.join(', ')}`);
          continue;
        }

        // Check budget
        const currentBudget = this.runBudgets.get(runId) || 0;
        if (task.budgetUSD > currentBudget) {
          this.logger.warn(`Task ${task.id} exceeds remaining budget: $${task.budgetUSD} > $${currentBudget}`);
          continue;
        }

        // Enqueue task based on type
        const job: TaskJob = {
          task,
          runId,
          attempt: 0,
        };

        switch (task.type) {
          case 'researcher':
            await this.researcherQueue.add(task.id, job);
            break;
          case 'writer':
            await this.writerQueue.add(task.id, job);
            break;
          case 'critic':
            await this.criticQueue.add(task.id, job);
            break;
          case 'marketer':
            await this.marketerQueue.add(task.id, job);
            break;
          case 'project_manager':
            await this.projectManagerQueue.add(task.id, job);
            break;
          case 'engineer':
            await this.engineerQueue.add(task.id, job);
            break;
          case 'designer':
            await this.designerQueue.add(task.id, job);
            break;
          case 'analyst':
            await this.analystQueue.add(task.id, job);
            break;
          default:
            this.logger.warn(`Unknown task type: ${task.type}`);
            continue;
        }

        this.logger.log(`Enqueued task ${task.id} (${task.type}) for run ${runId}`);
      } catch (error) {
        this.logger.error(`Failed to enqueue task ${task.id}:`, error);
      }
    }
  }

  private async completeRun(runId: string): Promise<void> {
    try {
      this.logger.log(`Completing run ${runId}`);

      // Get run and task results for aggregation
      const run = await this.runsRepository.getRun(runId);
      const taskResults = await this.runsRepository.getTaskResults(runId);
      
      if (!run || !run.plan) {
        throw new Error(`Run ${runId} or plan not found`);
      }

      // Aggregate final output using aggregator service
      let finalOutput = null;
      try {
        // Ensure plan is properly typed
        if (run.plan && typeof run.plan === 'object' && 'plan' in run.plan) {
          const aggregationResult = await this.aggregatorService.aggregateResults(
            runId,
            run.plan as Plan,
            taskResults
          );
          finalOutput = aggregationResult.finalOutput;
          this.logger.log(`Aggregated final output for run ${runId}`);
        } else {
          throw new Error('Invalid plan format');
        }
      } catch (error) {
        this.logger.warn(`Failed to aggregate results for run ${runId}, using fallback:`, error);
        // Fallback: use the last completed task's output
        const lastTaskResult = Array.from(taskResults.values()).pop();
        if (lastTaskResult && lastTaskResult.output) {
          finalOutput = lastTaskResult.output;
        }
      }

      // Update run with final output and status
      await this.runsRepository.updateRunFinalOutput(runId, finalOutput);
      this.logger.log(`Updated run ${runId} with final output and COMPLETED status`);

      // Calculate metadata
      const totalCost = Array.from(taskResults.values()).reduce((sum, result) => sum + result.cost, 0);
      const totalTokens = Array.from(taskResults.values()).reduce((sum, result) => sum + result.tokens, 0);
      const completedTasks = taskResults.size;

      // Notify API service about run completion for WebSocket broadcast
      await this.apiClientService.notifyRunCompleted(runId, finalOutput, {
        totalCost,
        totalTokens,
        taskCount: completedTasks,
        completedTasks,
      });

      // Clean up resources
      this.dependencyResolvers.delete(runId);
      this.runBudgets.delete(runId);

      this.logger.log(`Run ${runId} completed and cleaned up`);
    } catch (error) {
      this.logger.error(`Failed to complete run ${runId}:`, error);
    }
  }

  async getRunStatus(runId: string): Promise<{
    isCompleted: boolean;
    completedTasks: number;
    totalTasks: number;
    remainingBudget: number;
    maxDepth: number;
  }> {
    const resolver = this.dependencyResolvers.get(runId);
    if (!resolver) {
      throw new Error(`No dependency resolver found for run ${runId}`);
    }

    const completedTasks = resolver.getCompletedTasks().length;
    const totalTasks = resolver.getAllTasks().length;
    const remainingBudget = this.runBudgets.get(runId) || 0;

    return {
      isCompleted: resolver.isAllCompleted(),
      completedTasks,
      totalTasks,
      remainingBudget,
      maxDepth: resolver.getMaxDepth(),
    };
  }

  async cancelRun(runId: string): Promise<void> {
    try {
      this.logger.log(`Cancelling run ${runId}`);

      // Remove from tracking
      this.dependencyResolvers.delete(runId);
      this.runBudgets.delete(runId);

      // TODO: Cancel pending tasks in queues
      // TODO: Update run status in database

      this.logger.log(`Run ${runId} cancelled`);
    } catch (error) {
      this.logger.error(`Failed to cancel run ${runId}:`, error);
      throw new Error(`Failed to cancel run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getTaskDependencies(runId: string, taskId: string): Promise<string[]> {
    const resolver = this.dependencyResolvers.get(runId);
    if (!resolver) {
      throw new Error(`No dependency resolver found for run ${runId}`);
    }

    return resolver.getTaskDependencies(taskId);
  }

  async getTaskDependents(runId: string, taskId: string): Promise<string[]> {
    const resolver = this.dependencyResolvers.get(runId);
    if (!resolver) {
      throw new Error(`No dependency resolver found for run ${runId}`);
    }

    return resolver.getTaskDependents(taskId);
  }

  async onModuleDestroy() {
    if (this.resultsWorker) {
      await this.resultsWorker.close();
    }
  }
}
