import Redis from 'ioredis';
import { Queue, Worker } from 'bullmq';
export interface BullConfig {
    redisUrl: string;
    queuePrefix: string;
    maxConcurrency: number;
    defaultJobOptions: {
        removeOnComplete: number;
        removeOnFail: number;
        attempts: number;
        backoff: {
            type: 'exponential' | 'linear';
            delay: number;
        };
    };
}
export declare const defaultBullConfig: BullConfig;
export declare function createRedisConnection(): Redis;
export declare function createQueue(name: string, config?: Partial<BullConfig>): Queue;
export declare function createWorker(name: string, processor: (job: any) => Promise<any>, config?: Partial<BullConfig>): Worker;
export declare function createScheduler(name: string, config?: Partial<BullConfig>): Queue;
