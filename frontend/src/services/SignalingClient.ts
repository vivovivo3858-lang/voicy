import { io, Socket } from 'socket.io-client';

const SIGNALING_SERVER_URL = import.meta.env.VITE_SIGNALING_SERVER_URL || 'http://localhost:3001';

export interface SignalingMessage {
  from: string;
  type: 'offer' | 'answer' | 'ice-candidate';
  payload: any;
}

export interface ParticipantInfo {
  socketId: string;
  nickname: string;
}

export class SignalingClient {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second
  private reconnectTimer: NodeJS.Timeout | null = null;

  // Event handlers
  private onRoomJoinedHandler: ((data: { roomId: string; participants: ParticipantInfo[] }) => void) | null = null;
  private onParticipantJoinedHandler: ((data: ParticipantInfo) => void) | null = null;
  private onParticipantLeftHandler: ((data: ParticipantInfo) => void) | null = null;
  private onSignalHandler: ((message: SignalingMessage) => void) | null = null;
  private onErrorHandler: ((error: { message: string }) => void) | null = null;
  private onDisconnectHandler: (() => void) | null = null;
  private onReconnectHandler: (() => void) | null = null;

  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(SIGNALING_SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: false, // We'll handle reconnection manually
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('Connected to signaling server');
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000;
      
      if (this.onReconnectHandler && this.reconnectAttempts > 0) {
        this.onReconnectHandler();
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from signaling server');
      if (this.onDisconnectHandler) {
        this.onDisconnectHandler();
      }
      this.attemptReconnect();
    });

    this.socket.on('room-joined', (data) => {
      if (this.onRoomJoinedHandler) {
        this.onRoomJoinedHandler(data);
      }
    });

    this.socket.on('participant-joined', (data) => {
      if (this.onParticipantJoinedHandler) {
        this.onParticipantJoinedHandler(data);
      }
    });

    this.socket.on('participant-left', (data) => {
      if (this.onParticipantLeftHandler) {
        this.onParticipantLeftHandler(data);
      }
    });

    this.socket.on('signal', (message) => {
      if (this.onSignalHandler) {
        this.onSignalHandler(message);
      }
    });

    this.socket.on('error', (error) => {
      console.error('Signaling error:', error);
      if (this.onErrorHandler) {
        this.onErrorHandler(error);
      }
    });
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectTimer = setTimeout(() => {
      console.log(`Reconnection attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts}`);
      this.reconnectAttempts++;
      
      // Exponential backoff
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000); // Max 30 seconds
      
      this.connect();
    }, this.reconnectDelay);
  }

  joinRoom(roomId: string, nickname: string): void {
    if (!this.socket?.connected) {
      throw new Error('Not connected to signaling server');
    }

    this.socket.emit('join-room', { roomId, nickname });
  }

  leaveRoom(): void {
    if (!this.socket?.connected) {
      return;
    }

    this.socket.emit('leave-room');
  }

  sendSignal(to: string, type: 'offer' | 'answer' | 'ice-candidate', payload: any): void {
    if (!this.socket?.connected) {
      throw new Error('Not connected to signaling server');
    }

    this.socket.emit('signal', { to, type, payload });
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.reconnectAttempts = 0;
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  // Event handler setters
  onRoomJoined(handler: (data: { roomId: string; participants: ParticipantInfo[] }) => void): void {
    this.onRoomJoinedHandler = handler;
  }

  onParticipantJoined(handler: (data: ParticipantInfo) => void): void {
    this.onParticipantJoinedHandler = handler;
  }

  onParticipantLeft(handler: (data: ParticipantInfo) => void): void {
    this.onParticipantLeftHandler = handler;
  }

  onSignal(handler: (message: SignalingMessage) => void): void {
    this.onSignalHandler = handler;
  }

  onError(handler: (error: { message: string }) => void): void {
    this.onErrorHandler = handler;
  }

  onDisconnect(handler: () => void): void {
    this.onDisconnectHandler = handler;
  }

  onReconnect(handler: () => void): void {
    this.onReconnectHandler = handler;
  }
}
