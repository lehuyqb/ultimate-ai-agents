import { z } from 'zod';

export const TaskResultSchema = z.object({
  taskId: z.string(),
  ok: z.boolean(),
  output: z.any().optional(),
  cost: z.number().min(0).default(0),
  tokens: z.number().min(0).default(0),
  startedAt: z.date(),
  finishedAt: z.date().optional(),
  error: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export type TaskResult = z.infer<typeof TaskResultSchema>;
