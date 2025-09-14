import { Task, TaskResult } from '@ultimate-ai-agents/contracts';

export interface TaskNode {
  task: Task;
  dependencies: string[];
  dependents: string[];
  isCompleted: boolean;
  result?: TaskResult;
}

export class DependencyResolver {
  private taskGraph = new Map<string, TaskNode>();

  constructor(tasks: Task[]) {
    this.buildGraph(tasks);
  }

  private buildGraph(tasks: Task[]): void {
    // Initialize nodes
    for (const task of tasks) {
      this.taskGraph.set(task.id, {
        task,
        dependencies: [...task.deps],
        dependents: [],
        isCompleted: false,
      });
    }

    // Build dependency relationships
    for (const task of tasks) {
      for (const depId of task.deps) {
        const depNode = this.taskGraph.get(depId);
        if (depNode) {
          depNode.dependents.push(task.id);
        }
      }
    }
  }

  getReadyTasks(): Task[] {
    const readyTasks: Task[] = [];

    for (const [taskId, node] of this.taskGraph) {
      if (!node.isCompleted && this.areDependenciesMet(node)) {
        // Create a copy of the task with updated payload from dependencies
        const updatedTask = this.updateTaskPayloadFromDependencies(node.task);
        readyTasks.push(updatedTask);
      }
    }

    return readyTasks;
  }

  markTaskCompleted(taskId: string, result: TaskResult): void {
    const node = this.taskGraph.get(taskId);
    if (node) {
      node.isCompleted = true;
      node.result = result;
    }
  }

  markTaskFailed(taskId: string, error: string): void {
    const node = this.taskGraph.get(taskId);
    if (node) {
      node.isCompleted = true;
      node.result = {
        taskId,
        ok: false,
        error,
        startedAt: new Date(),
        finishedAt: new Date(),
        cost: 0,
        tokens: 0,
      };
    }
  }

  private areDependenciesMet(node: TaskNode): boolean {
    for (const depId of node.dependencies) {
      const depNode = this.taskGraph.get(depId);
      if (!depNode || !depNode.isCompleted) {
        return false;
      }
    }
    return true;
  }

  getTaskStatus(taskId: string): { isCompleted: boolean; result?: TaskResult } {
    const node = this.taskGraph.get(taskId);
    if (!node) {
      throw new Error(`Task ${taskId} not found`);
    }
    return {
      isCompleted: node.isCompleted,
      result: node.result,
    };
  }

  getAllTasks(): Task[] {
    return Array.from(this.taskGraph.values()).map(node => node.task);
  }

  getCompletedTasks(): Task[] {
    return Array.from(this.taskGraph.values())
      .filter(node => node.isCompleted)
      .map(node => node.task);
  }

  getPendingTasks(): Task[] {
    return Array.from(this.taskGraph.values())
      .filter(node => !node.isCompleted)
      .map(node => node.task);
  }

  isAllCompleted(): boolean {
    return Array.from(this.taskGraph.values()).every(node => node.isCompleted);
  }

  getTaskDependencies(taskId: string): string[] {
    const node = this.taskGraph.get(taskId);
    return node ? [...node.dependencies] : [];
  }

  getTaskDependents(taskId: string): string[] {
    const node = this.taskGraph.get(taskId);
    return node ? [...node.dependents] : [];
  }

  getExecutionOrder(): string[] {
    const order: string[] = [];
    const visited = new Set<string>();
    const inProgress = new Set<string>();

    const visit = (taskId: string): void => {
      if (visited.has(taskId)) return;
      if (inProgress.has(taskId)) {
        throw new Error(`Circular dependency detected: ${taskId}`);
      }

      inProgress.add(taskId);
      
      const node = this.taskGraph.get(taskId);
      if (node) {
        for (const depId of node.dependencies) {
          visit(depId);
        }
      }

      inProgress.delete(taskId);
      visited.add(taskId);
      order.push(taskId);
    };

    for (const taskId of this.taskGraph.keys()) {
      visit(taskId);
    }

    return order;
  }

  getTaskDepth(taskId: string): number {
    const node = this.taskGraph.get(taskId);
    if (!node) return 0;

    if (node.dependencies.length === 0) return 0;

    let maxDepth = 0;
    for (const depId of node.dependencies) {
      maxDepth = Math.max(maxDepth, this.getTaskDepth(depId) + 1);
    }

    return maxDepth;
  }

  getMaxDepth(): number {
    let maxDepth = 0;
    for (const taskId of this.taskGraph.keys()) {
      maxDepth = Math.max(maxDepth, this.getTaskDepth(taskId));
    }
    return maxDepth;
  }

  private updateTaskPayloadFromDependencies(task: Task): Task {
    // If task has no dependencies, return as-is
    if (task.deps.length === 0) {
      return { ...task };
    }

    // Create updated payload by merging dependency outputs
    const updatedPayload = { ...task.payload };
    
    console.log(`Updating payload for task ${task.id} (${task.type}) with dependencies: ${task.deps.join(', ')}`);
    console.log(`Original payload: ${JSON.stringify(updatedPayload)}`);
    
    for (const depId of task.deps) {
      const depNode = this.taskGraph.get(depId);
      if (depNode && depNode.result && depNode.result.ok && depNode.result.output) {
        console.log(`Merging output from dependency ${depId}: ${JSON.stringify(depNode.result.output)}`);
        // Merge the dependency output into the task payload
        this.mergeDependencyOutput(updatedPayload, depNode.result.output, depId);
      } else {
        console.log(`Dependency ${depId} has no valid output`);
      }
    }

    console.log(`Updated payload for task ${task.id}: ${JSON.stringify(updatedPayload)}`);

    return {
      ...task,
      payload: updatedPayload,
    };
  }

  private mergeDependencyOutput(payload: any, dependencyOutput: any, depId: string): void {
    // Handle different task type combinations
    if (dependencyOutput && typeof dependencyOutput === 'object') {
      // For researcher -> writer: merge the 'items' array
      if (dependencyOutput.items && Array.isArray(dependencyOutput.items)) {
        if (payload.items && Array.isArray(payload.items)) {
          // Merge items arrays
          payload.items = [...payload.items, ...dependencyOutput.items];
        } else {
          // Set items array
          payload.items = dependencyOutput.items;
        }
      }

      // For writer -> critic: merge the 'draft' content
      if (dependencyOutput.report && typeof dependencyOutput.report === 'string') {
        payload.draft = dependencyOutput.report;
      }

      // For critic -> any: merge the 'finalReport'
      if (dependencyOutput.finalReport && typeof dependencyOutput.finalReport === 'string') {
        payload.draft = dependencyOutput.finalReport;
      }

      // Generic merge: copy all properties from dependency output
      for (const [key, value] of Object.entries(dependencyOutput)) {
        if (!payload.hasOwnProperty(key) || payload[key] === null || payload[key] === undefined) {
          payload[key] = value;
        }
      }
    }
  }
}
