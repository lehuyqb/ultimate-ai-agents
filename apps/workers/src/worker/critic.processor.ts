import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { Task, TaskResult, CriticInputSchema, CriticOutputSchema } from '@ultimate-ai-agents/contracts';
import { createCriticWorker, createResultsQueue, TaskJob, ResultJob } from '@ultimate-ai-agents/queue';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { SchemaValidator } from '@ultimate-ai-agents/toolbelt';

@Injectable()
export class CriticProcessor {
  private readonly logger = new Logger(CriticProcessor.name);
  private readonly llm: OpenAIAdapter;
  private readonly worker: any;
  private readonly resultsQueue: any;

  constructor(private readonly configService: ConfigService) {
    this.llm = OpenAIAdapter.create({
      apiKey: configService.get('openai.apiKey'),
      model: configService.get('openai.model'),
    });
    
    // Create results queue for sending results back to orchestrator
    this.resultsQueue = createResultsQueue();
    
    // Create BullMQ worker
    this.worker = createCriticWorker(async (job: Job<TaskJob>) => {
      return this.processTask(job);
    });

    this.setupWorkerEvents();
  }

  private setupWorkerEvents(): void {
    this.worker.on('completed', async (job: Job<TaskJob>, result: TaskResult) => {
      this.logger.log(`Task ${job.data.task.id} completed successfully`);
      
      // Send result back to orchestrator via results queue
      try {
        const resultJob: ResultJob = {
          result,
          runId: job.data.runId,
        };
        
        await this.resultsQueue.add(`result-${result.taskId}`, resultJob);
        this.logger.log(`Sent task result for ${result.taskId} to results queue`);
      } catch (error) {
        this.logger.error(`Failed to send result for task ${result.taskId}:`, error);
      }
    });

    this.worker.on('failed', async (job: Job<TaskJob>, err: Error) => {
      this.logger.error(`Task ${job.data.task.id} failed:`, err);
      
      // Send failed result back to orchestrator
      try {
        const failedResult: TaskResult = {
          taskId: job.data.task.id,
          ok: false,
          error: err.message,
          cost: 0,
          tokens: 0,
          startedAt: new Date(),
          finishedAt: new Date(),
          metadata: {
            errorType: err.constructor.name,
          },
        };
        
        const resultJob: ResultJob = {
          result: failedResult,
          runId: job.data.runId,
        };
        
        await this.resultsQueue.add(`result-${failedResult.taskId}`, resultJob);
        this.logger.log(`Sent failed result for task ${failedResult.taskId} to results queue`);
      } catch (error) {
        this.logger.error(`Failed to send failed result for task ${job.data.task.id}:`, error);
      }
    });

    this.worker.on('error', (err: Error) => {
      this.logger.error('Worker error:', err);
    });
  }

  async processTask(job: Job<TaskJob>): Promise<TaskResult> {
    const { task, runId, attempt } = job.data;
    const startTime = new Date();

    this.logger.log(`Processing critic task ${task.id} for run ${runId} (attempt ${attempt})`);
    
    // Debug: Log the task payload
    this.logger.log(`Task payload: ${JSON.stringify(task.payload)}`);
    this.logger.log(`Task type: ${task.type}`);
    this.logger.log(`Task description: ${task.description}`);

    try {
      // Validate input
      const inputValidation = SchemaValidator.validate(CriticInputSchema, task.payload);
      if (!inputValidation.success) {
        this.logger.error(`Input validation failed: ${JSON.stringify(inputValidation.errors)}`);
        this.logger.error(`Expected schema: ${JSON.stringify(CriticInputSchema.shape)}`);
        throw new Error(`Invalid input: ${inputValidation.errors?.join(', ')}`);
      }

      const input = inputValidation.data!;

      // Review and improve the draft
      const reviewResult = await this.reviewDraft(input.draft, input.rules);
      this.logger.log(`Review completed with ${reviewResult.issues.length} issues found`);

      // Validate output
      const output = {
        finalReport: reviewResult.finalReport,
        issues: reviewResult.issues,
      };

      const outputValidation = SchemaValidator.validate(CriticOutputSchema, output);
      if (!outputValidation.success) {
        throw new Error(`Invalid output: ${outputValidation.errors?.join(', ')}`);
      }

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      // Calculate costs (simplified)
      const cost = this.estimateCost(task.budgetUSD);
      const tokens = this.estimateTokens(reviewResult.finalReport);

      const result: TaskResult = {
        taskId: task.id,
        ok: true,
        output,
        cost,
        tokens,
        startedAt: startTime,
        finishedAt: endTime,
        metadata: {
          issuesFound: reviewResult.issues.length,
          duration: `${duration}ms`,
          attempt,
        },
      };

      this.logger.log(`Task ${task.id} completed successfully in ${duration}ms`);
      return result;

    } catch (error) {
      this.logger.error(`Task ${task.id} failed:`, error);

      const endTime = new Date();
      const result: TaskResult = {
        taskId: task.id,
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        cost: 0,
        tokens: 0,
        startedAt: startTime,
        finishedAt: endTime,
        metadata: {
          attempt,
          errorType: error instanceof Error ? error.constructor.name : 'Unknown',
        },
      };

      return result;
    }
  }

  private async reviewDraft(draft: string, rules: string[]): Promise<{ finalReport: string; issues: Array<{ type: string; message: string; location?: string }> }> {
    const rulesText = rules.join(', ');
    
    const prompt = `Please review the following draft report and improve it based on these criteria: ${rulesText}

Draft Report:
${draft}

Please:
1. Identify any issues with facts, style, or consistency
2. Improve the overall quality while maintaining the original content
3. Provide a final improved version
4. List any specific issues you found

Respond in the following JSON format:
{
  "finalReport": "improved report text here",
  "issues": [
    {
      "type": "fact|style|consistency",
      "message": "description of the issue",
      "location": "optional location reference"
    }
  ]
}`;

    const response = await this.llm.generateText(prompt, {
      maxTokens: 6000,
    });

    try {
      const result = JSON.parse(response.text);
      return {
        finalReport: result.finalReport || draft,
        issues: result.issues || [],
      };
    } catch (parseError) {
      this.logger.warn('Failed to parse critic response as JSON, using original draft');
      return {
        finalReport: draft,
        issues: [{
          type: 'style',
          message: 'Unable to parse critic response',
        }],
      };
    }
  }

  private estimateCost(budgetUSD: number): number {
    // Simple cost estimation - in production, calculate based on actual usage
    return Math.min(budgetUSD * 0.8, 1.00);
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  async onModuleDestroy() {
    if (this.worker) {
      await this.worker.close();
    }
    if (this.resultsQueue) {
      await this.resultsQueue.close();
    }
  }
}
