import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import { RoomManager } from './managers/RoomManager.js';
import { SocketData } from './types/index.js';

const app = express();
const httpServer = createServer(app);

// Configuration
const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Middleware
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize Socket.IO with CORS
const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Initialize room manager
const roomManager = new RoomManager();

// Socket.IO connection handler
io.on('connection', (socket: Socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Initialize socket metadata
  const socketData: SocketData = {
    roomId: null,
    nickname: null,
  };
  
  // Store metadata on socket
  (socket as any).data = socketData;

  // Handle join-room event
  socket.on('join-room', ({ roomId, nickname }: { roomId: string; nickname: string }) => {
    handleJoinRoom(socket, roomId, nickname);
  });

  // Handle WebRTC signaling messages
  socket.on('signal', (message: any) => {
    handleSignal(socket, message);
  });

  // Handle leave-room event
  socket.on('leave-room', () => {
    const data = (socket as any).data as SocketData;
    if (data.roomId) {
      handleLeaveRoom(socket, data.roomId);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    
    const data = (socket as any).data as SocketData;
    if (data.roomId) {
      handleLeaveRoom(socket, data.roomId);
    }
  });
});

/**
 * Handle participant joining a room
 */
function handleJoinRoom(socket: Socket, roomId: string, nickname: string): void {
  const data = (socket as any).data as SocketData;
  
  // Validate room ID
  if (!roomId || roomId.trim().length === 0) {
    socket.emit('error', { message: 'Invalid room ID' });
    return;
  }
  
  // Validate nickname
  if (!nickname || nickname.trim().length === 0 || nickname.trim().length > 20) {
    socket.emit('error', { message: 'Invalid nickname' });
    return;
  }
  
  // Create room if it doesn't exist
  if (!roomManager.roomExists(roomId)) {
    roomManager.createRoom(roomId);
  }
  
  // Get existing participants before adding new one
  const existingParticipants = roomManager.getParticipants(roomId);
  
  // Add participant to room
  try {
    roomManager.addParticipant(roomId, socket.id, nickname.trim());
  } catch (error) {
    socket.emit('error', { message: 'Failed to join room' });
    return;
  }
  
  // Join socket.io room
  socket.join(roomId);
  
  // Update socket metadata
  data.roomId = roomId;
  data.nickname = nickname.trim();
  
  // Send existing participants to new user
  socket.emit('room-joined', {
    roomId,
    participants: existingParticipants.map(p => ({
      socketId: p.socketId,
      nickname: p.nickname,
    })),
  });
  
  // Notify existing participants about new user
  socket.to(roomId).emit('participant-joined', {
    socketId: socket.id,
    nickname: nickname.trim(),
  });
  
  console.log(`Participant ${socket.id} (${nickname}) joined room ${roomId}`);
}

/**
 * Handle WebRTC signaling messages
 */
function handleSignal(socket: Socket, message: any): void {
  const data = (socket as any).data as SocketData;
  
  // Validate that user is in a room
  if (!data.roomId) {
    socket.emit('error', { message: 'Not in a room' });
    return;
  }
  
  // Validate message structure
  if (!message.to || !message.type || !message.payload) {
    socket.emit('error', { message: 'Invalid signal message' });
    return;
  }
  
  // Validate message type
  const validTypes = ['offer', 'answer', 'ice-candidate'];
  if (!validTypes.includes(message.type)) {
    socket.emit('error', { message: 'Invalid signal type' });
    return;
  }
  
  // Forward message to target peer
  io.to(message.to).emit('signal', {
    from: socket.id,
    type: message.type,
    payload: message.payload,
  });
  
  console.log(`Signal ${message.type} from ${socket.id} to ${message.to}`);
}

/**
 * Handle participant leaving a room
 */
function handleLeaveRoom(socket: Socket, roomId: string): void {
  const data = (socket as any).data as SocketData;
  
  // Remove participant from room
  roomManager.removeParticipant(roomId, socket.id);
  
  // Notify other participants
  socket.to(roomId).emit('participant-left', {
    socketId: socket.id,
    nickname: data.nickname,
  });
  
  // Leave socket.io room
  socket.leave(roomId);
  
  // Clear socket metadata
  data.roomId = null;
  data.nickname = null;
  
  console.log(`Participant ${socket.id} left room ${roomId}`);
}

// Start server
httpServer.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
  console.log(`CORS origin: ${CORS_ORIGIN}`);
});

// Export for testing
export { io, roomManager, app };
