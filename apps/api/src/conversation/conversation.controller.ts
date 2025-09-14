import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Body, 
  Param, 
  HttpStatus, 
  HttpException,
  Logger 
} from '@nestjs/common';
import { ConversationService } from './conversation.service';
import { 
  CreateTurnRequest, 
  CreateTurnRequestSchema,
  CreateTurnResponse 
} from '@ultimate-ai-agents/contracts';

@Controller('conversations')
export class ConversationController {
  private readonly logger = new Logger(ConversationController.name);

  constructor(private readonly conversationService: ConversationService) {}

  /**
   * Create a new conversation
   */
  @Post()
  async createConversation(@Body() body: { title?: string }) {
    try {
      const conversation = await this.conversationService.createConversation(body.title);
      return {
        success: true,
        data: conversation,
      };
    } catch (error) {
      this.logger.error('Failed to create conversation:', error);
      throw new HttpException(
        'Failed to create conversation',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get a conversation by ID
   */
  @Get(':conversationId')
  async getConversation(@Param('conversationId') conversationId: string) {
    try {
      const conversation = await this.conversationService.getConversation(conversationId);
      if (!conversation) {
        throw new HttpException('Conversation not found', HttpStatus.NOT_FOUND);
      }

      return {
        success: true,
        data: conversation,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to get conversation ${conversationId}:`, error);
      throw new HttpException(
        'Failed to get conversation',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get all turns for a conversation
   */
  @Get(':conversationId/turns')
  async getConversationTurns(@Param('conversationId') conversationId: string) {
    try {
      const turns = await this.conversationService.getConversationTurns(conversationId);
      return {
        success: true,
        data: turns,
      };
    } catch (error) {
      this.logger.error(`Failed to get turns for conversation ${conversationId}:`, error);
      throw new HttpException(
        'Failed to get conversation turns',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get conversation with all turns and artifacts
   */
  @Get(':conversationId/full')
  async getConversationWithTurns(@Param('conversationId') conversationId: string) {
    try {
      const result = await this.conversationService.getConversationWithTurns(conversationId);
      if (!result) {
        throw new HttpException('Conversation not found', HttpStatus.NOT_FOUND);
      }

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to get conversation with turns ${conversationId}:`, error);
      throw new HttpException(
        'Failed to get conversation with turns',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Create a new turn in a conversation
   */
  @Post(':conversationId/turns')
  async createTurn(
    @Param('conversationId') conversationId: string,
    @Body() body: CreateTurnRequest
  ): Promise<CreateTurnResponse> {
    try {
      // Validate request body
      const validation = CreateTurnRequestSchema.safeParse(body);
      if (!validation.success) {
        throw new HttpException(
          `Invalid request: ${validation.error.message}`,
          HttpStatus.BAD_REQUEST
        );
      }

      const result = await this.conversationService.createTurn(conversationId, validation.data);
      return result;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to create turn for conversation ${conversationId}:`, error);
      throw new HttpException(
        'Failed to create turn',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get all active conversations
   */
  @Get()
  async getActiveConversations() {
    try {
      const conversations = await this.conversationService.getActiveConversations();
      return {
        success: true,
        data: conversations,
      };
    } catch (error) {
      this.logger.error('Failed to get active conversations:', error);
      throw new HttpException(
        'Failed to get conversations',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Archive a conversation
   */
  @Put(':conversationId/archive')
  async archiveConversation(@Param('conversationId') conversationId: string) {
    try {
      await this.conversationService.archiveConversation(conversationId);
      return {
        success: true,
        message: 'Conversation archived successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to archive conversation ${conversationId}:`, error);
      throw new HttpException(
        'Failed to archive conversation',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Delete a conversation
   */
  @Delete(':conversationId')
  async deleteConversation(@Param('conversationId') conversationId: string) {
    try {
      await this.conversationService.deleteConversation(conversationId);
      return {
        success: true,
        message: 'Conversation deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete conversation ${conversationId}:`, error);
      throw new HttpException(
        'Failed to delete conversation',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
