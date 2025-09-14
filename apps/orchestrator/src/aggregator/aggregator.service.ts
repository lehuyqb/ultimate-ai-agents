import { Injectable, Logger } from '@nestjs/common';
import { Task, TaskResult, Plan } from '@ultimate-ai-agents/contracts';
import { MarkdownFormatter } from '@ultimate-ai-agents/toolbelt';

export interface AggregationResult {
  finalOutput: any;
  metadata: {
    totalCost: number;
    totalTokens: number;
    duration: string;
    taskCount: number;
    strategy: string;
  };
}

@Injectable()
export class AggregatorService {
  private readonly logger = new Logger(AggregatorService.name);

  async aggregateResults(
    runId: string,
    plan: Plan,
    taskResults: Map<string, TaskResult>
  ): Promise<AggregationResult> {
    try {
      this.logger.log(`Aggregating results for run ${runId}`);

      const strategy = plan.finalAggregation.strategy;
      let finalOutput: any;

      switch (strategy) {
        case strategy.match(/^take_finalReport_from_task\..*$/)?.input:
        case strategy.match(/^take_reviewedReport_from_task\..*$/)?.input:

          finalOutput = await this.takeFinalReportFromTask(plan, taskResults);
          break;
        case 'merge_text':
          finalOutput = await this.mergeTextResults(plan, taskResults);
          break;
        case 'dedup':
          finalOutput = await this.deduplicateResults(plan, taskResults);
          break;
        default:
          throw new Error(`Unknown aggregation strategy: ${strategy}`);
      }

      // Calculate metadata
      const metadata = this.calculateMetadata(plan, taskResults, strategy);

      this.logger.log(`Aggregation completed for run ${runId} using strategy: ${strategy}`);

      return {
        finalOutput,
        metadata,
      };
    } catch (error) {
      this.logger.error(`Failed to aggregate results for run ${runId}:`, error);
      throw new Error(`Aggregation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async takeFinalReportFromTask(
    plan: Plan,
    taskResults: Map<string, TaskResult>
  ): Promise<any> {
    const targetTaskId = plan.finalAggregation.taskId;
    if (!targetTaskId) {
      throw new Error('No target task ID specified for take_finalReport_from_taskX strategy');
    }

    const result = taskResults.get(targetTaskId);
    if (!result) {
      throw new Error(`Target task ${targetTaskId} not found in results`);
    }

    if (!result.ok) {
      throw new Error(`Target task ${targetTaskId} failed: ${result.error}`);
    }

    // Extract final report from the result
    if (result.output && typeof result.output === 'object') {
      // Look for common final report fields
      const finalReport = result.output.finalReport || 
                         result.output.report || 
                         result.output.summary || 
                         result.output.content ||
                         result.output;

      return {
        finalReport,
        sourceTask: targetTaskId,
        originalOutput: result.output,
      };
    }

    return {
      finalReport: result.output,
      sourceTask: targetTaskId,
    };
  }

  private async mergeTextResults(
    plan: Plan,
    taskResults: Map<string, TaskResult>
  ): Promise<any> {
    const textParts: string[] = [];
    const successfulResults: TaskResult[] = [];

    // Collect all successful text outputs
    for (const [taskId, result] of taskResults) {
      if (result.ok && result.output) {
        successfulResults.push(result);
        
        let textContent = '';
        if (typeof result.output === 'string') {
          textContent = result.output;
        } else if (typeof result.output === 'object') {
          // Extract text from common fields
          textContent = result.output.report || 
                       result.output.summary || 
                       result.output.content || 
                       result.output.text ||
                       JSON.stringify(result.output);
        }

        if (textContent) {
          textParts.push(`## ${this.getTaskDescription(plan, taskId)}\n\n${textContent}`);
        }
      }
    }

    if (textParts.length === 0) {
      throw new Error('No successful text results to merge');
    }

    // Merge all text parts
    const mergedText = textParts.join('\n\n---\n\n');

    // Format the merged text
    const formattedText = MarkdownFormatter.formatText(mergedText, {
      includeHeaders: true,
      includeLinks: true,
      includeLists: true,
    });

    return {
      mergedReport: formattedText,
      sourceTasks: successfulResults.map(r => r.taskId),
      partCount: textParts.length,
    };
  }

  private async deduplicateResults(
    plan: Plan,
    taskResults: Map<string, TaskResult>
  ): Promise<any> {
    const allItems: any[] = [];
    const seenItems = new Set<string>();

    // Collect all items from successful results
    for (const [taskId, result] of taskResults) {
      if (result.ok && result.output) {
        let items: any[] = [];

        if (Array.isArray(result.output)) {
          items = result.output;
        } else if (result.output.items && Array.isArray(result.output.items)) {
          items = result.output.items;
        } else if (typeof result.output === 'object') {
          items = [result.output];
        }

        for (const item of items) {
          // Create a unique key for deduplication
          const key = this.createItemKey(item);
          if (!seenItems.has(key)) {
            seenItems.add(key);
            allItems.push({
              ...item,
              sourceTask: taskId,
            });
          }
        }
      }
    }

    return {
      deduplicatedItems: allItems,
      totalItems: allItems.length,
      uniqueItems: seenItems.size,
    };
  }

  private getTaskDescription(plan: Plan, taskId: string): string {
    const task = plan.plan.find(t => t.id === taskId);
    return task ? task.description : `Task ${taskId}`;
  }

  private createItemKey(item: any): string {
    // Create a unique key based on common fields
    const keyFields = ['id', 'name', 'title', 'url', 'content'];
    
    for (const field of keyFields) {
      if (item[field]) {
        return `${field}:${item[field]}`;
      }
    }

    // Fallback to stringified item
    return JSON.stringify(item);
  }

  private calculateMetadata(
    plan: Plan,
    taskResults: Map<string, TaskResult>,
    strategy: string
  ): AggregationResult['metadata'] {
    let totalCost = 0;
    let totalTokens = 0;
    let successfulTasks = 0;

    for (const result of taskResults.values()) {
      if (result.ok) {
        totalCost += result.cost || 0;
        totalTokens += result.tokens || 0;
        successfulTasks++;
      }
    }

    // Calculate duration (simplified)
    const startTime = Math.min(...Array.from(taskResults.values()).map(r => r.startedAt.getTime()));
    const endTime = Math.max(...Array.from(taskResults.values()).map(r => r.finishedAt?.getTime() || 0));
    const durationMs = endTime - startTime;
    const duration = this.formatDuration(durationMs);

    return {
      totalCost,
      totalTokens,
      duration,
      taskCount: successfulTasks,
      strategy,
    };
  }

  private formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${Math.round(ms / 1000)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.round((ms % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  }

  async validateAggregation(
    plan: Plan,
    taskResults: Map<string, TaskResult>
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Check if all required tasks are completed
      for (const task of plan.plan) {
        const result = taskResults.get(task.id);
        if (!result) {
          errors.push(`Task ${task.id} has no result`);
        } else if (!result.ok) {
          errors.push(`Task ${task.id} failed: ${result.error}`);
        }
      }

      // Validate aggregation strategy
      const strategy = plan.finalAggregation.strategy;
      if (strategy === 'take_finalReport_from_taskX' && !plan.finalAggregation.taskId) {
        errors.push('take_finalReport_from_taskX strategy requires taskId');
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
}
