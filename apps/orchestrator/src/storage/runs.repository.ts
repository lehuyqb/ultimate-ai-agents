import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { Plan, Task, TaskResult } from '@ultimate-ai-agents/contracts';

@Injectable()
export class RunsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRun(goal: string, plan?: Plan): Promise<string> {
    const run = await this.prisma.run.create({
      data: {
        goal,
        plan: plan ? JSON.parse(JSON.stringify(plan)) : null,
        status: 'PENDING',
        budgetUSD: plan?.executionConfig.globalBudgetUSD || 2.00,
      },
    });

    return run.id;
  }

  async updateRunStatus(runId: string, status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'): Promise<void> {
    await this.prisma.run.update({
      where: { id: runId },
      data: { 
        status,
        finishedAt: status === 'COMPLETED' || status === 'FAILED' ? new Date() : undefined,
      },
    });
  }

  async createTask(runId: string, task: Task): Promise<string> {
    // Debug: Log the task being created
    console.log(`Creating task ${task.id} (${task.type}) for run ${runId}`);
    console.log(`Task payload: ${JSON.stringify(task.payload)}`);
    console.log(`Task inputSchema: ${JSON.stringify(task.inputSchema)}`);
    
    const dbTask = await this.prisma.task.create({
      data: {
        id: task.id, // Use the original task ID from the plan
        runId,
        type: task.type,
        description: task.description,
        tools: task.tools,
        budgetUSD: task.budgetUSD,
        inputSchema: JSON.parse(JSON.stringify(task.inputSchema)),
        outputSchema: JSON.parse(JSON.stringify(task.outputSchema)),
        memoryKeys: task.memoryKeys,
        deps: task.deps,
        retryPolicy: JSON.parse(JSON.stringify(task.retryPolicy)),
        timeoutSec: task.timeoutSec,
        payload: task.payload ? JSON.parse(JSON.stringify(task.payload)) : null,
        status: 'PENDING',
        depth: 0, // TODO: Calculate depth
      },
    });

    console.log(`Task ${task.id} created with DB ID: ${dbTask.id}`);
    return dbTask.id;
  }

  async updateTaskStatus(taskId: string, status: 'PENDING' | 'ENQUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'): Promise<void> {
    await this.prisma.task.update({
      where: { id: taskId },
      data: { status },
    });
  }

  async saveTaskResult(result: TaskResult): Promise<void> {
    await this.prisma.taskResult.upsert({
      where: { taskId: result.taskId },
      update: {
        ok: result.ok,
        output: result.output ? JSON.parse(JSON.stringify(result.output)) : null,
        cost: result.cost,
        tokens: result.tokens,
        finishedAt: result.finishedAt || new Date(),
        error: result.error,
        metadata: result.metadata ? JSON.parse(JSON.stringify(result.metadata)) : null,
      },
      create: {
        taskId: result.taskId,
        ok: result.ok,
        output: result.output ? JSON.parse(JSON.stringify(result.output)) : null,
        cost: result.cost,
        tokens: result.tokens,
        startedAt: result.startedAt,
        finishedAt: result.finishedAt || new Date(),
        error: result.error,
        metadata: result.metadata ? JSON.parse(JSON.stringify(result.metadata)) : null,
      },
    });
  }

  async getRun(runId: string) {
    return this.prisma.run.findUnique({
      where: { id: runId },
      include: {
        tasks: {
          include: {
            result: true,
          },
        },
      },
    });
  }

  async getAllRuns() {
    return this.prisma.run.findMany({
      include: {
        tasks: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: {
        startedAt: 'desc',
      },
    });
  }

  async getTaskResults(runId: string): Promise<Map<string, TaskResult>> {
    const tasks = await this.prisma.task.findMany({
      where: { runId },
      include: { result: true },
    });

    const results = new Map<string, TaskResult>();
    for (const task of tasks) {
      if (task.result) {
        results.set(task.id, {
          taskId: task.result.taskId,
          ok: task.result.ok,
          output: task.result.output as Record<string, any> | undefined,
          cost: task.result.cost,
          tokens: task.result.tokens,
          startedAt: task.result.startedAt,
          finishedAt: task.result.finishedAt || undefined,
          error: task.result.error || undefined,
          metadata: task.result.metadata as Record<string, any> | undefined,
        });
      }
    }

    return results;
  }

  async createEvent(
    runId: string,
    type: string,
    message: string,
    taskId?: string,
    queue?: string,
    cost?: number,
    tokens?: number
  ): Promise<void> {
    await this.prisma.event.create({
      data: {
        runId,
        taskId,
        type: type as any, // TODO: Fix type mapping
        queue,
        cost: cost || 0,
        tokens: tokens || 0,
        message,
        timestamp: new Date(),
      },
    });
  }

  async updateRunFinalOutput(runId: string, finalOutput: any): Promise<void> {
    await this.prisma.run.update({
      where: { id: runId },
      data: {
        finalOutput: JSON.parse(JSON.stringify(finalOutput)),
        status: 'COMPLETED',
        finishedAt: new Date(),
      },
    });
  }

  async deleteRun(runId: string): Promise<void> {
    await this.prisma.run.delete({
      where: { id: runId },
    });
  }
}
