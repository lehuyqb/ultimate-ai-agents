import { io, Socket } from 'socket.io-client';

export interface WebSocketEvents {
  'run:status': (data: { runId: string; status: string; message: string }) => void;
  'run:task:update': (data: { runId: string; taskId: string; status: string; result?: any }) => void;
  'run:completed': (data: { runId: string; finalOutput?: string; metadata?: any }) => void;
  'run:failed': (data: { runId: string; error: string }) => void;
  'conversation:turn:added': (data: { conversationId: string; turn: any }) => void;
  'conversation:run:started': (data: { conversationId: string; runId: string; plan: any }) => void;
  'conversation:run:completed': (data: { conversationId: string; runId: string; results: any }) => void;
  'conversation:agent:response': (data: { conversationId: string; agentType: string; response: any }) => void;
}

class WebSocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(url: string = 'http://localhost:3000'): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(url, {
          transports: ['websocket', 'polling'],
          timeout: 20000,
        });

        this.socket.on('connect', () => {
          console.log('WebSocket connected');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          resolve();
        });

        this.socket.on('disconnect', (reason) => {
          console.log('WebSocket disconnected:', reason);
          this.isConnected = false;
          
          if (reason === 'io server disconnect') {
            // Server disconnected, try to reconnect
            this.attemptReconnect();
          }
        });

        this.socket.on('connect_error', (error) => {
          console.error('WebSocket connection error:', error);
          this.isConnected = false;
          this.attemptReconnect();
          reject(error);
        });

        this.socket.on('reconnect', (attemptNumber) => {
          console.log('WebSocket reconnected after', attemptNumber, 'attempts');
          this.isConnected = true;
          this.reconnectAttempts = 0;
        });

        this.socket.on('reconnect_error', (error) => {
          console.error('WebSocket reconnection error:', error);
        });

        this.socket.on('reconnect_failed', () => {
          console.error('WebSocket reconnection failed');
          this.isConnected = false;
        });

      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        reject(error);
      }
    });
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        if (this.socket && !this.isConnected) {
          this.socket.connect();
        }
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Subscribe to run events
  subscribeToRun(runId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('subscribe:run', runId);
      console.log(`Subscribed to run: ${runId}`);
    }
  }

  unsubscribeFromRun(runId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('unsubscribe:run', runId);
      console.log(`Unsubscribed from run: ${runId}`);
    }
  }

  // Subscribe to conversation events
  subscribeToConversation(conversationId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('subscribe:conversation', conversationId);
      console.log(`Subscribed to conversation: ${conversationId}`);
    }
  }

  unsubscribeFromConversation(conversationId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('unsubscribe:conversation', conversationId);
      console.log(`Unsubscribed from conversation: ${conversationId}`);
    }
  }

  // Event listeners
  on<K extends keyof WebSocketEvents>(event: K, callback: WebSocketEvents[K]): void {
    if (this.socket) {
      this.socket.on(event as string, callback as any);
    }
  }

  off<K extends keyof WebSocketEvents>(event: K, callback?: WebSocketEvents[K]): void {
    if (this.socket) {
      if (callback) {
        this.socket.off(event as string, callback as any);
      } else {
        this.socket.off(event as string);
      }
    }
  }

  // Utility methods
  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  // Emit custom events (if needed)
  emit(event: string, data?: any): void {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    }
  }
}

// Export singleton instance
export const webSocketService = new WebSocketService();
export default webSocketService;
