// Type definitions for backend

export interface Room {
  id: string;
  participants: Map<string, ParticipantInfo>;
  createdAt: number;
}

export interface ParticipantInfo {
  socketId: string;
  nickname: string;
  joinedAt: number;
}

export interface SocketData {
  roomId: string | null;
  nickname: string | null;
}

export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate';
  from: string;
  to: string;
  payload: any;
}
