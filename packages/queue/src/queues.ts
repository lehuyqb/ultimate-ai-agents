import { Queue, Worker, Job } from 'bullmq';
import { createQueue, createWorker, createScheduler } from './bull.config';
import { Task, TaskResult } from '@ultimate-ai-agents/contracts';

export const QUEUE_NAMES = {
  RESEARCHER: 'researcherQ',
  WRITER: 'writerQ',
  CRITIC: 'criticQ',
  ROUTER: 'routerQ',
  MARKETER: 'marketerQ',
  PROJECT_MANAGER: 'projectManagerQ',
  ENGINEER: 'engineerQ',
  DESIGNER: 'designerQ',
  ANALYST: 'analystQ',
  RESULTS: 'resultsQ',
} as const;

export type QueueName = typeof QUEUE_NAMES[keyof typeof QUEUE_NAMES];

export interface TaskJob {
  task: Task;
  runId: string;
  attempt: number;
}

export interface ResultJob {
  result: TaskResult;
  runId: string;
}

// Queue factories
export function createResearcherQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.RESEARCHER);
}

export function createWriterQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.WRITER);
}

export function createCriticQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.CRITIC);
}

export function createRouterQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.ROUTER);
}

export function createMarketerQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.MARKETER);
}

export function createProjectManagerQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.PROJECT_MANAGER);
}

export function createEngineerQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.ENGINEER);
}

export function createDesignerQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.DESIGNER);
}

export function createAnalystQueue(): Queue<TaskJob> {
  return createQueue(QUEUE_NAMES.ANALYST);
}

export function createResultsQueue(): Queue<ResultJob> {
  return createQueue(QUEUE_NAMES.RESULTS);
}

// Worker factories
export function createResearcherWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.RESEARCHER, processor);
}

export function createWriterWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.WRITER, processor);
}

export function createCriticWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.CRITIC, processor);
}

export function createRouterWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.ROUTER, processor);
}

export function createMarketerWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.MARKETER, processor);
}

export function createProjectManagerWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.PROJECT_MANAGER, processor);
}

export function createEngineerWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.ENGINEER, processor);
}

export function createDesignerWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.DESIGNER, processor);
}

export function createAnalystWorker(
  processor: (job: Job<TaskJob>) => Promise<TaskResult>
): Worker<TaskJob> {
  return createWorker(QUEUE_NAMES.ANALYST, processor);
}

export function createResultsWorker(
  processor: (job: Job<ResultJob>) => Promise<void>
): Worker<ResultJob> {
  return createWorker(QUEUE_NAMES.RESULTS, processor);
}

// Scheduler factories
export function createResearcherScheduler(): any {
  return createScheduler(QUEUE_NAMES.RESEARCHER);
}

export function createWriterScheduler(): any {
  return createScheduler(QUEUE_NAMES.WRITER);
}

export function createCriticScheduler(): any {
  return createScheduler(QUEUE_NAMES.CRITIC);
}

export function createRouterScheduler(): any {
  return createScheduler(QUEUE_NAMES.ROUTER);
}

// Queue registry for easy access
export class QueueRegistry {
  private queues = new Map<QueueName, Queue>();

  register(name: QueueName, queue: Queue): void {
    this.queues.set(name, queue);
  }

  get(name: QueueName): Queue | undefined {
    return this.queues.get(name);
  }

  getAll(): Map<QueueName, Queue> {
    return new Map(this.queues);
  }

  async closeAll(): Promise<void> {
    const closePromises = Array.from(this.queues.values()).map(queue => queue.close());
    await Promise.all(closePromises);
    this.queues.clear();
  }
}

export const queueRegistry = new QueueRegistry();
