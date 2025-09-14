import { Injectable, Logger } from '@nestjs/common';
import { Task, PlannerOutput } from '@ultimate-ai-agents/contracts';

@Injectable()
export class GuardrailsService {
  private readonly logger = new Logger(GuardrailsService.name);

  // Guardrail constants
  private readonly MAX_DEPTH = 3;
  private readonly MAX_CHILDREN = 5;
  private readonly GLOBAL_BUDGET_USD = 3.0;
  private readonly MIN_TASK_BUDGET = 0.01;
  private readonly MAX_TASK_BUDGET = 10.0;
  private readonly MIN_TIMEOUT_SEC = 30;
  private readonly MAX_TIMEOUT_SEC = 3600;

  /**
   * Validate planner output against guardrails
   */
  validatePlannerOutput(plannerOutput: PlannerOutput): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      // Validate execution config
      const configErrors = this.validateExecutionConfig(plannerOutput.executionConfig);
      errors.push(...configErrors);

      // Validate each task
      for (const task of plannerOutput.plan) {
        const taskErrors = this.validateTask(task);
        errors.push(...taskErrors.map(error => `Task ${task.id}: ${error}`));
      }

      // Validate DAG structure
      const dagErrors = this.validateDAGStructure(plannerOutput.plan);
      errors.push(...dagErrors);

      // Validate budget constraints
      const budgetErrors = this.validateBudgetConstraints(plannerOutput);
      errors.push(...budgetErrors);

      // Validate agent prompts
      // const promptErrors = this.validateAgentPrompts(plannerOutput.agentPrompts || []);
      // errors.push(...promptErrors);

