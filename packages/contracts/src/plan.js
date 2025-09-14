"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanSchema = exports.FinalAggregationSchema = exports.ExecutionConfigSchema = void 0;
const zod_1 = require("zod");
const task_1 = require("./task");
exports.ExecutionConfigSchema = zod_1.z.object({
    maxDepth: zod_1.z.number().min(1).max(5).default(3),
    maxChildren: zod_1.z.number().min(1).max(10).default(5),
    globalBudgetUSD: zod_1.z.number().min(0.50).max(50.00).default(2.00),
    timeoutSec: zod_1.z.number().min(60).max(3600).default(1800),
    retryPolicy: zod_1.z.object({
        maxRetries: zod_1.z.number().min(0).max(3).default(1),
        backoff: zod_1.z.enum(['linear', 'exponential']).default('exponential'),
    }),
});
exports.FinalAggregationSchema = zod_1.z.object({
    strategy: zod_1.z.union([
        zod_1.z.string().regex(/^take_finalReport_from_task.*/),
        zod_1.z.enum(['merge_text', 'dedup'])
    ]),
    taskId: zod_1.z.string().optional(), // For take_finalReport_from_task
    mergeRules: zod_1.z.record(zod_1.z.any()).optional(),
});
exports.PlanSchema = zod_1.z.object({
    plan: zod_1.z.array(task_1.TaskSchema),
    executionConfig: exports.ExecutionConfigSchema,
    finalAggregation: exports.FinalAggregationSchema,
});
