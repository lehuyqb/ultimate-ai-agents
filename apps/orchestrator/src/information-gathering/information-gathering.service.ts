import { Injectable, Logger } from '@nestjs/common';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { z } from 'zod';

// Schema for information gathering analysis
const InformationGatheringSchema = z.object({
  requestType: z.enum(['chatbot_response', 'simple_question', 'needs_more_info', 'ready_for_plan']),
  directAnswer: z.string().optional(), // Direct answer for simple questions or chatbot responses
  directQuestion: z.string().optional(), // Single direct question to ask the user
  missingInformation: z.array(z.object({
    category: z.string(),
    question: z.string().optional(),
    description: z.string().optional(),
    importance: z.enum(['critical', 'important', 'optional']),
    examples: z.array(z.string()).optional(),
  })),
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
});

export type InformationGatheringResult = z.infer<typeof InformationGatheringSchema>;

@Injectable()
export class InformationGatheringService {
  private readonly logger = new Logger(InformationGatheringService.name);
  private readonly llm: OpenAIAdapter;

  constructor() {
    this.llm = OpenAIAdapter.create({
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    });
  }

  async analyzeRequest(goal: string): Promise<InformationGatheringResult> {
    try {
      this.logger.log(`Analyzing request for missing information: ${goal}`);

      const analysisPrompt = this.createAnalysisPrompt(goal);
      
      const response = await this.llm.generateStructured(
        analysisPrompt, 
        InformationGatheringSchema,
        {
          maxTokens: 2000,
          temperature: 0.3, // Lower temperature for more consistent analysis
        }
      );

      this.logger.log(`Information gathering analysis completed. Request type: ${response.data.requestType}`);
      
      return response.data;
    } catch (error) {
      this.logger.error('Failed to analyze request for missing information:', error);
      
      // Fallback: assume we have enough information to proceed
      return {
        requestType: 'ready_for_plan',
        directAnswer: undefined,
        directQuestion: undefined,
        missingInformation: [],
        confidence: 0.5,
        reasoning: 'Analysis failed, proceeding with available information',
      };
    }
  }

