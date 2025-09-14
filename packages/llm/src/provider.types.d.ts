export interface LLMProvider {
    name: string;
    generateText(prompt: string, options?: LLMOptions): Promise<LLMResponse>;
    generateStructured<T>(prompt: string, schema: any, options?: LLMOptions): Promise<StructuredLLMResponse<T>>;
}
export interface LLMOptions {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    stop?: string[];
}
export interface LLMResponse {
    text: string;
    usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    cost: number;
    metadata?: Record<string, any>;
}
export interface StructuredLLMResponse<T> extends LLMResponse {
    data: T;
    isValid: boolean;
    validationErrors?: string[];
}
export interface LLMConfig {
    provider: 'openai' | 'anthropic' | 'local';
    apiKey: string;
    model: string;
    baseUrl?: string;
    defaultOptions: LLMOptions;
}
export interface CostCalculation {
    inputTokens: number;
    outputTokens: number;
    model: string;
    cost: number;
}
