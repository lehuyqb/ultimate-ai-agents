"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskResultSchema = void 0;
const zod_1 = require("zod");
exports.TaskResultSchema = zod_1.z.object({
    taskId: zod_1.z.string(),
    ok: zod_1.z.boolean(),
    output: zod_1.z.any().optional(),
    cost: zod_1.z.number().min(0).default(0),
    tokens: zod_1.z.number().min(0).default(0),
    startedAt: zod_1.z.date(),
    finishedAt: zod_1.z.date().optional(),
    error: zod_1.z.string().optional(),
    metadata: zod_1.z.record(zod_1.z.any()).optional(),
});
