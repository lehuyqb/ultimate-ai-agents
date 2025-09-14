import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrchestrateRequest, OrchestrateResponse } from './orchestrate.dto';
import { ExecutionConfig, FinalAggregation, Plan } from '@ultimate-ai-agents/contracts';
import { createResultsQueue, ResultJob } from '@ultimate-ai-agents/queue';
import { AppWebSocketGateway } from '../websocket/websocket.gateway';

@Injectable()
export class OrchestrateService {
  private readonly logger = new Logger(OrchestrateService.name);
  private readonly resultsQueue = createResultsQueue();

  constructor(
    private readonly configService: ConfigService,
    private readonly webSocketGateway: AppWebSocketGateway,
  ) {}

  public async callOrchestrator(path: string, method: string = 'GET', body?: any): Promise<any> {
    const orchestratorUrl = this.configService.get('api.orchestratorUrl') || 'http://localhost:3001';
    const url = `${orchestratorUrl}/${path}`;
    
    this.logger.log(`Calling orchestrator: ${method} ${url}`);
    
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json'
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(10 * 60 * 1000) // 10 minute timeout
    });

    if (!response.ok) {
      const error = await response.text();
      this.logger.error(`Orchestrator call failed: ${error}`);
      throw new Error(`Failed to call orchestrator: ${response.statusText}`);
    }

    return response.json();
  }

  async createRun(request: OrchestrateRequest): Promise<OrchestrateResponse> {
    try {
      this.logger.log(`Creating run for goal: ${request.goal}`);

      // Generate run ID
      // const runId = this.generateRunId();

      // Call orchestrator service to create run
      const orchestratorUrl = this.configService.get('api.orchestratorUrl') || 'http://localhost:3001';
      this.logger.log(`Orchestrator URL: ${orchestratorUrl}`);
      const response = await fetch(`${orchestratorUrl}/v1/orchestrate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`Failed to create run: ${response.statusText}`);
      }

      const { runId } = await response.json() as { runId: string };

      // Enqueue initial tasks if plan provided
      if (request.plan) {
        await this.resultsQueue.add('process-plan', {
          runId,
          plan: request.plan as Plan,
          budgetUSD: request.budgetUSD,
          maxDepth: request.maxDepth || undefined,
          maxChildren: request.maxChildren,
          goal: request.goal,
          result: null as any,
        } as ResultJob);
      }

      // For now, simulate the process
      const status = 'PENDING';
      const message = 'Run created successfully';

      this.logger.log(`Run ${runId} created with status: ${status}`);

      // Emit WebSocket event for run creation
      this.webSocketGateway.emitRunStatusUpdate(runId, status, message);

      // Simulate status progression for demo
      setTimeout(() => {
        this.webSocketGateway.emitRunStatusUpdate(runId, 'RUNNING', 'Run started processing');
        // Start demo simulation
        this.startDemoSimulation(runId);
      }, 2000);

      return {
        runId,
        status,
        message,
      };
    } catch (error) {
      this.logger.error('Failed to create run:', error);
      throw new Error(`Failed to create run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getRunStatus(runId: string): Promise<OrchestrateResponse> {
    try {
      this.logger.log(`Getting status for run: ${runId}`);

      // TODO: In a real implementation, this would:
      // 1. Query the database for run status
      // 2. Return current status and progress

      // For now, return mock status
      return {
        runId,
        status: 'RUNNING',
        message: 'Run is in progress',
      };
    } catch (error) {
      this.logger.error(`Failed to get status for run ${runId}:`, error);
      throw new Error(`Failed to get run status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getRunResult(runId: string): Promise<any> {
    try {
      this.logger.log(`Getting result for run: ${runId}`);

      // TODO: In a real implementation, this would:
      // 1. Query the database for run results
      // 2. Return final output and metadata

      // For now, return mock result
      return {
        runId,
        status: 'COMPLETED',
        result: {
          summary: 'This is a mock result for demonstration purposes.',
          metadata: {
            totalCost: 0.50,
            totalTokens: 1000,
            duration: '2 minutes',
          },
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get result for run ${runId}:`, error);
      throw new Error(`Failed to get run result: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private generateRunId(): string {
    // Simple ID generation - in production, use a proper UUID library
    return `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async validatePlan(plan: Plan): Promise<boolean> {
    // TODO: Implement plan validation
    // - Check task dependencies form a valid DAG
    // - Validate budget constraints
    // - Ensure all required fields are present
    return true;
  }

  private async enqueueInitialTasks(runId: string, plan: Plan): Promise<void> {
    // TODO: Implement initial task enqueuing
    // - Find root tasks (no dependencies)
    // - Enqueue them to appropriate queues
    this.logger.log(`Enqueuing initial tasks for run: ${runId}`);
  }

  // Demo method to simulate task updates
  async simulateTaskUpdates(runId: string): Promise<void> {
    const tasks = [
      { id: 'task_1', type: 'researcher', description: 'Research topic information' },
      { id: 'task_2', type: 'writer', description: 'Write comprehensive report' },
      { id: 'task_3', type: 'critic', description: 'Review and improve report' },
    ];

    // Simulate task progression
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      
      // Task started
      setTimeout(() => {
        this.webSocketGateway.emitTaskUpdate(runId, task.id, 'RUNNING');
      }, (i + 1) * 3000);

      // Task completed
      setTimeout(() => {
        this.webSocketGateway.emitTaskUpdate(runId, task.id, 'COMPLETED', {
          cost: 0.15,
          tokens: 500,
          startedAt: new Date().toISOString(),
          finishedAt: new Date().toISOString(),
        });
      }, (i + 1) * 3000 + 2000);
    }

    // Simulate run completion
    setTimeout(() => {
      this.webSocketGateway.emitRunStatusUpdate(runId, 'COMPLETED', 'All tasks completed successfully');
      this.webSocketGateway.emitRunCompleted(runId, 'This is a comprehensive report generated by AI agents...', {
        totalCost: 0.45,
        totalTokens: 1500,
        taskCount: 3,
        completedTasks: 3,
      });
    }, tasks.length * 3000 + 3000);
  }

  // Method to trigger demo simulation
  async startDemoSimulation(runId: string): Promise<void> {
    this.logger.log(`Starting demo simulation for run: ${runId}`);
    await this.simulateTaskUpdates(runId);
  }

  // Method to delete/cancel a run
  async deleteRun(runId: string): Promise<void> {
    try {
      this.logger.log(`Deleting run: ${runId}`);

      // TODO: In a real implementation, this would:
      // 1. Cancel any running tasks
      // 2. Remove from database
      // 3. Clean up resources

      // For now, emit WebSocket event for run cancellation
      this.webSocketGateway.emitRunStatusUpdate(runId, 'CANCELLED', 'Run cancelled by user');
      this.webSocketGateway.emitRunFailed(runId, 'Run was cancelled by user');

      this.logger.log(`Run ${runId} deleted successfully`);
    } catch (error) {
      this.logger.error(`Failed to delete run ${runId}:`, error);
      throw new Error(`Failed to delete run: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Method to handle run completion notifications from orchestrator
  async handleRunCompleted(runId: string, finalOutput?: any, metadata?: any): Promise<void> {
    try {
      this.logger.log(`Handling run completion for ${runId}`);

      // Emit WebSocket events for run completion
      this.webSocketGateway.emitRunStatusUpdate(runId, 'COMPLETED', 'All tasks completed successfully');
      this.webSocketGateway.emitRunCompleted(runId, finalOutput, metadata);

      this.logger.log(`Successfully handled run completion for ${runId}`);
    } catch (error) {
      this.logger.error(`Failed to handle run completion for ${runId}:`, error);
      throw error;
    }
  }

  // Method to handle run status update notifications from orchestrator
  async handleRunStatusUpdate(runId: string, status: string, message: string): Promise<void> {
    try {
      this.logger.log(`Handling run status update for ${runId}: ${status}`);

      // Emit WebSocket event for status update
      this.webSocketGateway.emitRunStatusUpdate(runId, status, message);

      this.logger.log(`Successfully handled run status update for ${runId}: ${status}`);
    } catch (error) {
      this.logger.error(`Failed to handle run status update for ${runId}:`, error);
      throw error;
    }
  }
 
}
