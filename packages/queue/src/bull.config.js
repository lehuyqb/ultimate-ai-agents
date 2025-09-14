"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultBullConfig = void 0;
exports.createRedisConnection = createRedisConnection;
exports.createQueue = createQueue;
exports.createWorker = createWorker;
exports.createScheduler = createScheduler;
const ioredis_1 = __importDefault(require("ioredis"));
const bullmq_1 = require("bullmq");
exports.defaultBullConfig = {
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
function createRedisConnection() {
    return new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379', {
        maxRetriesPerRequest: 3,
        enableReadyCheck: false,
    });
}
function createQueue(name, config = {}) {
    const finalConfig = { ...exports.defaultBullConfig, ...config };
    const redis = createRedisConnection();
    return new bullmq_1.Queue(name, {
        connection: redis,
        prefix: finalConfig.queuePrefix,
        defaultJobOptions: finalConfig.defaultJobOptions,
    });
}
function createWorker(name, processor, config = {}) {
    const finalConfig = { ...exports.defaultBullConfig, ...config };
    const redis = createRedisConnection();
    return new bullmq_1.Worker(name, processor, {
        connection: redis,
        prefix: finalConfig.queuePrefix,
        concurrency: finalConfig.maxConcurrency,
    });
}
// QueueScheduler was removed in newer versions of BullMQ
// Use Queue with delayed jobs instead
function createScheduler(name, config = {}) {
    const finalConfig = { ...exports.defaultBullConfig, ...config };
    const redis = createRedisConnection();
    return new bullmq_1.Queue(name, {
        connection: redis,
        prefix: finalConfig.queuePrefix,
    });
}
