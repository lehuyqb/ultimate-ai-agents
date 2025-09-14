import { z } from 'zod';
export declare const ExecutionConfigSchema: z.ZodObject<{
    maxDepth: z.ZodDefault<z.ZodNumber>;
    maxChildren: z.ZodDefault<z.ZodNumber>;
    globalBudgetUSD: z.ZodDefault<z.ZodNumber>;
    timeoutSec: z.ZodDefault<z.ZodNumber>;
    retryPolicy: z.ZodObject<{
        maxRetries: z.ZodDefault<z.ZodNumber>;
        backoff: z.ZodDefault<z.ZodEnum<["linear", "exponential"]>>;
    }, "strip", z.ZodTypeAny, {
        maxRetries: number;
        backoff: "linear" | "exponential";
    }, {
        maxRetries?: number | undefined;
        backoff?: "linear" | "exponential" | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    retryPolicy: {
        maxRetries: number;
        backoff: "linear" | "exponential";
    };
    timeoutSec: number;
    maxDepth: number;
    maxChildren: number;
    globalBudgetUSD: number;
}, {
    retryPolicy: {
        maxRetries?: number | undefined;
        backoff?: "linear" | "exponential" | undefined;
    };
    timeoutSec?: number | undefined;
    maxDepth?: number | undefined;
    maxChildren?: number | undefined;
    globalBudgetUSD?: number | undefined;
}>;
export declare const FinalAggregationSchema: z.ZodObject<{
    strategy: z.ZodEnum<["take_finalReport_from_taskX", "merge_text", "dedup"]>;
    taskId: z.ZodOptional<z.ZodString>;
    mergeRules: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
}, "strip", z.ZodTypeAny, {
    strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
    taskId?: string | undefined;
    mergeRules?: Record<string, any> | undefined;
}, {
    strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
    taskId?: string | undefined;
    mergeRules?: Record<string, any> | undefined;
}>;
export declare const PlanSchema: z.ZodObject<{
    plan: z.ZodArray<z.ZodObject<{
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
    }>, "many">;
    executionConfig: z.ZodObject<{
        maxDepth: z.ZodDefault<z.ZodNumber>;
        maxChildren: z.ZodDefault<z.ZodNumber>;
        globalBudgetUSD: z.ZodDefault<z.ZodNumber>;
        timeoutSec: z.ZodDefault<z.ZodNumber>;
        retryPolicy: z.ZodObject<{
            maxRetries: z.ZodDefault<z.ZodNumber>;
            backoff: z.ZodDefault<z.ZodEnum<["linear", "exponential"]>>;
        }, "strip", z.ZodTypeAny, {
            maxRetries: number;
            backoff: "linear" | "exponential";
        }, {
            maxRetries?: number | undefined;
            backoff?: "linear" | "exponential" | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        retryPolicy: {
            maxRetries: number;
            backoff: "linear" | "exponential";
        };
        timeoutSec: number;
        maxDepth: number;
        maxChildren: number;
        globalBudgetUSD: number;
    }, {
        retryPolicy: {
            maxRetries?: number | undefined;
            backoff?: "linear" | "exponential" | undefined;
        };
        timeoutSec?: number | undefined;
        maxDepth?: number | undefined;
        maxChildren?: number | undefined;
        globalBudgetUSD?: number | undefined;
    }>;
    finalAggregation: z.ZodObject<{
        strategy: z.ZodEnum<["take_finalReport_from_taskX", "merge_text", "dedup"]>;
        taskId: z.ZodOptional<z.ZodString>;
        mergeRules: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
    }, "strip", z.ZodTypeAny, {
        strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
        taskId?: string | undefined;
        mergeRules?: Record<string, any> | undefined;
    }, {
        strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
        taskId?: string | undefined;
        mergeRules?: Record<string, any> | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    plan: {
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
    }[];
    executionConfig: {
        retryPolicy: {
            maxRetries: number;
            backoff: "linear" | "exponential";
        };
        timeoutSec: number;
        maxDepth: number;
        maxChildren: number;
        globalBudgetUSD: number;
    };
    finalAggregation: {
        strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
        taskId?: string | undefined;
        mergeRules?: Record<string, any> | undefined;
    };
}, {
    plan: {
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
    }[];
    executionConfig: {
        retryPolicy: {
            maxRetries?: number | undefined;
            backoff?: "linear" | "exponential" | undefined;
        };
        timeoutSec?: number | undefined;
        maxDepth?: number | undefined;
        maxChildren?: number | undefined;
        globalBudgetUSD?: number | undefined;
    };
    finalAggregation: {
        strategy: "take_finalReport_from_taskX" | "merge_text" | "dedup";
        taskId?: string | undefined;
        mergeRules?: Record<string, any> | undefined;
    };
}>;
export type Plan = z.infer<typeof PlanSchema>;
export type ExecutionConfig = z.infer<typeof ExecutionConfigSchema>;
export type FinalAggregation = z.infer<typeof FinalAggregationSchema>;
