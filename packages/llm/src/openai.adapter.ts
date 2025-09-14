import OpenAI from 'openai';
import { z } from 'zod';
import { 
  LLMProvider, 
  LLMOptions, 
  LLMResponse, 
  StructuredLLMResponse,
  LLMConfig,
  CostCalculation 
} from './provider.types';

// OpenAI pricing per 1K tokens (as of 2024)
const OPENAI_PRICING = {
  'gpt-4-turbo-preview': { input: 0.01, output: 0.03 },
  'gpt-4': { input: 0.03, output: 0.06 },
  'gpt-3.5-turbo': { input: 0.001, output: 0.002 },
  'gpt-3.5-turbo-16k': { input: 0.003, output: 0.004 },
} as const;

export class OpenAIAdapter implements LLMProvider {
  public name = 'openai';
  private client: OpenAI;
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
    });
  }

  async generateText(prompt: string, options: LLMOptions = {}): Promise<LLMResponse> {
    const finalOptions = { ...this.config.defaultOptions, ...options };
    const model = finalOptions.model || this.config.model;

    try {
      const completion = await this.client.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        ...(model.includes('o4-mini') ? {} : { temperature: finalOptions.temperature }),
        max_completion_tokens: finalOptions.maxTokens,
        top_p: finalOptions.topP,
        frequency_penalty: finalOptions.frequencyPenalty,
        presence_penalty: finalOptions.presencePenalty,
        stop: finalOptions.stop,
      });

      const text = completion.choices[0]?.message?.content || '';
      const usage = completion.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
      
      const cost = this.calculateCost(
        usage.prompt_tokens,
        usage.completion_tokens,
        model
      );
      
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
    } catch (error) {
      throw new Error(`OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generateStructured<T>(
    prompt: string, 
    schema: z.ZodSchema<T>, 
    options: LLMOptions = {}
  ): Promise<StructuredLLMResponse<T>> {
    const finalOptions = { ...this.config.defaultOptions, ...options };

    // Add JSON formatting instruction to prompt
    const structuredPrompt = `${prompt}

CRITICAL JSON REQUIREMENTS:
- Respond with ONLY valid JSON
- Do not include markdown formatting (no \`\`\`json or \`\`\`)
- Do not include explanations or additional text
- Your response must start with { and end with }
- Ensure all strings are properly quoted
- Ensure all arrays and objects are properly formatted

Schema: ${schema.description || 'JSON object'}`;
console.log(`Structured prompt: ${structuredPrompt}`);
    try {
      const response = await this.generateText(structuredPrompt, {
        ...finalOptions,
      });

      let data: T;
      let isValid = false;
      let validationErrors: string[] = [];

      try {
        // Clean and parse JSON response
        let cleanedText = response.text.trim();
        
        // Remove markdown formatting if present
        if (cleanedText.startsWith('```json')) {
          cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
        } else if (cleanedText.startsWith('```')) {
          cleanedText = cleanedText.replace(/^```\s*/, '').replace(/\s*```$/, '');
        }
        
        // Find the first { and last } to extract JSON
        const firstBrace = cleanedText.indexOf('{');
        const lastBrace = cleanedText.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleanedText = cleanedText.substring(firstBrace, lastBrace + 1);
        }
        
        console.log(`Cleaned JSON text: ${cleanedText}`);
        
        // Parse JSON response
        const jsonData = JSON.parse(cleanedText);
        console.log(`JSON Data: ${JSON.stringify(jsonData)}`);
        
        // Validate against schema
        const validationResult = schema.safeParse(jsonData);
        if (validationResult.success) {
          data = validationResult.data;
          isValid = true;
        } else {
          data = jsonData as T; // Fallback to parsed data even if invalid
          validationErrors = validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
        }
      } catch (parseError) {
        console.error(`Raw response text: ${response.text}`);
        throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
      }

      return {
        ...response,
        data,
        isValid,
        validationErrors: validationErrors.length > 0 ? validationErrors : undefined,
      };
    } catch (error) {
      throw new Error(`Structured generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private calculateCost(
    inputTokens: number,
    outputTokens: number,
    model: string
  ): number {
    const pricing = OPENAI_PRICING[model as keyof typeof OPENAI_PRICING];
    if (!pricing) {
      // Default to GPT-3.5 pricing for unknown models
      return (inputTokens * 0.001 + outputTokens * 0.002) / 1000;
    }

    const inputCost = (inputTokens * pricing.input) / 1000;
    const outputCost = (outputTokens * pricing.output) / 1000;
    return inputCost + outputCost;
  }

  static create(config: Partial<LLMConfig> = {}): OpenAIAdapter {
    const defaultConfig: LLMConfig = {
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      defaultOptions: {
        maxTokens: 8000, // Increased from 4000 to handle larger responses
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
