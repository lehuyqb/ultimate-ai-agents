import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { Task, TaskResult, TaskInputSchema, TaskOutputSchema } from '@ultimate-ai-agents/contracts';
import { createMarketerWorker, createResultsQueue, TaskJob, ResultJob } from '@ultimate-ai-agents/queue';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { WebSearchTool, SchemaValidator } from '@ultimate-ai-agents/toolbelt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MarketerProcessor {
  private readonly logger = new Logger(MarketerProcessor.name);
  private readonly llm: OpenAIAdapter;
  private readonly webSearch: WebSearchTool;
  private readonly worker: any;
  private readonly resultsQueue: any;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService
  ) {
    this.llm = OpenAIAdapter.create({
      apiKey: configService.get('openai.apiKey'),
      model: configService.get('openai.model'),
    });
    
    this.webSearch = new WebSearchTool();
    
    // Create results queue for sending results back to orchestrator
    this.resultsQueue = createResultsQueue();
    
    // Create BullMQ worker
    this.worker = createMarketerWorker(async (job: Job<TaskJob>) => {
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

    this.logger.log(`Processing marketer task ${task.id} for run ${runId} (attempt ${attempt})`);
    
    // Debug: Log the task payload
    this.logger.log(`Task payload: ${JSON.stringify(task.payload)}`);
    this.logger.log(`Task type: ${task.type}`);
    this.logger.log(`Task description: ${task.description}`);

    try {
      // Load the prompt template if promptId is provided
      let systemPrompt = this.getDefaultSystemPrompt();
      if (task.promptId) {
        try {
          const promptTemplate = await this.prisma.promptTemplate.findUnique({
            where: { id: task.promptId },
          });
          
          if (promptTemplate) {
            systemPrompt = promptTemplate.systemPrompt;
            this.logger.log(`Loaded custom prompt template: ${promptTemplate.title}`);
          } else {
            this.logger.warn(`Prompt template ${task.promptId} not found, using default`);
          }
        } catch (error) {
          this.logger.error(`Failed to load prompt template ${task.promptId}:`, error);
        }
      }

      // Validate input
      const inputValidation = SchemaValidator.validate(TaskInputSchema, task.payload);
      if (!inputValidation.success) {
        this.logger.error(`Input validation failed: ${JSON.stringify(inputValidation.errors)}`);
        throw new Error(`Invalid input: ${inputValidation.errors?.join(', ')}`);
      }

      const input = inputValidation.data!;

      // Execute marketing strategy development
      const marketingStrategy = await this.developMarketingStrategy(input, systemPrompt);

      // Validate output
      const output = {
        strategy: marketingStrategy.strategy,
        targetAudience: marketingStrategy.targetAudience,
        channels: marketingStrategy.channels,
        budget: marketingStrategy.budget,
        timeline: marketingStrategy.timeline,
        metrics: marketingStrategy.metrics,
      };

      const outputValidation = SchemaValidator.validate(TaskOutputSchema, output);
      if (!outputValidation.success) {
        throw new Error(`Invalid output: ${outputValidation.errors?.join(', ')}`);
      }

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      // Calculate costs (simplified)
      const cost = this.estimateCost(task.budgetUSD);
      const tokens = this.estimateTokens(marketingStrategy.strategy);

      const result: TaskResult = {
        taskId: task.id,
        ok: true,
        output,
        cost,
        tokens,
        startedAt: startTime,
        finishedAt: endTime,
        metadata: {
          promptTemplateId: task.promptId,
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

  private async developMarketingStrategy(input: any, systemPrompt: string): Promise<any> {
    const prompt = `${systemPrompt}

Based on the following input, develop a comprehensive marketing strategy:

Input: ${JSON.stringify(input, null, 2)}

Please provide a detailed marketing strategy including:
1. Overall strategy and approach
2. Target audience analysis
3. Marketing channels to use
4. Budget allocation recommendations
5. Timeline and milestones
6. Key performance metrics

CRITICAL: You MUST respond with ONLY valid JSON. Do not include markdown formatting, explanations, or additional text. Your response must start with { and end with }.

Format your response as a JSON object with the following structure:
{
  "strategy": "Overall marketing strategy description",
  "targetAudience": {
    "primary": "Primary target audience",
    "secondary": "Secondary target audience",
    "demographics": "Key demographic information"
  },
  "channels": [
    {
      "name": "Channel name",
      "description": "How to use this channel",
      "budget": "Recommended budget allocation"
    }
  ],
  "budget": {
    "total": "Total budget recommendation",
    "breakdown": "Budget breakdown by channel"
  },
  "timeline": {
    "duration": "Campaign duration",
    "phases": ["Phase 1", "Phase 2", "Phase 3"]
  },
  "metrics": [
    {
      "name": "Metric name",
      "description": "What to measure",
      "target": "Target value"
    }
  ]
}

FINAL REMINDER: Your response must be ONLY valid JSON. No markdown, no explanations, no additional text. Start with { and end with }.`;

    const response = await this.llm.generateText(prompt, {
      maxTokens: 3000,
    });

    try {
      // Clean and parse JSON response
      let cleanedText = response.text.trim();
      
      // Remove markdown formatting if present
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Find the first { and last } to extract JSON
      const firstBrace = cleanedText.indexOf('{');
      const lastBrace = cleanedText.lastIndexOf('}');
      
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleanedText = cleanedText.substring(firstBrace, lastBrace + 1);
      }
      
      this.logger.log(`Cleaned JSON text: ${cleanedText}`);
      return JSON.parse(cleanedText);
    } catch (error) {
      this.logger.error('Failed to parse marketing strategy response:', error);
      this.logger.error('Raw response text:', response.text);
      // Fallback response
      return {
        strategy: response.text,
        targetAudience: { primary: "General audience", secondary: "", demographics: "" },
        channels: [{ name: "Digital", description: "Online marketing", budget: "50%" }],
        budget: { total: "$1000", breakdown: "Digital: 50%, Traditional: 30%, Events: 20%" },
        timeline: { duration: "3 months", phases: ["Planning", "Execution", "Analysis"] },
        metrics: [{ name: "ROI", description: "Return on investment", target: "200%" }],
      };
    }
  }

  private getDefaultSystemPrompt(): string {
    return `You are an expert marketing strategist with extensive experience in digital marketing, brand development, and campaign management. Your role is to develop comprehensive marketing strategies that drive business growth and customer engagement.

Key Skills:
- Market analysis and competitive research
- Brand strategy and positioning
- Digital marketing channel optimization
- Campaign planning and execution
- Performance measurement and analytics
- Budget allocation and ROI optimization

Available Tools:
- Market research and analysis
- Content creation and strategy
- Social media marketing
- Email marketing
- SEO and SEM
- Analytics and reporting

Instructions:
1. Analyze the provided input thoroughly
2. Develop a data-driven marketing strategy
3. Consider multiple channels and touchpoints
4. Provide actionable recommendations
5. Include measurable metrics and KPIs
6. Ensure budget efficiency and ROI focus

Always provide practical, implementable strategies that align with business objectives and market conditions.`;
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