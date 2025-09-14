import { z } from 'zod';
export declare const TaskResultSchema: z.ZodObject<{
    taskId: z.ZodString;
    ok: z.ZodBoolean;
    output: z.ZodOptional<z.ZodAny>;
    cost: z.ZodDefault<z.ZodNumber>;
    tokens: z.ZodDefault<z.ZodNumber>;
    startedAt: z.ZodDate;
    finishedAt: z.ZodOptional<z.ZodDate>;
    error: z.ZodOptional<z.ZodString>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
}, "strip", z.ZodTypeAny, {
    cost: number;
    taskId: string;
    ok: boolean;
    tokens: number;
    startedAt: Date;
    metadata?: Record<string, any> | undefined;
    output?: any;
    finishedAt?: Date | undefined;
    error?: string | undefined;
}, {
    taskId: string;
    ok: boolean;
    startedAt: Date;
    cost?: number | undefined;
    metadata?: Record<string, any> | undefined;
    output?: any;
    tokens?: number | undefined;
    finishedAt?: Date | undefined;
    error?: string | undefined;
}>;
export type TaskResult = z.infer<typeof TaskResultSchema>;
