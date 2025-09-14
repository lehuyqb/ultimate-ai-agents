import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  namespace: '/',
})
export class AppWebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(AppWebSocketGateway.name);
  private readonly subscribedRuns = new Map<string, Set<string>>(); // runId -> Set of socketIds

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    
    // Remove client from all subscribed runs
    for (const [runId, socketIds] of this.subscribedRuns.entries()) {
      socketIds.delete(client.id);
      if (socketIds.size === 0) {
        this.subscribedRuns.delete(runId);
      }
    }
  }

  @SubscribeMessage('subscribe:run')
  handleSubscribeRun(
    @MessageBody() runId: string,
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`Client ${client.id} subscribed to run ${runId}`);
    
    if (!this.subscribedRuns.has(runId)) {
      this.subscribedRuns.set(runId, new Set());
    }
    this.subscribedRuns.get(runId)!.add(client.id);
    
    // Join the room for this run
    client.join(`run:${runId}`);
    
    return { success: true, message: `Subscribed to run ${runId}` };
  }

  @SubscribeMessage('unsubscribe:run')
  handleUnsubscribeRun(
    @MessageBody() runId: string,
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`Client ${client.id} unsubscribed from run ${runId}`);
    
    const socketIds = this.subscribedRuns.get(runId);
    if (socketIds) {
      socketIds.delete(client.id);
      if (socketIds.size === 0) {
        this.subscribedRuns.delete(runId);
      }
    }
    
    // Leave the room for this run
    client.leave(`run:${runId}`);
    
    return { success: true, message: `Unsubscribed from run ${runId}` };
  }

  @SubscribeMessage('subscribe:conversation')
  handleSubscribeConversation(
    @MessageBody() conversationId: string,
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`Client ${client.id} subscribed to conversation ${conversationId}`);
    
    // Join the room for this conversation
    client.join(`conversation:${conversationId}`);
    
    return { success: true, message: `Subscribed to conversation ${conversationId}` };
  }

  @SubscribeMessage('unsubscribe:conversation')
  handleUnsubscribeConversation(
    @MessageBody() conversationId: string,
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`Client ${client.id} unsubscribed from conversation ${conversationId}`);
    
    // Leave the room for this conversation
    client.leave(`conversation:${conversationId}`);
    
    return { success: true, message: `Unsubscribed from conversation ${conversationId}` };
  }

  // Methods to emit events to subscribed clients
  emitRunStatusUpdate(runId: string, status: string, message: string) {
    this.logger.log(`Emitting run status update for ${runId}: ${status}`);
    this.server.to(`run:${runId}`).emit('run:status', {
      runId,
      status,
      message,
    });
  }

  emitTaskUpdate(runId: string, taskId: string, status: string, result?: any) {
    this.logger.log(`Emitting task update for ${runId}/${taskId}: ${status}`);
    this.server.to(`run:${runId}`).emit('run:task:update', {
      runId,
      taskId,
      status,
      result,
    });
  }

  emitRunCompleted(runId: string, finalOutput?: string, metadata?: any) {
    this.logger.log(`Emitting run completed for ${runId}`);
    this.server.to(`run:${runId}`).emit('run:completed', {
      runId,
      finalOutput,
      metadata,
    });
  }

  emitRunFailed(runId: string, error: string) {
    this.logger.log(`Emitting run failed for ${runId}: ${error}`);
    this.server.to(`run:${runId}`).emit('run:failed', {
      runId,
      error,
    });
  }

  // Conversation-specific events
  emitConversationTurnAdded(conversationId: string, turn: any) {
    this.logger.log(`Emitting turn added for conversation ${conversationId}`);
    this.server.to(`conversation:${conversationId}`).emit('conversation:turn:added', {
      conversationId,
      turn,
    });
  }

  emitConversationRunStarted(conversationId: string, runId: string, plan: any) {
    this.logger.log(`Emitting run started for conversation ${conversationId}`);
    this.server.to(`conversation:${conversationId}`).emit('conversation:run:started', {
      conversationId,
      runId,
      plan,
    });
  }

  emitConversationRunCompleted(conversationId: string, runId: string, results: any) {
    this.logger.log(`Emitting run completed for conversation ${conversationId}`);
    this.server.to(`conversation:${conversationId}`).emit('conversation:run:completed', {
      conversationId,
      runId,
      results,
    });
  }

  emitConversationAgentResponse(conversationId: string, agentType: string, response: any) {
    this.logger.log(`Emitting agent response for conversation ${conversationId}`);
    this.server.to(`conversation:${conversationId}`).emit('conversation:agent:response', {
      conversationId,
      agentType,
      response,
    });
  }

  // Get connected clients count for a run
  getSubscribedClientsCount(runId: string): number {
    return this.subscribedRuns.get(runId)?.size || 0;
  }

  // Get all subscribed runs
  getSubscribedRuns(): string[] {
    return Array.from(this.subscribedRuns.keys());
  }
}