      return {
        isValid: errors.length === 0,
        errors,
      };
    } catch (error) {
      this.logger.error('Error validating planner output:', error);
      return {
        isValid: false,
        errors: [`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`],
      };
    }
  }

  /**
   * Validate execution configuration
   */
  private validateExecutionConfig(config: any): string[] {
    const errors: string[] = [];

    if (config.maxDepth > this.MAX_DEPTH) {
      errors.push(`Max depth ${config.maxDepth} exceeds limit of ${this.MAX_DEPTH}`);
    }

    if (config.maxChildren > this.MAX_CHILDREN) {
      errors.push(`Max children ${config.maxChildren} exceeds limit of ${this.MAX_CHILDREN}`);
    }

    if (config.globalBudgetUSD > this.GLOBAL_BUDGET_USD) {
      errors.push(`Global budget $${config.globalBudgetUSD} exceeds limit of $${this.GLOBAL_BUDGET_USD}`);
    }

    if (config.timeoutSec < this.MIN_TIMEOUT_SEC || config.timeoutSec > this.MAX_TIMEOUT_SEC) {
      errors.push(`Timeout ${config.timeoutSec}s must be between ${this.MIN_TIMEOUT_SEC}s and ${this.MAX_TIMEOUT_SEC}s`);
    }

    return errors;
  }

  /**
   * Validate individual task
   */
  private validateTask(task: Task): string[] {
    const errors: string[] = [];

    // Validate budget
    if (task.budgetUSD < this.MIN_TASK_BUDGET || task.budgetUSD > this.MAX_TASK_BUDGET) {
      errors.push(`Budget $${task.budgetUSD} must be between $${this.MIN_TASK_BUDGET} and $${this.MAX_TASK_BUDGET}`);
    }

    // Validate timeout
    if (task.timeoutSec < this.MIN_TIMEOUT_SEC || task.timeoutSec > this.MAX_TIMEOUT_SEC) {
      errors.push(`Timeout ${task.timeoutSec}s must be between ${this.MIN_TIMEOUT_SEC}s and ${this.MAX_TIMEOUT_SEC}s`);
    }

    // Validate retry policy
    if (task.retryPolicy.maxRetries > 3) {
      errors.push(`Max retries ${task.retryPolicy.maxRetries} exceeds limit of 3`);
    }

    // Validate tools (basic allowlist check)
    if (!task.tools || task.tools.length === 0) {
      errors.push(`Task ${task.id}: No tools specified for ${task.type}`);
    } else {
      const allowedTools = this.getAllowedToolsForAgentType(task.type);
      const invalidTools = task.tools.filter(tool => !allowedTools.includes(tool));
      if (invalidTools.length > 0) {
        errors.push(`Task ${task.id}: Invalid tools for ${task.type}: ${invalidTools.join(', ')}`);
      }
    }

    return errors;
  }

  /**
   * Validate DAG structure
   */
  private validateDAGStructure(tasks: Task[]): string[] {
    const errors: string[] = [];

    try {
      // Check for cycles
      const visited = new Set<string>();
      const recursionStack = new Set<string>();

      const hasCycle = (taskId: string): boolean => {
        if (recursionStack.has(taskId)) {
          return true;
        }
        if (visited.has(taskId)) {
          return false;
        }

        visited.add(taskId);
        recursionStack.add(taskId);

        const task = tasks.find(t => t.id === taskId);
        if (task) {
          for (const dep of task.deps) {
            if (hasCycle(dep)) {
              return true;
            }
          }
        }

        recursionStack.delete(taskId);
        return false;
      };

      for (const task of tasks) {
        if (hasCycle(task.id)) {
          errors.push(`DAG contains cycle involving task ${task.id}`);
          break;
        }
      }

      // Check depth constraints
      const depths = this.calculateTaskDepths(tasks);
      const maxDepth = Math.max(...Object.values(depths));
      if (maxDepth > this.MAX_DEPTH) {
        errors.push(`DAG depth ${maxDepth} exceeds limit of ${this.MAX_DEPTH}`);
      }

      // Check children constraints
      for (const task of tasks) {
        const children = tasks.filter(t => t.deps.includes(task.id));
        if (children.length > this.MAX_CHILDREN) {
          errors.push(`Task ${task.id} has ${children.length} children, exceeds limit of ${this.MAX_CHILDREN}`);
        }
      }

    } catch (error) {
      errors.push(`DAG validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return errors;
  }

  /**
   * Validate budget constraints
   */
  private validateBudgetConstraints(plannerOutput: PlannerOutput): string[] {
    const errors: string[] = [];

    const totalTaskBudget = plannerOutput.plan.reduce((sum, task) => sum + task.budgetUSD, 0);
    const globalBudget = plannerOutput.executionConfig.globalBudgetUSD;

    if (totalTaskBudget > globalBudget) {
      errors.push(`Total task budget $${totalTaskBudget.toFixed(2)} exceeds global budget $${globalBudget.toFixed(2)}`);
    }

    if (totalTaskBudget > this.GLOBAL_BUDGET_USD) {
      errors.push(`Total task budget $${totalTaskBudget.toFixed(2)} exceeds system limit $${this.GLOBAL_BUDGET_USD}`);
    }

    return errors;
  }

  /**
   * Validate agent prompts
   */
  private validateAgentPrompts(agentPrompts: any[]): string[] {
    const errors: string[] = [];

    for (const prompt of agentPrompts) {
      if (!prompt.systemPrompt || prompt.systemPrompt.length < 50) {
        errors.push(`Agent prompt for ${prompt.agentType} is too short or missing`);
      }

      if (prompt.systemPrompt && prompt.systemPrompt.length > 10000) {
        errors.push(`Agent prompt for ${prompt.agentType} is too long (${prompt.systemPrompt.length} chars)`);
      }

      if (!prompt.inputSchema || !prompt.outputSchema) {
        errors.push(`Agent prompt for ${prompt.agentType} missing input or output schema`);
      }
    }

    return errors;
  }

  /**
   * Calculate task depths in the DAG
   */
  private calculateTaskDepths(tasks: Task[]): Record<string, number> {
    const depths: Record<string, number> = {};
    const visited = new Set<string>();

    const calculateDepth = (taskId: string): number => {
      if (visited.has(taskId)) {
        return depths[taskId] || 0;
      }

      visited.add(taskId);
      const task = tasks.find(t => t.id === taskId);
      
      if (!task || task.deps.length === 0) {
        depths[taskId] = 0;
        return 0;
      }

      const maxDepDepth = Math.max(...task.deps.map(dep => calculateDepth(dep)));
      depths[taskId] = maxDepDepth + 1;
      return depths[taskId];
    };

    for (const task of tasks) {
      calculateDepth(task.id);
    }

    return depths;
  }

  /**
   * Get allowed tools for an agent type
   */
  private getAllowedToolsForAgentType(agentType: string): string[] {
    const toolAllowlists = {
      researcher: ['web_search', 'content_scraping', 'data_extraction', 'source_verification'],
      writer: ['text_generation', 'content_editing', 'formatting', 'translation'],
      critic: ['content_analysis', 'quality_scoring', 'feedback_generation', 'fact_checking'],
      marketer: ['market_research', 'content_creation', 'analytics', 'campaign_management'],
      project_manager: ['project_tracking', 'resource_planning', 'timeline_management', 'coordination'],
      engineer: ['code_generation', 'system_analysis', 'testing', 'debugging'],
      designer: ['design_generation', 'prototyping', 'user_testing', 'visual_creation'],
      analyst: ['data_processing', 'statistical_analysis', 'report_generation', 'insights'],
    };

    return toolAllowlists[agentType as keyof typeof toolAllowlists] || ['general_tools'];
  }

  /**
   * Sanitize user input
   */
  sanitizeUserInput(input: string): string {
    // Remove potentially harmful content
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/javascript:/gi, '') // Remove javascript: protocols
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .trim()
      .substring(0, 10000); // Limit length
  }

  /**
   * Validate user input
   */
  validateUserInput(input: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!input || input.trim().length === 0) {
      errors.push('Input cannot be empty');
    }

    if (input.length > 10000) {
      errors.push('Input too long (max 10000 characters)');
    }

    if (input.length < 10) {
      errors.push('Input too short (min 10 characters)');
    }

    // Check for potentially harmful patterns
    const harmfulPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /eval\s*\(/i,
      /exec\s*\(/i,
    ];

    for (const pattern of harmfulPatterns) {
      if (pattern.test(input)) {
        errors.push('Input contains potentially harmful content');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Apply rate limiting (placeholder for future implementation)
   */
  async checkRateLimit(userId: string, action: string): Promise<{ allowed: boolean; remaining: number }> {
    // TODO: Implement actual rate limiting with Redis or similar
    // For now, always allow
    return {
      allowed: true,
      remaining: 100,
    };
  }
}

