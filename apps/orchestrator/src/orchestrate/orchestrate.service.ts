import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrchestrateRequest, OrchestrateResponse } from './orchestrate.dto';
import { Plan } from '@ultimate-ai-agents/contracts';
import { RunsRepository } from '../storage/runs.repository';
import { PlannerService } from '../planner/planner.service';
import { SchedulerService } from '../scheduler/scheduler.service';
import { createQueue } from '@ultimate-ai-agents/queue';

@Injectable()
export class OrchestrateService {
  private readonly logger = new Logger(OrchestrateService.name);
  private readonly taskQueue = createQueue('tasks');

  constructor(
    private readonly configService: ConfigService,
    private readonly runsRepository: RunsRepository,
    private readonly plannerService: PlannerService,
    private readonly schedulerService: SchedulerService,
  ) {}

  async createRun(request: OrchestrateRequest): Promise<OrchestrateResponse> {
    try {
      this.logger.log(`Creating run for goal: ${request.goal}`);

      let plan: Plan | undefined = request.plan;

      // Generate plan if not provided
      if (!plan) {
        this.logger.log('No plan provided, generating plan...');
        plan = await this.plannerService.generatePlan(request.goal);
      }

      // Create run in database
      const runId = await this.runsRepository.createRun(request.goal, plan);

      // Update run status to RUNNING
      await this.runsRepository.updateRunStatus(runId, 'RUNNING');

      // Schedule tasks if plan is provided
      if (plan) {
        await this.scheduleTasks(runId, plan);
      }

      this.logger.log(`Run ${runId} created successfully`);

      return {
        runId,
        status: 'RUNNING',
        message: 'Run created and started successfully',
      };
    } catch (error) {
      this.logger.error('Failed to create run:', error);
      throw new Error(`Failed to create run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async scheduleTasks(runId: string, plan: Plan): Promise<void> {
    try {
      this.logger.log(`Scheduling ${plan.plan.length} tasks for run ${runId}`);

      // Create tasks in database
      for (const task of plan.plan) {
        await this.runsRepository.createTask(runId, task);
      }

      // Start the run with the scheduler
      await this.schedulerService.startRun(runId, plan);

      this.logger.log(`Successfully scheduled tasks for run ${runId}`);
    } catch (error) {
      this.logger.error(`Failed to schedule tasks for run ${runId}:`, error);
      throw error;
    }
  }

  async getRunStatus(runId: string): Promise<OrchestrateResponse> {
    try {
      this.logger.log(`Getting status for run: ${runId}`);

      const run = await this.runsRepository.getRun(runId);
      
      if (!run) {
        throw new Error(`Run ${runId} not found`);
      }

      return {
        runId,
        status: run.status,
        message: `Run is ${run.status.toLowerCase()}`,
      };
    } catch (error) {
      this.logger.error(`Failed to get status for run ${runId}:`, error);
      throw new Error(`Failed to get run status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getRunResult(runId: string): Promise<any> {
    try {
      this.logger.log(`Getting result for run: ${runId}`);

      const run = await this.runsRepository.getRun(runId);
      
      if (!run) {
        throw new Error(`Run ${runId} not found`);
      }

      const taskResults = await this.runsRepository.getTaskResults(runId);

      // Extract final output from the stored result
      let finalOutput = null;
      if (run.finalOutput) {
        if (typeof run.finalOutput === 'string') {
          finalOutput = run.finalOutput;
        } else if (typeof run.finalOutput === 'object' && run.finalOutput !== null) {
          // Handle aggregated result object - cast to any to access properties
          const outputObj = run.finalOutput as any;
          finalOutput = outputObj.finalReport || 
                       outputObj.report || 
                       outputObj.summary || 
                       outputObj.content ||
                       JSON.stringify(run.finalOutput, null, 2);
        }
      }

      return {
        runId,
        status: run.status,
        finalOutput,
        taskResults: Array.from(taskResults.entries()),
        metadata: {
          totalCost: run.tasks.reduce((sum, task) => sum + (task.result?.cost || 0), 0),
          totalTokens: run.tasks.reduce((sum, task) => sum + (task.result?.tokens || 0), 0),
          taskCount: run.tasks.length,
          completedTasks: run.tasks.filter(t => t.status === 'COMPLETED').length,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get result for run ${runId}:`, error);
      throw new Error(`Failed to get run result: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getRunTasks(runId: string): Promise<any[]> {
    try {
      this.logger.log(`Getting tasks for run: ${runId}`);

      const run = await this.runsRepository.getRun(runId);
      
      if (!run) {
        throw new Error(`Run ${runId} not found`);
      }

      return run.tasks.map(task => ({
        id: task.id,
        type: task.type,
        description: task.description,
        status: task.status,
        budgetUSD: task.budgetUSD,
        tools: task.tools,
        deps: task.deps,
        payload: task.payload,
        result: task.result ? {
          ok: task.result.ok,
          cost: task.result.cost,
          tokens: task.result.tokens,
          startedAt: task.result.startedAt,
          finishedAt: task.result.finishedAt,
          error: task.result.error,
        } : null,
      }));
    } catch (error) {
      this.logger.error(`Failed to get tasks for run ${runId}:`, error);
      throw new Error(`Failed to get run tasks: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getAllRuns(): Promise<any[]> {
    try {
      this.logger.log('Getting all runs');

      const runs = await this.runsRepository.getAllRuns();

      return runs.map(run => ({
        id: run.id,
        goal: run.goal,
        status: run.status,
        budgetUSD: run.budgetUSD,
        totalCost: run.totalCost,
        totalTokens: run.totalTokens,
        startedAt: run.startedAt,
        finishedAt: run.finishedAt,
        taskCount: run.tasks.length,
        completedTasks: run.tasks.filter(t => t.status === 'COMPLETED').length,
      }));
    } catch (error) {
      this.logger.error('Failed to get all runs:', error);
      throw new Error(`Failed to get all runs: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async deleteRun(runId: string): Promise<void> {
    try {
      this.logger.log(`Deleting run: ${runId}`);

      // Check if run exists
      const run = await this.runsRepository.getRun(runId);
      if (!run) {
        throw new Error(`Run ${runId} not found`);
      }

      // Delete run from repository
      await this.runsRepository.deleteRun(runId);

      this.logger.log(`Successfully deleted run ${runId}`);
    } catch (error) {
      this.logger.error(`Failed to delete run ${runId}:`, error);
      throw new Error(`Failed to delete run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generatePlan(goal: string): Promise<any> {
    try {
      this.logger.log(`Generating plan for goal: ${goal}`);
      const plan = await this.plannerService.generatePlan(goal);
      this.logger.log(`Generated plan with ${plan.plan.length} tasks`);
      return plan;
    } catch (error) {
      this.logger.error('Failed to generate plan:', error);
      throw new Error(`Failed to generate plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
