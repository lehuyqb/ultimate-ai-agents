import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { Task, TaskResult, TaskInputSchema, TaskOutputSchema } from '@ultimate-ai-agents/contracts';
import { createResearcherWorker, createResultsQueue, TaskJob, ResultJob } from '@ultimate-ai-agents/queue';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { WebSearchTool, SchemaValidator } from '@ultimate-ai-agents/toolbelt';

@Injectable()
export class ResearcherProcessor {
  private readonly logger = new Logger(ResearcherProcessor.name);
  private readonly llm: OpenAIAdapter;
  private readonly webSearch: WebSearchTool;
  private readonly worker: any;
  private readonly resultsQueue: any;

  constructor(private readonly configService: ConfigService) {
    this.llm = OpenAIAdapter.create({
      apiKey: configService.get('openai.apiKey'),
      model: configService.get('openai.model'),
    });
    
    this.webSearch = new WebSearchTool();
    
    // Create results queue for sending results back to orchestrator
    this.resultsQueue = createResultsQueue();
    
    // Create BullMQ worker
    this.worker = createResearcherWorker(async (job: Job<TaskJob>) => {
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

    this.logger.log(`Processing researcher task ${task.id} for run ${runId} (attempt ${attempt})`);
    
    // Debug: Log the task payload
    this.logger.log(`Task payload: ${JSON.stringify(task.payload)}`);
    this.logger.log(`Task type: ${task.type}`);
    this.logger.log(`Task description: ${task.description}`);

    try {
      // Validate input
      const inputValidation = SchemaValidator.validate(TaskInputSchema, task.payload);
      if (!inputValidation.success) {
        this.logger.error(`Input validation failed: ${JSON.stringify(inputValidation.errors)}`);
        this.logger.error(`Expected schema: ${JSON.stringify(TaskInputSchema.shape)}`);
        throw new Error(`Invalid input: ${inputValidation.errors?.join(', ')}`);
      }

      const input = inputValidation.data!;

      // Execute research
      const searchResults = await this.webSearch.search(input.topic, {
        maxResults: input.topK,
      });

      // Generate summary using LLM
      const summary = await this.generateSummary(input.topic, searchResults);
      this.logger.log(`Summary: ${summary}`);
      // Validate output
      const output = {
        items: searchResults.map(result => ({
          name: result.title,
          url: result.url,
          summary: summary,
          source: result.source,
        })),
      };

      const outputValidation = SchemaValidator.validate(TaskOutputSchema, output);
      if (!outputValidation.success) {
        throw new Error(`Invalid output: ${outputValidation.errors?.join(', ')}`);
      }

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      // Calculate costs (simplified)
      const cost = this.estimateCost(task.budgetUSD);
      const tokens = this.estimateTokens(summary);

      const result: TaskResult = {
        taskId: task.id,
        ok: true,
        output,
        cost,
        tokens,
        startedAt: startTime,
        finishedAt: endTime,
        metadata: {
          searchResults: searchResults.length,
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

  private async generateSummary(topic: string, searchResults: any[]): Promise<string> {
    const prompt = `Based on the following search results about "${topic}", provide a concise summary:

${searchResults.map((result, index) => `${index + 1}. ${result.title} (${result.source})
   ${result.snippet}`).join('\n\n')}

Summary:`;

    const response = await this.llm.generateText(prompt, {
      maxTokens: 2000,
    });

    return response.text;
  }

  private estimateCost(budgetUSD: number): number {
    // Simple cost estimation - in production, calculate based on actual usage
    return Math.min(budgetUSD * 0.8, 0.50);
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
