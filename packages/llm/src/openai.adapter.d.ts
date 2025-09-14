import { z } from 'zod';
import { LLMProvider, LLMOptions, LLMResponse, StructuredLLMResponse, LLMConfig } from './provider.types';
export declare class OpenAIAdapter implements LLMProvider {
    name: string;
    private client;
    private config;
    constructor(config: LLMConfig);
    generateText(prompt: string, options?: LLMOptions): Promise<LLMResponse>;
    generateStructured<T>(prompt: string, schema: z.ZodSchema<T>, options?: LLMOptions): Promise<StructuredLLMResponse<T>>;
    private calculateCost;
    static create(config?: Partial<LLMConfig>): OpenAIAdapter;
}
