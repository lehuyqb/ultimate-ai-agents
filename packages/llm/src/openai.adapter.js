"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIAdapter = void 0;
const openai_1 = __importDefault(require("openai"));
// OpenAI pricing per 1K tokens (as of 2024)
const OPENAI_PRICING = {
    'gpt-4-turbo-preview': { input: 0.01, output: 0.03 },
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-3.5-turbo': { input: 0.001, output: 0.002 },
    'gpt-3.5-turbo-16k': { input: 0.003, output: 0.004 },
};
class OpenAIAdapter {
    name = 'openai';
    client;
    config;
    constructor(config) {
        this.config = config;
        this.client = new openai_1.default({
            apiKey: config.apiKey,
            baseURL: config.baseUrl,
        });
    }
    async generateText(prompt, options = {}) {
        const finalOptions = { ...this.config.defaultOptions, ...options };
        const model = finalOptions.model || this.config.model;
        try {
            const completion = await this.client.chat.completions.create({
                model,
                messages: [{ role: 'user', content: prompt }],
                temperature: finalOptions.temperature,
                max_completion_tokens: finalOptions.maxTokens,
                top_p: finalOptions.topP,
                frequency_penalty: finalOptions.frequencyPenalty,
                presence_penalty: finalOptions.presencePenalty,
                stop: finalOptions.stop,
            });
            const text = completion.choices[0]?.message?.content || '';
            const usage = completion.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
            const cost = this.calculateCost(usage.prompt_tokens, usage.completion_tokens, model);
            return {
                text,
                usage: {
                    promptTokens: usage.prompt_tokens,
                    completionTokens: usage.completion_tokens,
                    totalTokens: usage.total_tokens,
                },
                cost,
                metadata: {
                    model,
                    finishReason: completion.choices[0]?.finish_reason,
                },
            };
        }
        catch (error) {
            throw new Error(`OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async generateStructured(prompt, schema, options = {}) {
        const finalOptions = { ...this.config.defaultOptions, ...options };
        const model = finalOptions.model || this.config.model;
        // Add JSON formatting instruction to prompt
        const structuredPrompt = `${prompt}

IMPORTANT: Respond with ONLY valid JSON that matches this schema. Do not include any other text, explanations, or markdown formatting.

Schema: ${schema.description || 'JSON object'}`;
        try {
            const response = await this.generateText(structuredPrompt, {
                ...finalOptions,
                temperature: 0.1, // Lower temperature for structured output
            });
            let data;
            let isValid = false;
            let validationErrors = [];
            try {
                // Parse JSON response
                const jsonData = JSON.parse(response.text);
                // Validate against schema
                const validationResult = schema.safeParse(jsonData);
                if (validationResult.success) {
                    data = validationResult.data;
                    isValid = true;
                }
                else {
                    data = jsonData; // Fallback to parsed data even if invalid
                    validationErrors = validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
                }
            }
            catch (parseError) {
                throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
            }
            return {
                ...response,
                data,
                isValid,
                validationErrors: validationErrors.length > 0 ? validationErrors : undefined,
            };
        }
        catch (error) {
            throw new Error(`Structured generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    calculateCost(inputTokens, outputTokens, model) {
        const pricing = OPENAI_PRICING[model];
        if (!pricing) {
            // Default to GPT-3.5 pricing for unknown models
            return (inputTokens * 0.001 + outputTokens * 0.002) / 1000;
        }
        const inputCost = (inputTokens * pricing.input) / 1000;
        const outputCost = (outputTokens * pricing.output) / 1000;
        return inputCost + outputCost;
    }
    static create(config = {}) {
        const defaultConfig = {
            provider: 'openai',
            apiKey: process.env.OPENAI_API_KEY || '',
            model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
            defaultOptions: {
                temperature: 0.7,
                maxTokens: 4000,
                topP: 1,
            },
        };
        const finalConfig = { ...defaultConfig, ...config };
        if (!finalConfig.apiKey) {
            throw new Error('OpenAI API key is required');
        }
        return new OpenAIAdapter(finalConfig);
    }
}
exports.OpenAIAdapter = OpenAIAdapter;
