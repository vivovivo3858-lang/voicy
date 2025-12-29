// Type definitions for frontend

export interface Participant {
  id: string;
  nickname: string;
  isSelf: boolean;
}

export interface RoomState {
  roomId: string;
  nickname: string;
  participants: Participant[];
  isMuted: boolean;
  isConnected: boolean;
}

export interface PeerConnection {
  peerId: string;
  connection: RTCPeerConnection;
  stream: MediaStream | null;
}
