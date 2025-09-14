import { z } from 'zod';

export const TaskInputSchema = z.object({
  topic: z.string().min(1),
  topK: z.number().max(10).default(5),
});

export const TaskOutputSchema = z.object({
  items: z.array(z.object({
    name: z.string(),
    url: z.string().url(),
    summary: z.string(),
    source: z.string(),
  })),
});

export const WriterInputSchema = z.object({
  items: z.array(z.object({
    name: z.string(),
    url: z.string().url(),
  })),
});

export const WriterOutputSchema = z.object({
  report: z.string().min(200),
});

export const CriticInputSchema = z.object({
  draft: z.string(),
  rules: z.array(z.enum(['fact', 'style', 'consistency'])),
});

export const CriticOutputSchema = z.object({
  finalReport: z.string(),
  issues: z.array(z.object({
    type: z.string(),
    message: z.string(),
    location: z.string().optional(),
  })),
});

export const RetryPolicySchema = z.object({
  maxRetries: z.number().min(0).max(3).default(1),
  backoff: z.enum(['linear', 'exponential']).default('exponential'),
  delayMs: z.number().min(100).max(10000).default(1000).optional(),
}).passthrough(); // Allow additional properties

export const ResearcherTaskSchema = z.object({
  id: z.string(),
  type: z.literal('researcher'),
  description: z.string().min(1),
  tools: z.array(z.string()),
  budgetUSD: z.number().min(0.01).max(10.00).default(0.50),
  inputSchema: z.any(), // Zod schema
  outputSchema: z.any(), // Zod schema
  memoryKeys: z.array(z.string()).default([]),
  deps: z.array(z.string()).default([]),
  retryPolicy: RetryPolicySchema,
  timeoutSec: z.number().min(30).max(3600).default(300),
  promptId: z.string().optional(), // Reference to stored prompt template
  payload: z.any(), // Made more flexible to handle LLM-generated payloads
}).passthrough(); // Allow additional properties

export const OtherTaskSchema = z.object({
  id: z.string(),
  type: z.enum(['writer', 'critic', 'router', 'marketer', 'project_manager', 'engineer', 'designer', 'analyst']),
  description: z.string().min(1),
  tools: z.array(z.string()),
  budgetUSD: z.number().min(0.01).max(10.00).default(0.50),
  inputSchema: z.any(), // Zod schema
  outputSchema: z.any(), // Zod schema
  memoryKeys: z.array(z.string()).default([]),
  deps: z.array(z.string()).default([]),
  retryPolicy: RetryPolicySchema,
  timeoutSec: z.number().min(30).max(3600).default(300),
  promptId: z.string().optional(), // Reference to stored prompt template
  payload: z.any().optional(),
}).passthrough(); // Allow additional properties

export const TaskSchema = z.union([ResearcherTaskSchema, OtherTaskSchema]);

export type Task = z.infer<typeof TaskSchema>;
export type ResearcherTask = z.infer<typeof ResearcherTaskSchema>;
export type OtherTask = z.infer<typeof OtherTaskSchema>;
export type TaskInput = z.infer<typeof TaskInputSchema>;
export type TaskOutput = z.infer<typeof TaskOutputSchema>;
export type WriterInput = z.infer<typeof WriterInputSchema>;
export type WriterOutput = z.infer<typeof WriterOutputSchema>;
export type CriticInput = z.infer<typeof CriticInputSchema>;
export type CriticOutput = z.infer<typeof CriticOutputSchema>;
export type RetryPolicy = z.infer<typeof RetryPolicySchema>;
