import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../storage/prisma.service';
import { OpenAIAdapter } from '@ultimate-ai-agents/llm';
import { AgentPrompt, AgentArchetype } from '@ultimate-ai-agents/contracts';
import * as crypto from 'crypto';

@Injectable()
export class PromptFactoryService {
  private readonly logger = new Logger(PromptFactoryService.name);
  private readonly llm: OpenAIAdapter;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService
  ) {
    this.llm = OpenAIAdapter.create({
      apiKey: configService.get('openai.apiKey'),
      model: configService.get('openai.model'),
    });
  }

  /**
   * Get or create agent prompts for a given set of agent types
   */
  async getOrCreateAgentPrompts(
    agentTypes: string[],
    context: string,
    variables: Record<string, any> = {}
  ): Promise<AgentPrompt[]> {
    const prompts: AgentPrompt[] = [];

    for (const agentType of agentTypes) {
      try {
        // First, try to find an existing prompt template
        const existingPrompt = await this.findBestMatchingPrompt(agentType, context, variables);
        
        if (existingPrompt) {
          this.logger.log(`Reusing existing prompt for agent type: ${agentType}`);
          prompts.push(existingPrompt);
        } else {
          // Generate a new prompt template
          const newPrompt = await this.generateNewPrompt(agentType, context, variables);
          prompts.push(newPrompt);
        }
      } catch (error) {
        this.logger.error(`Failed to get/create prompt for agent type ${agentType}:`, error);
        // Fallback to a basic prompt
        const fallbackPrompt = await this.createFallbackPrompt(agentType);
        prompts.push(fallbackPrompt);
      }
    }

    return prompts;
  }

  /**
   * Find the best matching prompt template using vector similarity
   */
  private async findBestMatchingPrompt(
    agentType: string,
    context: string,
    variables: Record<string, any>
  ): Promise<AgentPrompt | null> {
    try {
      // Get archetype for this agent type
      const archetype = await this.getOrCreateArchetype(agentType);
      
      // For now, we'll use a simple text-based similarity search
      // In production, this would use vector embeddings with pgvector
      const contextHash = this.generateContextHash(context, variables);
      
      const existingTemplates = await this.prisma.promptTemplate.findMany({
        where: {
          archetypeId: archetype.id,
          // In a real implementation, we'd use vector similarity here
          // For now, we'll look for templates with similar context
        },
        orderBy: {
          scoreQuality: 'desc',
        },
        take: 5,
      });

      if (existingTemplates.length === 0) {
        return null;
      }

      // Simple similarity check - in production, use vector similarity
      const bestMatch = existingTemplates[0];
      
      // Check if the context is similar enough to reuse
      if (this.isContextSimilar(context, bestMatch.variables as any)) {
        // Increment usage count
        await this.prisma.promptTemplate.update({
          where: { id: bestMatch.id },
          data: { usageCount: { increment: 1 } },
        });

        return this.mapToAgentPrompt(bestMatch, agentType);
      }

      return null;
    } catch (error) {
      this.logger.error('Error finding matching prompt:', error);
      return null;
    }
  }

  /**
   * Generate a new prompt template using LLM
   */
  private async generateNewPrompt(
    agentType: string,
    context: string,
    variables: Record<string, any>
  ): Promise<AgentPrompt> {
    this.logger.log(`Generating new prompt for agent type: ${agentType}`);

    const archetype = await this.getOrCreateArchetype(agentType);
    
    const promptGenerationPrompt = `You are a prompt engineering expert. Generate a high-quality system prompt for an AI agent with the following specifications:

Agent Type: ${agentType}
Archetype: ${archetype.name}
Description: ${archetype.description}
Skills: ${archetype.skills.join(', ')}
Tools: ${archetype.tools.join(', ')}
Context: ${context}
Variables: ${JSON.stringify(variables, null, 2)}

Requirements:
1. The prompt should be specific to the agent type and context
2. Include clear instructions for input/output handling
3. Specify the agent's role and responsibilities
4. Include guidelines for tool usage
5. Make it actionable and specific
6. Keep it under 2000 characters

CRITICAL: You MUST respond with ONLY valid JSON. Do not include markdown formatting, explanations, or additional text. Your response must start with { and end with }.

Generate a JSON response with:
{
  "systemPrompt": "The actual system prompt text",
  "inputSchema": "Zod schema for input validation",
  "outputSchema": "Zod schema for output validation",
  "variables": "Template variables used"
}

FINAL REMINDER: Your response must be ONLY valid JSON. No markdown, no explanations, no additional text. Start with { and end with }.`;

    try {
      const response = await this.llm.generateText(promptGenerationPrompt, {
        maxTokens: 8000,
      });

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
      
      this.logger.log(`Cleaned JSON text: ${cleanedText}`);
      
      const promptData = JSON.parse(cleanedText);
      
      // Create the prompt template in the database
      const hash = this.generatePromptHash(promptData.systemPrompt, variables);
      
      // Check if a prompt with this hash already exists
      let promptTemplate = await this.prisma.promptTemplate.findUnique({
        where: { hash: hash },
      });

      if (!promptTemplate) {
        // Create the prompt template if it doesn't exist
        promptTemplate = await this.prisma.promptTemplate.create({
          data: {
            archetypeId: archetype.id,
            title: `${agentType} - ${context.substring(0, 50)}...`,
            systemPrompt: promptData.systemPrompt,
            inputSchema: promptData.inputSchema,
            outputSchema: promptData.outputSchema,
            variables: variables,
            hash: hash,
            version: 1,
            embedding: [], // TODO: Generate vector embedding
            scoreQuality: 0.8, // Initial quality score
            usageCount: 1,
          },
        });
        this.logger.log(`Created new prompt template: ${promptTemplate.id}`);
      } else {
        // Increment usage count for existing prompt
        promptTemplate = await this.prisma.promptTemplate.update({
          where: { id: promptTemplate.id },
          data: { usageCount: { increment: 1 } },
        });
        this.logger.log(`Using existing prompt template: ${promptTemplate.id}`);
      }

      return this.mapToAgentPrompt(promptTemplate, agentType);
    } catch (error) {
      this.logger.error('Error generating new prompt:', error);
      throw error;
    }
  }

  /**
   * Create a fallback prompt when generation fails
   */
  private async createFallbackPrompt(agentType: string): Promise<AgentPrompt> {
    const archetype = await this.getOrCreateArchetype(agentType);
    
    const fallbackSystemPrompt = `You are a ${agentType} AI agent. Your role is to ${archetype.description}.

Skills: ${archetype.skills.join(', ')}
Available tools: ${archetype.tools.join(', ')}

Instructions:
1. Analyze the input carefully
2. Use your skills and tools appropriately
3. Provide clear, actionable output
4. Follow best practices for your role

Input: You will receive structured input based on the task requirements.
Output: Provide structured output that meets the task specifications.`;

    const promptHash = this.generatePromptHash(fallbackSystemPrompt, {});
    
    // Check if a fallback prompt with this hash already exists
    let fallbackPrompt = await this.prisma.promptTemplate.findUnique({
      where: { hash: promptHash },
    });

    if (!fallbackPrompt) {
      // Create the fallback prompt if it doesn't exist
      fallbackPrompt = await this.prisma.promptTemplate.create({
        data: {
          archetypeId: archetype.id,
          title: `${agentType} - Fallback Prompt`,
          systemPrompt: fallbackSystemPrompt,
          inputSchema: { type: 'object' },
          outputSchema: { type: 'object' },
          variables: {},
          hash: promptHash,
          version: 1,
          embedding: [],
          scoreQuality: 0.5, // Lower quality score for fallback
          usageCount: 1,
        },
      });
    } else {
      // Increment usage count for existing fallback prompt
      fallbackPrompt = await this.prisma.promptTemplate.update({
        where: { id: fallbackPrompt.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    return this.mapToAgentPrompt(fallbackPrompt, agentType);
  }

  /**
   * Get or create an agent archetype
   */
  private async getOrCreateArchetype(agentType: string): Promise<AgentArchetype> {
    let archetype = await this.prisma.agentArchetype.findUnique({
      where: { name: agentType },
    });

    if (!archetype) {
      // Create a new archetype based on the agent type
      const archetypeData = this.getArchetypeData(agentType);
      
      archetype = await this.prisma.agentArchetype.create({
        data: {
          name: agentType,
          description: archetypeData.description,
          skills: archetypeData.skills,
          tools: archetypeData.tools,
        },
      });

      this.logger.log(`Created new archetype: ${agentType}`);
    }

    return archetype as any;
  }

  /**
   * Get archetype data for different agent types
   */
  private getArchetypeData(agentType: string) {
    const archetypes = {
      researcher: {
        description: 'Conducts research and gathers information from various sources',
        skills: ['web_search', 'data_analysis', 'fact_checking', 'source_verification'],
        tools: ['web_search', 'content_scraping', 'data_extraction'],
      },
      writer: {
        description: 'Creates written content based on research and requirements',
        skills: ['content_creation', 'writing', 'editing', 'structuring'],
        tools: ['text_generation', 'content_editing', 'formatting'],
      },
      critic: {
        description: 'Reviews and critiques content for quality and accuracy',
        skills: ['critical_analysis', 'quality_assessment', 'fact_checking'],
        tools: ['content_analysis', 'quality_scoring', 'feedback_generation'],
      },
      marketer: {
        description: 'Develops marketing strategies and promotional content',
        skills: ['market_analysis', 'brand_strategy', 'content_marketing', 'campaign_planning'],
        tools: ['market_research', 'content_creation', 'analytics'],
      },
      project_manager: {
        description: 'Manages projects, timelines, and resource allocation',
        skills: ['project_planning', 'resource_management', 'timeline_management', 'coordination'],
        tools: ['project_tracking', 'resource_planning', 'timeline_management'],
      },
      engineer: {
        description: 'Develops technical solutions and implements systems',
        skills: ['system_design', 'coding', 'debugging', 'architecture'],
        tools: ['code_generation', 'system_analysis', 'testing'],
      },
      designer: {
        description: 'Creates visual designs and user experiences',
        skills: ['visual_design', 'ux_design', 'prototyping', 'user_research'],
        tools: ['design_generation', 'prototyping', 'user_testing'],
      },
      analyst: {
        description: 'Analyzes data and provides insights and recommendations',
        skills: ['data_analysis', 'statistical_analysis', 'reporting', 'insights'],
        tools: ['data_processing', 'statistical_analysis', 'report_generation'],
      },
    };

    return archetypes[agentType as keyof typeof archetypes] || {
      description: `Specialized ${agentType} agent`,
      skills: ['general_analysis', 'problem_solving'],
      tools: ['general_tools'],
    };
  }

  /**
   * Map database prompt template to AgentPrompt
   */
  private mapToAgentPrompt(template: any, agentType: string): AgentPrompt {
    return {
      id: template.id,
      archetypeId: template.archetypeId,
      agentType: agentType,
      systemPrompt: template.systemPrompt,
      inputSchema: template.inputSchema,
      outputSchema: template.outputSchema,
      variables: template.variables,
      version: template.version,
    };
  }

  /**
   * Generate a hash for prompt deduplication
   */
  private generatePromptHash(systemPrompt: string, variables: Record<string, any>): string {
    const content = systemPrompt + JSON.stringify(variables);
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Generate a hash for context similarity
   */
  private generateContextHash(context: string, variables: Record<string, any>): string {
    const content = context + JSON.stringify(variables);
    return crypto.createHash('md5').update(content).digest('hex');
  }

  /**
   * Simple context similarity check
   */
  private isContextSimilar(context: string, existingVariables: Record<string, any>): boolean {
    // Simple similarity check - in production, use vector similarity
    const contextWords = context.toLowerCase().split(/\s+/);
    const existingContext = JSON.stringify(existingVariables).toLowerCase();
    
    const commonWords = contextWords.filter(word => 
      existingContext.includes(word) && word.length > 3
    );
    
    return commonWords.length > 2; // Simple threshold
  }

  /**
   * Record prompt usage outcome for quality scoring
   */
  async recordPromptOutcome(
    promptTemplateId: string,
    outcomeScore: number,
    runId: string,
    agentType: string,
    variables: Record<string, any>
  ): Promise<void> {
    try {
      await this.prisma.agentPromptUse.create({
        data: {
          runId,
          promptTemplateId,
          agentType,
          variables,
          outcomeScore,
        },
      });

      // Update the prompt template's quality score
      await this.updatePromptQualityScore(promptTemplateId);
    } catch (error) {
      this.logger.error('Error recording prompt outcome:', error);
    }
  }

  /**
   * Update prompt quality score based on usage outcomes
   */
  private async updatePromptQualityScore(promptTemplateId: string): Promise<void> {
    try {
      const outcomes = await this.prisma.agentPromptUse.findMany({
        where: { promptTemplateId },
        select: { outcomeScore: true },
      });

      if (outcomes.length > 0) {
        const avgScore = outcomes.reduce((sum, outcome) => sum + (outcome.outcomeScore || 0), 0) / outcomes.length;
        
        await this.prisma.promptTemplate.update({
          where: { id: promptTemplateId },
          data: { scoreQuality: avgScore },
        });
      }
    } catch (error) {
      this.logger.error('Error updating prompt quality score:', error);
    }
  }

  /**
   * Get all prompt templates
   */
  async getAllPromptTemplates(): Promise<any[]> {
    try {
      const templates = await this.prisma.promptTemplate.findMany({
        include: {
          archetype: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return templates.map(template => ({
        id: template.id,
        archetypeId: template.archetypeId,
        title: template.title,
        systemPrompt: template.systemPrompt,
        inputSchema: template.inputSchema,
        outputSchema: template.outputSchema,
        variables: template.variables,
        hash: template.hash,
        version: template.version,
        scoreQuality: template.scoreQuality,
        usageCount: template.usageCount,
        createdAt: template.createdAt.toISOString(),
        updatedAt: template.updatedAt.toISOString(),
        archetype: template.archetype,
      }));
    } catch (error) {
      this.logger.error('Error getting all prompt templates:', error);
      throw error;
    }
  }

  /**
   * Get a specific prompt template by ID
   */
  async getPromptTemplate(id: string): Promise<any> {
    try {
      const template = await this.prisma.promptTemplate.findUnique({
        where: { id },
        include: {
          archetype: true,
        },
      });

      if (!template) {
        throw new Error(`Prompt template with ID ${id} not found`);
      }

      return {
        id: template.id,
        archetypeId: template.archetypeId,
        title: template.title,
        systemPrompt: template.systemPrompt,
        inputSchema: template.inputSchema,
        outputSchema: template.outputSchema,
        variables: template.variables,
        hash: template.hash,
        version: template.version,
        scoreQuality: template.scoreQuality,
        usageCount: template.usageCount,
        createdAt: template.createdAt.toISOString(),
        updatedAt: template.updatedAt.toISOString(),
        archetype: template.archetype,
      };
    } catch (error) {
      this.logger.error(`Error getting prompt template ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get all prompt archetypes
   */
  async getPromptArchetypes(): Promise<any[]> {
    try {
      const archetypes = await this.prisma.agentArchetype.findMany({
        orderBy: {
          name: 'asc',
        },
      });

      return archetypes.map(archetype => ({
        id: archetype.id,
        name: archetype.name,
        description: archetype.description,
        skills: archetype.skills,
        tools: archetype.tools,
      }));
    } catch (error) {
      this.logger.error('Error getting prompt archetypes:', error);
      throw error;
    }
  }

  /**
   * Create a new prompt template
   */
  async createPromptTemplate(templateData: any): Promise<any> {
    try {
      const template = await this.prisma.promptTemplate.create({
        data: {
          archetypeId: templateData.archetypeId,
          title: templateData.title,
          systemPrompt: templateData.systemPrompt,
          inputSchema: templateData.inputSchema,
          outputSchema: templateData.outputSchema,
          variables: templateData.variables || {},
          hash: this.generatePromptHash(templateData.systemPrompt, templateData.variables || {}),
          version: 1,
          scoreQuality: 0.5, // Default quality score
          usageCount: 0,
        },
        include: {
          archetype: true,
        },
      });

      return {
        id: template.id,
        archetypeId: template.archetypeId,
        title: template.title,
        systemPrompt: template.systemPrompt,
        inputSchema: template.inputSchema,
        outputSchema: template.outputSchema,
        variables: template.variables,
        hash: template.hash,
        version: template.version,
        scoreQuality: template.scoreQuality,
        usageCount: template.usageCount,
        createdAt: template.createdAt.toISOString(),
        updatedAt: template.updatedAt.toISOString(),
        archetype: template.archetype,
      };
    } catch (error) {
      this.logger.error('Error creating prompt template:', error);
      throw error;
    }
  }

  /**
   * Update an existing prompt template
   */
  async updatePromptTemplate(id: string, templateData: any): Promise<any> {
    try {
      const existingTemplate = await this.prisma.promptTemplate.findUnique({
        where: { id },
      });

      if (!existingTemplate) {
        throw new Error(`Prompt template with ID ${id} not found`);
      }

      const template = await this.prisma.promptTemplate.update({
        where: { id },
        data: {
          ...templateData,
          hash: templateData.systemPrompt ? this.generatePromptHash(templateData.systemPrompt, templateData.variables || {}) : undefined,
          version: existingTemplate.version + 1,
          updatedAt: new Date(),
        },
        include: {
          archetype: true,
        },
      });

      return {
        id: template.id,
        archetypeId: template.archetypeId,
        title: template.title,
        systemPrompt: template.systemPrompt,
        inputSchema: template.inputSchema,
        outputSchema: template.outputSchema,
        variables: template.variables,
        hash: template.hash,
        version: template.version,
        scoreQuality: template.scoreQuality,
        usageCount: template.usageCount,
        createdAt: template.createdAt.toISOString(),
        updatedAt: template.updatedAt.toISOString(),
        archetype: template.archetype,
      };
    } catch (error) {
      this.logger.error(`Error updating prompt template ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a prompt template
   */
  async deletePromptTemplate(id: string): Promise<void> {
    try {
      const template = await this.prisma.promptTemplate.findUnique({
        where: { id },
      });

      if (!template) {
        throw new Error(`Prompt template with ID ${id} not found`);
      }

      // Delete related prompt uses first
      await this.prisma.agentPromptUse.deleteMany({
        where: { promptTemplateId: id },
      });

      // Delete the template
      await this.prisma.promptTemplate.delete({
        where: { id },
      });
    } catch (error) {
      this.logger.error(`Error deleting prompt template ${id}:`, error);
      throw error;
    }
  }
}
