import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrchestrateService } from '../orchestrate/orchestrate.service';
import { AppWebSocketGateway } from '../websocket/websocket.gateway';
import { 
  Conversation, 
  Turn, 
  CreateTurnRequest, 
  CreateTurnResponse,
  PlannerOutput 
} from '@ultimate-ai-agents/contracts';

@Injectable()
export class ConversationService {
  private readonly logger = new Logger(ConversationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrateService: OrchestrateService,
    private readonly webSocketGateway: AppWebSocketGateway
  ) {}

  /**
   * Create a new conversation
   */
  async createConversation(title?: string): Promise<Conversation> {
    try {
      const conversation = await this.prisma.conversation.create({
        data: {
          title: title || 'New Conversation',
          status: 'ACTIVE',
          metadata: {},
        },
      });

      this.logger.log(`Created conversation: ${conversation.id}`);
      return conversation as any;
    } catch (error) {
      this.logger.error('Failed to create conversation:', error);
      throw new Error(`Failed to create conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get a conversation by ID
   */
  async getConversation(conversationId: string): Promise<Conversation | null> {
    try {
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
      });

      return conversation as any;
    } catch (error) {
      this.logger.error(`Failed to get conversation ${conversationId}:`, error);
      return null;
    }
  }

  /**
   * Get all turns for a conversation
   */
  async getConversationTurns(conversationId: string): Promise<Turn[]> {
    try {
      const turns = await this.prisma.turn.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
      });

      return turns as any[];
    } catch (error) {
      this.logger.error(`Failed to get turns for conversation ${conversationId}:`, error);
      return [];
    }
  }

  /**
   * Create a new turn and trigger a run
   */
  async createTurn(
    conversationId: string, 
    request: CreateTurnRequest
  ): Promise<CreateTurnResponse> {
    try {
      this.logger.log(`Creating turn for conversation ${conversationId}`);

      // Verify conversation exists
      const conversation = await this.getConversation(conversationId);
      if (!conversation) {
        throw new Error(`Conversation ${conversationId} not found`);
      }

      // Create the user turn
      const userTurn = await this.prisma.turn.create({
        data: {
          conversationId,
          role: 'USER',
          content: request.content,
          metadata: request.metadata || {},
        },
      });

      // Emit WebSocket event for user turn
      this.webSocketGateway.emitConversationTurnAdded(conversationId, userTurn);

      // Generate plan using the orchestrate service
      const plannerOutput: PlannerOutput = await this.orchestrateService.callOrchestrator('v1/orchestrate/planner/generate', 'POST', {
        goal: request.content
      });

      // Create assistant turn with plan summary
      const assistantTurn = await this.prisma.turn.create({
        data: {
          conversationId,
          role: 'ASSISTANT',
          content: plannerOutput.summary || 'I\'ve created a plan to help you with that. Let me execute it now.',
          metadata: {
            plannerOutput: plannerOutput as any,
            conversationHints: plannerOutput.conversationHints,
          },
        },
      });

      // Emit WebSocket event for assistant turn
      this.webSocketGateway.emitConversationTurnAdded(conversationId, assistantTurn);

      // Check if this is a chatbot response, simple answer, or needs more information
      if (plannerOutput.isChatbotResponse) {
        this.logger.log(`Chatbot response provided for conversation ${conversationId}, not creating run`);
        
        // Update the assistant turn with the chatbot response
        await this.prisma.turn.update({
          where: { id: assistantTurn.id },
          data: {
            artifacts: {
              plan: plannerOutput as any,
              isChatbotResponse: true,
            },
          },
        });

        return {
          turn: userTurn as any,
          runId: '',
          status: 'CHATBOT_RESPONSE',
        };
      }
      
      if (plannerOutput.isSimpleAnswer) {
        this.logger.log(`Simple answer provided for conversation ${conversationId}, not creating run`);
        
        // Update the assistant turn with the simple answer
        await this.prisma.turn.update({
          where: { id: assistantTurn.id },
          data: {
            artifacts: {
              plan: plannerOutput as any,
              isSimpleAnswer: true,
            },
          },
        });

        return {
          turn: userTurn as any,
          runId: '',
          status: 'SIMPLE_ANSWER',
        };
      }
      
      if (plannerOutput.needsMoreInformation) {
        this.logger.log(`More information needed for conversation ${conversationId}, not creating run`);
        
        // Update the assistant turn to indicate more information is needed
        await this.prisma.turn.update({
          where: { id: assistantTurn.id },
          data: {
            artifacts: {
              plan: plannerOutput as any,
              needsMoreInformation: true,
              missingInformation: plannerOutput.missingInformation,
              directQuestion: plannerOutput.conversationHints?.[0]?.text,
            },
          },
        });

        return {
          turn: userTurn as any,
          runId: '',
          status: 'NEEDS_MORE_INFO',
        };
      }

      // Create a run using the orchestrator service (this will create tasks and start execution)
      const orchestrateResponse = await this.orchestrateService.callOrchestrator('', 'POST', {
        goal: request.content,
        plan: plannerOutput,
        budgetUSD: plannerOutput.executionConfig.globalBudgetUSD,
        maxDepth: plannerOutput.executionConfig.maxDepth,
        maxChildren: plannerOutput.executionConfig.maxChildren,
      });

      // Get the created run from the database
      const run = await this.prisma.run.findUnique({
        where: { id: orchestrateResponse.runId },
      });

      if (!run) {
        throw new Error(`Failed to retrieve created run ${orchestrateResponse.runId}`);
      }

      // Update the run with conversation metadata
      await this.prisma.run.update({
        where: { id: run.id },
        data: {
          conversationId: conversationId,
          metadata: {
            ...(run.metadata as any || {}),
            conversationTurnId: userTurn.id,
            agentPrompts: plannerOutput.agentPrompts,
          },
        },
      });

      // Update the assistant turn with run information
      await this.prisma.turn.update({
        where: { id: assistantTurn.id },
        data: {
          artifacts: {
            runId: run.id,
            plan: plannerOutput as any,
          },
        },
      });

      this.logger.log(`Created turn ${userTurn.id} and run ${run.id} for conversation ${conversationId}`);

      return {
        turn: userTurn as any,
        runId: run.id,
        status: orchestrateResponse.status,
      };
    } catch (error) {
      this.logger.error(`Failed to create turn for conversation ${conversationId}:`, error);
      throw new Error(`Failed to create turn: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update turn with run results
   */
  async updateTurnWithRunResults(turnId: string, runId: string, results: any): Promise<void> {
    try {
      await this.prisma.turn.update({
        where: { id: turnId },
        data: {
          artifacts: {
            runId: runId,
            results: results,
          },
        },
      });

      this.logger.log(`Updated turn ${turnId} with run results`);
    } catch (error) {
      this.logger.error(`Failed to update turn ${turnId} with run results:`, error);
    }
  }

  /**
   * Get conversation with all turns and artifacts
   */
  async getConversationWithTurns(conversationId: string): Promise<{
    conversation: Conversation;
    turns: Turn[];
  } | null> {
    try {
      const conversation = await this.getConversation(conversationId);
      if (!conversation) {
        return null;
      }

      const turns = await this.getConversationTurns(conversationId);
      
      return {
        conversation,
        turns,
      };
    } catch (error) {
      this.logger.error(`Failed to get conversation with turns ${conversationId}:`, error);
      return null;
    }
  }

  /**
   * Archive a conversation
   */
  async archiveConversation(conversationId: string): Promise<void> {
    try {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { status: 'ARCHIVED' },
      });

      this.logger.log(`Archived conversation ${conversationId}`);
    } catch (error) {
      this.logger.error(`Failed to archive conversation ${conversationId}:`, error);
      throw new Error(`Failed to archive conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a conversation
   */
  async deleteConversation(conversationId: string): Promise<void> {
    try {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { status: 'DELETED' },
      });

      this.logger.log(`Deleted conversation ${conversationId}`);
    } catch (error) {
      this.logger.error(`Failed to delete conversation ${conversationId}:`, error);
      throw new Error(`Failed to delete conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get all active conversations
   */
  async getActiveConversations(): Promise<Conversation[]> {
    try {
      const conversations = await this.prisma.conversation.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { updatedAt: 'desc' },
      });

      return conversations as any[];
    } catch (error) {
      this.logger.error('Failed to get active conversations:', error);
      return [];
    }
  }
}
