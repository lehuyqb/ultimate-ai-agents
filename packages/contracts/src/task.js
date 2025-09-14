"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskSchema = exports.RetryPolicySchema = exports.CriticOutputSchema = exports.CriticInputSchema = exports.WriterOutputSchema = exports.WriterInputSchema = exports.TaskOutputSchema = exports.TaskInputSchema = void 0;
const zod_1 = require("zod");
exports.TaskInputSchema = zod_1.z.object({
    topic: zod_1.z.string().min(1),
    topK: zod_1.z.number().max(10).default(5),
});
exports.TaskOutputSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        url: zod_1.z.string().url(),
        summary: zod_1.z.string(),
        source: zod_1.z.string(),
    })),
});
exports.WriterInputSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        url: zod_1.z.string().url(),
    })),
});
exports.WriterOutputSchema = zod_1.z.object({
    report: zod_1.z.string().min(200),
});
exports.CriticInputSchema = zod_1.z.object({
    draft: zod_1.z.string(),
    rules: zod_1.z.array(zod_1.z.enum(['fact', 'style', 'consistency'])),
});
exports.CriticOutputSchema = zod_1.z.object({
    finalReport: zod_1.z.string(),
    issues: zod_1.z.array(zod_1.z.object({
        type: zod_1.z.string(),
        message: zod_1.z.string(),
        location: zod_1.z.string().optional(),
    })),
});
exports.RetryPolicySchema = zod_1.z.object({
    maxRetries: zod_1.z.number().min(0).max(3).default(1),
    backoff: zod_1.z.enum(['linear', 'exponential']).default('exponential'),
    delayMs: zod_1.z.number().min(100).max(10000).default(1000),
});
exports.TaskSchema = zod_1.z.object({
    id: zod_1.z.string(),
    type: zod_1.z.enum(['researcher', 'writer', 'critic', 'router']),
    description: zod_1.z.string().min(1),
    tools: zod_1.z.array(zod_1.z.string()),
    budgetUSD: zod_1.z.number().min(0.01).max(10.00).default(0.50),
    inputSchema: zod_1.z.any(), // Zod schema
    outputSchema: zod_1.z.any(), // Zod schema
    memoryKeys: zod_1.z.array(zod_1.z.string()).default([]),
    deps: zod_1.z.array(zod_1.z.string()).default([]),
    retryPolicy: exports.RetryPolicySchema,
    timeoutSec: zod_1.z.number().min(30).max(3600).default(300),
    payload: zod_1.z.any().optional(),
});