  private createAnalysisPrompt(goal: string): string {
    return `
You are an intelligent AI assistant that can act as both a chatbot and a project planner. You can:
1. Answer questions about your own capabilities and the system
2. Answer general knowledge questions directly
3. Ask for more information if the request is too vague for plan creation
4. Create detailed execution plans when sufficient information is provided

**System Capabilities:**
- I can create detailed execution plans using specialized AI agents (researcher, writer, critic, marketer, project manager, engineer, designer, analyst)
- I can analyze data, create content, develop strategies, and manage complex projects
- I can work with various tools including web search, data analysis, content generation, and more
- I can handle tasks with budgets up to $3.00 and create plans with up to 3 levels of task dependencies
- I can generate plans for marketing, content creation, research, analysis, and technical projects

**User's Request:** "${goal}"

**Your Task:** Analyze this request and determine the appropriate response type.

**IMPORTANT:** 
1. You MUST always include the "requestType" field in your response
2. If the user is asking about your capabilities, what you can do, how you work, or any greeting combined with capability questions, classify it as 'chatbot_response' and provide a helpful answer about your abilities
3. Choose the appropriate requestType from: "chatbot_response", "simple_question", "needs_more_info", or "ready_for_plan"

**Analysis Criteria:**
1. **Clarity**: Is the goal specific and clear?
2. **Scope**: Is the scope of work well-defined?
3. **Context**: Do we have enough context about the domain/industry?
4. **Requirements**: Are specific requirements or constraints mentioned?
5. **Success Criteria**: Is it clear what success looks like?
6. **Timeline**: Are there any time constraints or deadlines?
7. **Resources**: Are there any resource constraints or preferences?
8. **Audience**: Who is the target audience or end user?
9. **Format**: What format or deliverable is expected?
10. **Quality Standards**: Are there any quality or compliance requirements?

**Categories of Missing Information:**
- **Scope & Requirements**: What exactly needs to be done
- **Context & Domain**: Industry, market, or domain-specific information
- **Constraints**: Time, budget, resources, or other limitations
- **Success Criteria**: How to measure success or completion
- **Audience & Format**: Who will use this and in what format
- **Quality & Standards**: Any specific quality requirements
- **Technical Details**: Specific technical requirements or preferences

**Examples of Requests That Need More Information:**
- "Create a marketing strategy" (too vague)
- "Build an app" (missing scope, platform, features)
- "Write content" (missing topic, audience, format, length)
- "Analyze data" (missing data source, analysis type, output format)
- "Improve our process" (missing current process, improvement goals)

**Examples of Chatbot Questions (answer about capabilities):**
- "What can you do?"
- "What are your capabilities?"
- "How do you work?"
- "What agents do you have?"
- "What tools can you use?"
- "What is your budget limit?"
- "How many tasks can you handle?"
- "What types of projects can you help with?"
- "Hi there, what can you do for me?"
- "Hello, what are your capabilities?"
- "Hey, how can you help me?"
- "What do you do?"
- "How can you assist me?"
- "Tell me about yourself"
- "What services do you offer?"

**Examples of Simple Questions (answer directly):**
- "What is machine learning?"
- "How do I improve my website's SEO?"
- "What are the benefits of cloud computing?"
- "What is the difference between React and Vue?"
- "How can I reduce customer churn?"

**Examples of Requests With Sufficient Information (ready for plan):**
- "Create a 30-day social media marketing strategy for a B2B SaaS startup targeting small businesses, focusing on LinkedIn and Twitter, with a budget of $5,000"
- "Write a 2,000-word blog post about AI trends in 2024 for tech professionals, including 3 case studies and actionable insights"
- "Analyze our Q3 sales data from Salesforce to identify top-performing regions and create a PowerPoint presentation for the executive team"

**Response Guidelines:**
- **chatbot_response**: For questions about your capabilities, how you work, or system information
  - This includes greetings combined with capability questions (e.g., "Hi, what can you do?")
  - This includes any question asking about what you can do, how you work, or your abilities
  - Provide a directAnswer explaining your capabilities and how you can help
  - Be helpful and informative about what you can do
  - Include relevant examples of your capabilities
- **simple_question**: For general knowledge questions that can be answered directly without creating a plan
  - Provide a directAnswer with helpful, accurate information
  - Keep the answer concise but informative (2-3 sentences)
- **needs_more_info**: For vague requests that need clarification before creating a plan
  - Provide a SINGLE directQuestion that asks for the most critical missing information
  - The directQuestion should be conversational and easy to understand
  - Focus on the most important missing piece of information that would enable plan creation
- **ready_for_plan**: For detailed requests that have sufficient information to create a plan
  - No additional fields needed, the system will proceed with plan creation
- Rate importance as 'critical' for information that would significantly impact plan quality
- Rate importance as 'important' for information that would improve plan effectiveness
- Rate importance as 'optional' for nice-to-have information

**CRITICAL JSON REQUIREMENTS:**
- You MUST respond with valid JSON only
- Do NOT include any text before or after the JSON
- Do NOT use markdown formatting or code blocks
- Ensure all required fields are present, especially "requestType"
- Use proper JSON syntax with double quotes

**REQUIRED JSON STRUCTURE:**
{
  "requestType": "chatbot_response" | "simple_question" | "needs_more_info" | "ready_for_plan",
  "directAnswer": "string (optional)",
  "directQuestion": "string (optional)",
  "missingInformation": [
    {
      "category": "string",
      "description": "string",
      "importance": "critical" | "important" | "optional",
      "examples": ["string"] (optional)
    }
  ],
  "confidence": number (0-1),
  "reasoning": "string"
}

**EXAMPLE RESPONSES:**

For "What can you do?":
{
  "requestType": "chatbot_response",
  "directAnswer": "I'm an AI assistant that can create detailed execution plans using specialized agents...",
  "confidence": 0.9,
  "reasoning": "User is asking about my capabilities"
}

For "Create a marketing strategy":
{
  "requestType": "needs_more_info",
  "directQuestion": "What type of marketing strategy are you looking for, and who is your target audience?",
  "missingInformation": [
    {
      "category": "Scope & Requirements",
      "description": "Specific type of marketing strategy and target audience",
      "importance": "critical"
    },
    {
      "category": "Context & Domain",
      "description": "Industry, market, and business context",
      "importance": "important"
    }
  ],
  "confidence": 0.8,
  "reasoning": "Request is too vague, need more specific information"
}

Respond with a JSON object following this exact structure.
`;
  }

}
