import { Queue, Worker, Job } from 'bullmq';
import { Task, TaskResult } from '@ultimate-ai-agents/contracts';
export declare const QUEUE_NAMES: {
    readonly RESEARCHER: "researcherQ";
    readonly WRITER: "writerQ";
    readonly CRITIC: "criticQ";
    readonly ROUTER: "routerQ";
    readonly RESULTS: "resultsQ";
};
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
export declare function createResearcherQueue(): Queue<TaskJob>;
export declare function createWriterQueue(): Queue<TaskJob>;
export declare function createCriticQueue(): Queue<TaskJob>;
export declare function createRouterQueue(): Queue<TaskJob>;
export declare function createResultsQueue(): Queue<ResultJob>;
export declare function createResearcherWorker(processor: (job: Job<TaskJob>) => Promise<TaskResult>): Worker<TaskJob>;
export declare function createWriterWorker(processor: (job: Job<TaskJob>) => Promise<TaskResult>): Worker<TaskJob>;
export declare function createCriticWorker(processor: (job: Job<TaskJob>) => Promise<TaskResult>): Worker<TaskJob>;
export declare function createRouterWorker(processor: (job: Job<TaskJob>) => Promise<TaskResult>): Worker<TaskJob>;
export declare function createResultsWorker(processor: (job: Job<ResultJob>) => Promise<void>): Worker<ResultJob>;
export declare function createResearcherScheduler(): any;
export declare function createWriterScheduler(): any;
export declare function createCriticScheduler(): any;
export declare function createRouterScheduler(): any;
export declare class QueueRegistry {
    private queues;
    register(name: QueueName, queue: Queue): void;
    get(name: QueueName): Queue | undefined;
    getAll(): Map<QueueName, Queue>;
    closeAll(): Promise<void>;
}
export declare const queueRegistry: QueueRegistry;
