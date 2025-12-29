import { Room, ParticipantInfo } from '../types/index.js';

export class RoomManager {
  private rooms: Map<string, Room>;
  private cleanupTimers: Map<string, NodeJS.Timeout>;

  constructor() {
    this.rooms = new Map();
    this.cleanupTimers = new Map();
  }

  /**
   * Create a new room or return existing one (idempotent)
   */
  createRoom(roomId: string): Room {
    const existing = this.rooms.get(roomId);
    if (existing) {
      return existing;
    }

    const room: Room = {
      id: roomId,
      participants: new Map(),
      createdAt: Date.now(),
    };

    this.rooms.set(roomId, room);
    this.scheduleCleanup(roomId);
    
    return room;
  }

  /**
   * Get a room by ID
   */
  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Delete a room
   */
  deleteRoom(roomId: string): void {
    this.cancelCleanup(roomId);
    this.rooms.delete(roomId);
  }

  /**
   * Add a participant to a room
   */
  addParticipant(roomId: string, socketId: string, nickname: string): void {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error(`Room ${roomId} does not exist`);
    }

    const participant: ParticipantInfo = {
      socketId,
      nickname,
      joinedAt: Date.now(),
    };

    room.participants.set(socketId, participant);
    
    // Cancel cleanup timer since room now has participants
    this.cancelCleanup(roomId);
  }

  /**
   * Remove a participant from a room
   */
  removeParticipant(roomId: string, socketId: string): void {
    const room = this.getRoom(roomId);
    if (!room) {
      return;
    }

    room.participants.delete(socketId);

    // If room is now empty, schedule cleanup or delete immediately
    if (room.participants.size === 0) {
      this.scheduleCleanup(roomId);
    }
  }

  /**
   * Get all participants in a room
   */
  getParticipants(roomId: string): ParticipantInfo[] {
    const room = this.getRoom(roomId);
    if (!room) {
      return [];
    }

    return Array.from(room.participants.values());
  }

  /**
   * Get participant count for a room
   */
  getParticipantCount(roomId: string): number {
    const room = this.getRoom(roomId);
    return room ? room.participants.size : 0;
  }

  /**
   * Check if a room exists
   */
  roomExists(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  /**
   * Get all room IDs
   */
  getAllRoomIds(): string[] {
    return Array.from(this.rooms.keys());
  }

  /**
   * Schedule cleanup for empty room after 5 seconds
   */
  private scheduleCleanup(roomId: string): void {
    // Cancel any existing timer
    this.cancelCleanup(roomId);

    // Schedule new cleanup
    const timer = setTimeout(() => {
      const room = this.getRoom(roomId);
      if (room && room.participants.size === 0) {
        this.deleteRoom(roomId);
      }
    }, 5000); // 5 seconds

    this.cleanupTimers.set(roomId, timer);
  }

  /**
   * Cancel scheduled cleanup for a room
   */
  private cancelCleanup(roomId: string): void {
    const timer = this.cleanupTimers.get(roomId);
    if (timer) {
      clearTimeout(timer);
      this.cleanupTimers.delete(roomId);
    }
  }

  /**
   * Clear all rooms and timers (for testing)
   */
  clear(): void {
    // Cancel all timers
    for (const timer of this.cleanupTimers.values()) {
      clearTimeout(timer);
    }
    this.cleanupTimers.clear();
    this.rooms.clear();
  }
}
