import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { Plan, PlanSchema, PlannerOutput, PlannerOutputSchema } from '@ultimate-ai-agents/contracts';
import { PolicyEnforcer } from '@ultimate-ai-agents/toolbelt';
import { MASTER_PLANNER_PROMPT } from './prompts/master-planner.prompt';
import { PromptFactoryService } from '../prompt-factory/prompt-factory.service';
import { GuardrailsService } from '../guardrails/guardrails.service';
import { InformationGatheringService, InformationGatheringResult } from '../information-gathering/information-gathering.service';

@Injectable()
export class PlannerService {
  private readonly logger = new Logger(PlannerService.name);
  private readonly llm: OpenAIAdapter;
  private readonly policyEnforcer: PolicyEnforcer;

  constructor(
    private readonly configService: ConfigService,
    private readonly promptFactoryService: PromptFactoryService,
    private readonly guardrailsService: GuardrailsService,
    private readonly informationGatheringService: InformationGatheringService
  ) {
    this.llm = OpenAIAdapter.create({
      apiKey: configService.get('OPENAI_API_KEY'),
      model: configService.get('OPENAI_MODEL'),
    });
    
    this.policyEnforcer = new PolicyEnforcer({
      maxDepth: configService.get('MAX_DEPTH'),
      maxChildren: configService.get('MAX_CHILDREN'),
      globalBudgetUSD: configService.get('GLOBAL_BUDGET_USD'),
    });
  }

  async checkForMissingInformation(goal: string): Promise<InformationGatheringResult> {
    try {
      this.logger.log(`Checking for missing information in goal: ${goal}`);
      return await this.informationGatheringService.analyzeRequest(goal);
    } catch (error) {
      this.logger.error('Failed to check for missing information:', error);
      // Return a safe default that allows proceeding
      return {
        requestType: 'ready_for_plan',
        directAnswer: undefined,
        directQuestion: undefined,
        missingInformation: [],
        confidence: 0.5,
        reasoning: 'Information gathering failed, proceeding with available information',
      };
    }
  }

