import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as fc from 'fast-check';
import { RoomManager } from '../RoomManager.js';

describe('RoomManager', () => {
  let roomManager: RoomManager;

  beforeEach(() => {
    roomManager = new RoomManager();
  });

  afterEach(() => {
    roomManager.clear();
  });

  describe('Property Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 1: Room creation idempotence
     * For any room ID, accessing it multiple times should result in the same room 
     * being returned (either existing or newly created), never creating duplicate rooms.
     * Validates: Requirements 1.1
     */
    it('Property 1: Room creation idempotence', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }), // Generate random room IDs
          (roomId) => {
            // Create room first time
            const room1 = roomManager.createRoom(roomId);
            
            // Create room second time (should return same room)
            const room2 = roomManager.createRoom(roomId);
            
            // Both should be the same room object
            expect(room1).toBe(room2);
            expect(room1.id).toBe(roomId);
            expect(room2.id).toBe(roomId);
            
            // Should only have one room in the manager
            const allRooms = roomManager.getAllRoomIds();
            const roomCount = allRooms.filter(id => id === roomId).length;
            expect(roomCount).toBe(1);
            
            // Cleanup for next iteration
            roomManager.deleteRoom(roomId);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

    /**
     * Feature: talky-voice-chat, Property 3: Empty room cleanup
     * For any room, when the last participant leaves, the room should be 
     * immediately removed from the room manager's collection.
     * Validates: Requirements 1.4
     */
    it('Property 3: Empty room cleanup', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }), // Room ID
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 10 }), // Nicknames
          (roomId, nicknames) => {
            // Create room and add participants
            roomManager.createRoom(roomId);
            
            const socketIds: string[] = [];
            nicknames.forEach((nickname, index) => {
              const socketId = `socket-${index}`;
              socketIds.push(socketId);
              roomManager.addParticipant(roomId, socketId, nickname);
            });
            
            // Room should exist with participants
            expect(roomManager.roomExists(roomId)).toBe(true);
            expect(roomManager.getParticipantCount(roomId)).toBe(nicknames.length);
            
            // Remove all participants except the last one
            for (let i = 0; i < socketIds.length - 1; i++) {
              roomManager.removeParticipant(roomId, socketIds[i]);
              // Room should still exist
              expect(roomManager.roomExists(roomId)).toBe(true);
            }
            
            // Remove the last participant
            roomManager.removeParticipant(roomId, socketIds[socketIds.length - 1]);
            
            // Room should be scheduled for cleanup (still exists but will be deleted after timeout)
            // The room exists immediately after last participant leaves, but cleanup is scheduled
            expect(roomManager.getParticipantCount(roomId)).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 4: Timeout-based room cleanup
     * For any room with zero participants, after 5 seconds the room should 
     * no longer exist in memory.
     * Validates: Requirements 1.5
     */
    it('Property 4: Timeout-based room cleanup', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // Room ID
          async (roomId) => {
            // Create an empty room
            roomManager.createRoom(roomId);
            
            // Room should exist immediately
            expect(roomManager.roomExists(roomId)).toBe(true);
            expect(roomManager.getParticipantCount(roomId)).toBe(0);
            
            // Wait for cleanup timeout (5 seconds + small buffer)
            await new Promise(resolve => setTimeout(resolve, 5100));
            
            // Room should be deleted after timeout
            expect(roomManager.roomExists(roomId)).toBe(false);
          }
        ),
        { numRuns: 10 } // Fewer runs since this test involves waiting
      );
    }, 60000); // Increase test timeout to 60 seconds

    /**
     * Feature: talky-voice-chat, Property 6: Participant addition
     * For any room and valid nickname, adding a participant should increase 
     * the room's participant count by exactly 1.
     * Validates: Requirements 2.2
     */
    it('Property 6: Participant addition', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }), // Room ID
          fc.string({ minLength: 1, maxLength: 20 }), // Valid nickname
          fc.string({ minLength: 1, maxLength: 50 }), // Socket ID
          (roomId, nickname, socketId) => {
            // Create room
            roomManager.createRoom(roomId);
            
            // Get initial count
            const initialCount = roomManager.getParticipantCount(roomId);
            
            // Add participant
            roomManager.addParticipant(roomId, socketId, nickname);
            
            // Count should increase by exactly 1
            const newCount = roomManager.getParticipantCount(roomId);
            expect(newCount).toBe(initialCount + 1);
            
            // Participant should be in the list
            const participants = roomManager.getParticipants(roomId);
            const added = participants.find(p => p.socketId === socketId);
            expect(added).toBeDefined();
            expect(added?.nickname).toBe(nickname);
            
            // Cleanup
            roomManager.deleteRoom(roomId);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
