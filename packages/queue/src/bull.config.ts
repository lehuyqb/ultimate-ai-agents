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

export const defaultBullConfig: BullConfig = {
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  queuePrefix: process.env.QUEUE_PREFIX || 'ultimate-ai',
  maxConcurrency: 5,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
};

export function createRedisConnection(): Redis {
  return new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
  });
}

export function createQueue(name: string, config: Partial<BullConfig> = {}): Queue {
  const finalConfig = { ...defaultBullConfig, ...config };
  const redis = createRedisConnection();
  
  return new Queue(name, {
    connection: redis,
    prefix: finalConfig.queuePrefix,
    defaultJobOptions: finalConfig.defaultJobOptions,
  });
}

export function createWorker(
  name: string,
  processor: (job: any) => Promise<any>,
  config: Partial<BullConfig> = {}
): Worker {
  const finalConfig = { ...defaultBullConfig, ...config };
  const redis = createRedisConnection();
  
  return new Worker(name, processor, {
    connection: redis,
    prefix: finalConfig.queuePrefix,
    concurrency: finalConfig.maxConcurrency,
  });
}

// QueueScheduler was removed in newer versions of BullMQ
// Use Queue with delayed jobs instead
export function createScheduler(name: string, config: Partial<BullConfig> = {}): Queue {
  const finalConfig = { ...defaultBullConfig, ...config };
  const redis = createRedisConnection();
  
  return new Queue(name, {
    connection: redis,
    prefix: finalConfig.queuePrefix,
  });
}
