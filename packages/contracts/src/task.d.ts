import { z } from 'zod';
export declare const TaskInputSchema: z.ZodObject<{
    topic: z.ZodString;
    topK: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    topic: string;
    topK: number;
}, {
    topic: string;
    topK?: number | undefined;
}>;
export declare const TaskOutputSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        summary: z.ZodString;
        source: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        url: string;
        summary: string;
        source: string;
    }, {
        name: string;
        url: string;
        summary: string;
        source: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    items: {
        name: string;
        url: string;
        summary: string;
        source: string;
    }[];
}, {
    items: {
        name: string;
        url: string;
        summary: string;
        source: string;
    }[];
}>;
export declare const WriterInputSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        url: string;
    }, {
        name: string;
        url: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    items: {
        name: string;
        url: string;
    }[];
}, {
    items: {
        name: string;
        url: string;
    }[];
}>;
export declare const WriterOutputSchema: z.ZodObject<{
    report: z.ZodString;
}, "strip", z.ZodTypeAny, {
    report: string;
}, {
    report: string;
}>;
export declare const CriticInputSchema: z.ZodObject<{
    draft: z.ZodString;
    rules: z.ZodArray<z.ZodEnum<["fact", "style", "consistency"]>, "many">;
}, "strip", z.ZodTypeAny, {
    draft: string;
    rules: ("fact" | "style" | "consistency")[];
}, {
    draft: string;
    rules: ("fact" | "style" | "consistency")[];
}>;
export declare const CriticOutputSchema: z.ZodObject<{
    finalReport: z.ZodString;
    issues: z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        message: z.ZodString;
        location: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        message: string;
        type: string;
        location?: string | undefined;
    }, {
        message: string;
        type: string;
        location?: string | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    issues: {
        message: string;
        type: string;
        location?: string | undefined;
    }[];
    finalReport: string;
}, {
    issues: {
        message: string;
        type: string;
        location?: string | undefined;
    }[];
    finalReport: string;
}>;
export declare const RetryPolicySchema: z.ZodObject<{
    maxRetries: z.ZodDefault<z.ZodNumber>;
    backoff: z.ZodDefault<z.ZodEnum<["linear", "exponential"]>>;
    delayMs: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    maxRetries: number;
    backoff: "linear" | "exponential";
    delayMs: number;
}, {
    maxRetries?: number | undefined;
    backoff?: "linear" | "exponential" | undefined;
    delayMs?: number | undefined;
}>;
export declare const TaskSchema: z.ZodObject<{
    id: z.ZodString;
    type: z.ZodEnum<["researcher", "writer", "critic", "router"]>;
    description: z.ZodString;
    tools: z.ZodArray<z.ZodString, "many">;
    budgetUSD: z.ZodDefault<z.ZodNumber>;
    inputSchema: z.ZodAny;
    outputSchema: z.ZodAny;
    memoryKeys: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    deps: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    retryPolicy: z.ZodObject<{
        maxRetries: z.ZodDefault<z.ZodNumber>;
        backoff: z.ZodDefault<z.ZodEnum<["linear", "exponential"]>>;
        delayMs: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        maxRetries: number;
        backoff: "linear" | "exponential";
        delayMs: number;
    }, {
        maxRetries?: number | undefined;
        backoff?: "linear" | "exponential" | undefined;
        delayMs?: number | undefined;
    }>;
    timeoutSec: z.ZodDefault<z.ZodNumber>;
    payload: z.ZodOptional<z.ZodAny>;
}, "strip", z.ZodTypeAny, {
    id: string;
    type: "researcher" | "writer" | "critic" | "router";
    description: string;
    tools: string[];
    budgetUSD: number;
    memoryKeys: string[];
    deps: string[];
    retryPolicy: {
        maxRetries: number;
        backoff: "linear" | "exponential";
        delayMs: number;
    };
    timeoutSec: number;
    inputSchema?: any;
    outputSchema?: any;
    payload?: any;
}, {
    id: string;
    type: "researcher" | "writer" | "critic" | "router";
    description: string;
    tools: string[];
    retryPolicy: {
        maxRetries?: number | undefined;
        backoff?: "linear" | "exponential" | undefined;
        delayMs?: number | undefined;
    };
    budgetUSD?: number | undefined;
    inputSchema?: any;
    outputSchema?: any;
    memoryKeys?: string[] | undefined;
    deps?: string[] | undefined;
    timeoutSec?: number | undefined;
    payload?: any;
}>;
export type Task = z.infer<typeof TaskSchema>;
export type TaskInput = z.infer<typeof TaskInputSchema>;
export type TaskOutput = z.infer<typeof TaskOutputSchema>;
export type WriterInput = z.infer<typeof WriterInputSchema>;
export type WriterOutput = z.infer<typeof WriterOutputSchema>;
export type CriticInput = z.infer<typeof CriticInputSchema>;
export type CriticOutput = z.infer<typeof CriticOutputSchema>;
export type RetryPolicy = z.infer<typeof RetryPolicySchema>;