  async generatePlan(goal: string): Promise<PlannerOutput> {
    try {
      this.logger.log(`Generating role-aware plan for goal: ${goal}`);

      // Check the request type and handle accordingly
      const informationAnalysis = await this.checkForMissingInformation(goal);
      console.log('informationAnalysis:', informationAnalysis.requestType);
      if (informationAnalysis.requestType === 'chatbot_response') {
        this.logger.log(`Chatbot question detected. Providing capability information.`);
        
        // Return a chatbot response about capabilities
        return {
          summary: informationAnalysis.directAnswer || 'I can help you with various tasks and answer questions about my capabilities.',
          plan: [],
          executionConfig: {
            globalBudgetUSD: 2.00,
            maxDepth: 3,
            maxChildren: 5,
            timeoutSec: 1800,
            retryPolicy: {
              maxRetries: 1,
              backoff: 'exponential' as const,
            },
          },
          finalAggregation: {
            strategy: 'merge_text',
          },
          conversationHints: [],
          agentPrompts: [],
          missingInformation: [],
          needsMoreInformation: false,
          isSimpleAnswer: true,
          isChatbotResponse: true,
        };
      }
      
      if (informationAnalysis.requestType === 'simple_question') {
        this.logger.log(`Simple question detected. Providing direct answer.`);
        
        // Return a direct answer for simple questions
        return {
          summary: informationAnalysis.directAnswer || 'I can help answer your question.',
          plan: [],
          executionConfig: {
            globalBudgetUSD: 2.00,
            maxDepth: 3,
            maxChildren: 5,
            timeoutSec: 1800,
            retryPolicy: {
              maxRetries: 1,
              backoff: 'exponential' as const,
            },
          },
          finalAggregation: {
            strategy: 'merge_text',
          },
          conversationHints: [],
          agentPrompts: [],
          missingInformation: [],
          needsMoreInformation: false,
          isSimpleAnswer: true,
        };
      }
      
      if (informationAnalysis.requestType === 'needs_more_info') {
        this.logger.log(`Missing information detected. Confidence: ${informationAnalysis.confidence}`);
        
        // Return a special response indicating more information is needed
        return {
          summary: informationAnalysis.directQuestion || `I need more information to create an effective plan. ${informationAnalysis.reasoning}`,
          plan: [],
          executionConfig: {
            globalBudgetUSD: 2.00,
            maxDepth: 3,
            maxChildren: 5,
            timeoutSec: 1800,
            retryPolicy: {
              maxRetries: 1,
              backoff: 'exponential' as const,
            },
          },
          finalAggregation: {
            strategy: 'merge_text',
          },
          conversationHints: informationAnalysis.directQuestion ? [{
            text: informationAnalysis.directQuestion,
            confidence: 0.9,
          }] : [],
          agentPrompts: [],
          missingInformation: informationAnalysis.missingInformation,
          needsMoreInformation: true,
        };
      }

      // Use the master planner prompt with goal
      const roleAwarePrompt = MASTER_PLANNER_PROMPT.replace('{GOAL}', goal);

      // Generate planner output using LLM with retry mechanism
      let response;
      let attempts = 0;
      const maxAttempts = 3;

      while (attempts < maxAttempts) {
        try {
          response = await this.llm.generateStructured(roleAwarePrompt, PlannerOutputSchema, {
            maxTokens: 8000, // Increased from 4000 to handle larger plans
          });

          if (response.isValid) {
            break; // Success, exit retry loop
          }

          this.logger.warn(`Attempt ${attempts + 1} failed validation: ${response.validationErrors?.join(', ')}`);
          attempts++;
        } catch (error) {
          this.logger.warn(`Attempt ${attempts + 1} failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`);
          attempts++;
          
          if (attempts >= maxAttempts) {
            throw error;
          }
        }
      }

      if (!response || !response.isValid) {
        this.logger.error(`All ${maxAttempts} attempts failed to generate valid planner output`);
        this.logger.error(`Last response validation errors: ${response?.validationErrors?.join(', ')}`);
        this.logger.error(`Last raw response text: ${response?.text}`);
        throw new Error(`Failed to generate valid planner output after ${maxAttempts} attempts`);
      }

      // Ensure the planner output is properly parsed with defaults applied
      const parsedOutput = PlannerOutputSchema.parse(response.data);
      const plannerOutput = parsedOutput;

      // Debug: Log the generated planner output
      this.logger.log(`Generated planner output: ${JSON.stringify(plannerOutput, null, 2)}`);

      // Extract unique agent types from the plan
      const agentTypes = [...new Set(plannerOutput.plan.map(task => task.type))];
      this.logger.log(`Identified agent types: ${agentTypes.join(', ')}`);

      // Generate or retrieve agent prompts for each agent type
      const agentPrompts = await this.promptFactoryService.getOrCreateAgentPrompts(
        agentTypes,
        goal,
        { goal, agentTypes }
      );

      // Update the planner output with the generated prompts
      plannerOutput.agentPrompts = agentPrompts;

      // Debug: Check each task's payload
      for (const task of plannerOutput.plan) {
        this.logger.log(`Task ${task.id} (${task.type}) payload: ${JSON.stringify(task.payload)}`);
        if (!task.payload) {
          this.logger.warn(`Task ${task.id} has no payload!`);
        }
      }

      // Validate plan against guardrails
      const guardrailsValidation = this.guardrailsService.validatePlannerOutput(plannerOutput);
      if (!guardrailsValidation.isValid) {
        throw new Error(`Guardrails validation failed: ${guardrailsValidation.errors.join(', ')}`);
      }

      // Validate plan against policies
      const validation = await this.validatePlan(plannerOutput);
      if (!validation.isValid) {
        throw new Error(`Plan validation failed: ${validation.errors.join(', ')}`);
      }

      this.logger.log(`Role-aware plan generated successfully with ${plannerOutput.plan.length} tasks and ${agentPrompts.length} agent prompts`);
      return plannerOutput;
    } catch (error) {
      this.logger.error('Failed to generate role-aware plan:', error);
      throw new Error(`Plan generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }


  async validatePlan(plan: Plan | PlannerOutput): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Validate plan schema
      const schemaValidation = PlanSchema.safeParse(plan);
      if (!schemaValidation.success) {
        errors.push(`Schema validation failed: ${schemaValidation.error.message}`);
        return { isValid: false, errors };
      }

      // Validate each task
      for (const task of plan.plan) {
        const taskValidation = this.policyEnforcer.validateTask(task);
        if (!taskValidation.allowed) {
          errors.push(`Task ${task.id}: ${taskValidation.reasons.join(', ')}`);
        }
      }

      // Validate DAG structure
      const dagValidation = this.validateDAG(plan.plan);
      if (!dagValidation.isValid) {
        errors.push(`DAG validation failed: ${dagValidation.error}`);
      }

      // Validate budget constraints
      const totalBudget = plan.plan.reduce((sum, task) => sum + task.budgetUSD, 0);
      if (totalBudget > plan.executionConfig.globalBudgetUSD) {
        errors.push(`Total task budget $${totalBudget.toFixed(2)} exceeds global budget $${plan.executionConfig.globalBudgetUSD.toFixed(2)}`);
      }

      return {
        isValid: errors.length === 0,
        errors,
      };
    } catch (error) {
      errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { isValid: false, errors };
    }
  }

  private validateDAG(tasks: any[]): { isValid: boolean; error?: string } {
    try {
      // Create adjacency list
      const graph = new Map<string, string[]>();
      const inDegree = new Map<string, number>();

      // Initialize
      for (const task of tasks) {
        graph.set(task.id, []);
        inDegree.set(task.id, 0);
      }

      // Build graph
      for (const task of tasks) {
        for (const dep of task.deps) {
          if (!graph.has(dep)) {
            return { isValid: false, error: `Task ${task.id} depends on non-existent task ${dep}` };
          }
          graph.get(dep)!.push(task.id);
          inDegree.set(task.id, inDegree.get(task.id)! + 1);
        }
      }

      // Check for cycles using topological sort
      const queue: string[] = [];
      const visited = new Set<string>();

      // Add root nodes (inDegree = 0)
      for (const [taskId, degree] of inDegree) {
        if (degree === 0) {
          queue.push(taskId);
        }
      }

      let processedCount = 0;
      while (queue.length > 0) {
        const taskId = queue.shift()!;
        visited.add(taskId);
        processedCount++;

        // Reduce inDegree for dependent tasks
        for (const dependent of graph.get(taskId) || []) {
          const newDegree = inDegree.get(dependent)! - 1;
          inDegree.set(dependent, newDegree);
          
          if (newDegree === 0) {
            queue.push(dependent);
          }
        }
      }

      if (processedCount !== tasks.length) {
        return { isValid: false, error: 'DAG contains cycles' };
      }

      return { isValid: true };
    } catch (error) {
      return { isValid: false, error: `DAG validation error: ${error instanceof Error ? error.message : 'Unknown error'}` };
    }
  }

  async enhancePlan(plan: Plan, feedback?: string): Promise<Plan> {
    try {
      this.logger.log('Enhancing plan with feedback');

      if (!feedback) {
        return plan;
      }

      // Create enhancement prompt
      const enhancementPrompt = `
The following plan needs to be enhanced based on feedback:

Original Plan:
${JSON.stringify(plan, null, 2)}

Feedback:
${feedback}

Please provide an enhanced version of the plan that addresses the feedback while maintaining all constraints and requirements.
`;

      const response = await this.llm.generateStructured(enhancementPrompt, PlanSchema, {
        maxTokens: 4000,
      });

      if (!response.isValid) {
        this.logger.warn('Failed to enhance plan, returning original');
        return plan;
      }

      // Ensure the enhanced plan is properly parsed with defaults applied
      const parsedEnhancedPlan = PlanSchema.parse(response.data);

      // Validate enhanced plan
      const validation = await this.validatePlan(parsedEnhancedPlan);
      if (!validation.isValid) {
        this.logger.warn('Enhanced plan validation failed, returning original');
        return plan;
      }

      this.logger.log('Plan enhanced successfully');
      return parsedEnhancedPlan;
    } catch (error) {
      this.logger.error('Failed to enhance plan:', error);
      return plan; // Return original plan if enhancement fails
    }
  }
}
