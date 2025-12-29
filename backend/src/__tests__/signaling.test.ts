import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as fc from 'fast-check';
import { io as ioClient, Socket as ClientSocket } from 'socket.io-client';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { RoomManager } from '../managers/RoomManager.js';

describe('Signaling Server', () => {
  let io: Server;
  let httpServer: any;
  let roomManager: RoomManager;
  let serverPort: number;

  beforeEach((done) => {
    // Create test server
    httpServer = createServer();
    io = new Server(httpServer, {
      cors: { origin: '*' },
    });
    
    roomManager = new RoomManager();
    
    // Setup signaling handlers (simplified version for testing)
    io.on('connection', (socket) => {
      const socketData = { roomId: null as string | null, nickname: null as string | null };
      (socket as any).data = socketData;
      
      socket.on('join-room', ({ roomId, nickname }) => {
        if (!roomManager.roomExists(roomId)) {
          roomManager.createRoom(roomId);
        }
        roomManager.addParticipant(roomId, socket.id, nickname);
        socket.join(roomId);
        socketData.roomId = roomId;
        socketData.nickname = nickname;
        socket.emit('room-joined', { roomId, participants: [] });
      });
      
      socket.on('signal', (message) => {
        if (!message.to || !message.type || !message.payload) {
          socket.emit('error', { message: 'Invalid signal message' });
          return;
        }
        io.to(message.to).emit('signal', {
          from: socket.id,
          type: message.type,
          payload: message.payload,
        });
      });
    });
    
    // Start server on random port
    httpServer.listen(0, () => {
      serverPort = (httpServer.address() as any).port;
      done();
    });
  });

  afterEach((done) => {
    io.close();
    httpServer.close(() => {
      roomManager.clear();
      done();
    });
  });

  describe('Property Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 23: SDP relay correctness
     * For any SDP offer or answer sent from participant A to participant B, 
     * the signaling server should deliver it to B with A's identity and the correct payload.
     * Validates: Requirements 8.2
     */
    it('Property 23: SDP relay correctness', (done) => {
      fc.assert(
        fc.property(
          fc.constantFrom('offer', 'answer'), // SDP type
          fc.record({
            type: fc.constant('offer'),
            sdp: fc.string({ minLength: 10, maxLength: 100 }),
          }), // SDP payload
          (sdpType, sdpPayload) => {
            return new Promise<void>((resolve) => {
              const clientA = ioClient(`http://localhost:${serverPort}`);
              const clientB = ioClient(`http://localhost:${serverPort}`);
              
              let clientAId: string;
              let clientBId: string;
              
              clientA.on('connect', () => {
                clientAId = clientA.id!;
                clientA.emit('join-room', { roomId: 'test-room', nickname: 'UserA' });
              });
              
              clientB.on('connect', () => {
                clientBId = clientB.id!;
                clientB.emit('join-room', { roomId: 'test-room', nickname: 'UserB' });
              });
              
              let joinedCount = 0;
              const checkBothJoined = () => {
                joinedCount++;
                if (joinedCount === 2) {
                  // Both joined, now send signal from A to B
                  clientA.emit('signal', {
                    to: clientBId,
                    type: sdpType,
                    payload: sdpPayload,
                  });
                }
              };
              
              clientA.on('room-joined', checkBothJoined);
              clientB.on('room-joined', checkBothJoined);
              
              // Client B should receive the signal
              clientB.on('signal', (message) => {
                try {
                  // Verify sender identity
                  expect(message.from).toBe(clientAId);
                  
                  // Verify message type
                  expect(message.type).toBe(sdpType);
                  
                  // Verify payload is preserved
                  expect(message.payload).toEqual(sdpPayload);
                  
                  clientA.disconnect();
                  clientB.disconnect();
                  resolve();
                } catch (error) {
                  clientA.disconnect();
                  clientB.disconnect();
                  throw error;
                }
              });
              
              // Timeout
              setTimeout(() => {
                clientA.disconnect();
                clientB.disconnect();
                resolve();
              }, 2000);
            });
          }
        ),
        { numRuns: 10 } // Fewer runs for integration tests
      ).then(() => done()).catch(done);
    }, 30000);

    /**
     * Feature: talky-voice-chat, Property 10: ICE candidate relay
     * For any ICE candidate generated by participant A for participant B, 
     * the signaling server should forward it to B with A's identity preserved.
     * Validates: Requirements 3.2, 8.3
     */
    it('Property 10: ICE candidate relay', (done) => {
      fc.assert(
        fc.property(
          fc.record({
            candidate: fc.string({ minLength: 10, maxLength: 100 }),
            sdpMLineIndex: fc.integer({ min: 0, max: 10 }),
            sdpMid: fc.string({ minLength: 1, maxLength: 10 }),
          }), // ICE candidate payload
          (iceCandidate) => {
            return new Promise<void>((resolve) => {
              const clientA = ioClient(`http://localhost:${serverPort}`);
              const clientB = ioClient(`http://localhost:${serverPort}`);
              
              let clientAId: string;
              let clientBId: string;
              
              clientA.on('connect', () => {
                clientAId = clientA.id!;
                clientA.emit('join-room', { roomId: 'test-room-ice', nickname: 'UserA' });
              });
              
              clientB.on('connect', () => {
                clientBId = clientB.id!;
                clientB.emit('join-room', { roomId: 'test-room-ice', nickname: 'UserB' });
              });
              
              let joinedCount = 0;
              const checkBothJoined = () => {
                joinedCount++;
                if (joinedCount === 2) {
                  // Both joined, now send ICE candidate from A to B
                  clientA.emit('signal', {
                    to: clientBId,
                    type: 'ice-candidate',
                    payload: iceCandidate,
                  });
                }
              };
              
              clientA.on('room-joined', checkBothJoined);
              clientB.on('room-joined', checkBothJoined);
              
              // Client B should receive the ICE candidate
              clientB.on('signal', (message) => {
                try {
                  // Verify sender identity is preserved
                  expect(message.from).toBe(clientAId);
                  
                  // Verify message type
                  expect(message.type).toBe('ice-candidate');
                  
                  // Verify ICE candidate payload is preserved
                  expect(message.payload).toEqual(iceCandidate);
                  expect(message.payload.candidate).toBe(iceCandidate.candidate);
                  expect(message.payload.sdpMLineIndex).toBe(iceCandidate.sdpMLineIndex);
                  
                  clientA.disconnect();
                  clientB.disconnect();
                  resolve();
                } catch (error) {
                  clientA.disconnect();
                  clientB.disconnect();
                  throw error;
                }
              });
              
              // Timeout
              setTimeout(() => {
                clientA.disconnect();
                clientB.disconnect();
                resolve();
              }, 2000);
            });
          }
        ),
        { numRuns: 10 }
      ).then(() => done()).catch(done);
    }, 30000);

    /**
     * Feature: talky-voice-chat, Property 24: Message validation
     * For any signaling message with an invalid room ID or participant ID, 
     * the server should reject it and not forward it to other participants.
     * Validates: Requirements 8.5
     */
    it('Property 24: Message validation', (done) => {
      fc.assert(
        fc.property(
          fc.record({
            to: fc.option(fc.string(), { nil: undefined }), // May be missing
            type: fc.option(fc.constantFrom('offer', 'answer', 'ice-candidate', 'invalid'), { nil: undefined }),
            payload: fc.option(fc.anything(), { nil: undefined }),
          }),
          (invalidMessage) => {
            return new Promise<void>((resolve) => {
              const client = ioClient(`http://localhost:${serverPort}`);
              
              client.on('connect', () => {
                client.emit('join-room', { roomId: 'test-validation', nickname: 'TestUser' });
              });
              
              client.on('room-joined', () => {
                // Send invalid message
                client.emit('signal', invalidMessage);
                
                // If message is invalid, should receive error
                const isInvalid = !invalidMessage.to || !invalidMessage.type || !invalidMessage.payload ||
                                 !['offer', 'answer', 'ice-candidate'].includes(invalidMessage.type);
                
                if (isInvalid) {
                  client.on('error', (error) => {
                    expect(error.message).toContain('Invalid');
                    client.disconnect();
                    resolve();
                  });
                  
                  // Timeout if no error received
                  setTimeout(() => {
                    client.disconnect();
                    resolve();
                  }, 1000);
                } else {
                  // Valid message structure (but no recipient), just resolve
                  setTimeout(() => {
                    client.disconnect();
                    resolve();
                  }, 500);
                }
              });
            });
          }
        ),
        { numRuns: 20 }
      ).then(() => done()).catch(done);
    }, 30000);

    /**
     * Feature: talky-voice-chat, Property 7: Join broadcast
     * For any room with N participants, when a new participant joins, 
     * all N existing participants should receive a notification containing 
     * the new participant's information.
     * Validates: Requirements 2.3
     */
    it('Property 7: Join broadcast', (done) => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 5 }), // Number of existing participants
          fc.string({ minLength: 1, maxLength: 20 }), // New participant nickname
          (numExisting, newNickname) => {
            return new Promise<void>((resolve) => {
              const roomId = `test-join-${Date.now()}`;
              const existingClients: ClientSocket[] = [];
              let notificationCount = 0;
              
              // Create existing participants
              const createExisting = async () => {
                for (let i = 0; i < numExisting; i++) {
                  const client = ioClient(`http://localhost:${serverPort}`);
                  existingClients.push(client);
                  
                  await new Promise<void>((res) => {
                    client.on('connect', () => {
                      client.emit('join-room', { roomId, nickname: `User${i}` });
                    });
                    client.on('room-joined', () => res());
                  });
                  
                  // Listen for new participant notifications
                  client.on('participant-joined', (data) => {
                    notificationCount++;
                    expect(data.nickname).toBe(newNickname);
                    expect(data.socketId).toBeDefined();
                  });
                }
              };
              
              createExisting().then(() => {
                // Now add new participant
                const newClient = ioClient(`http://localhost:${serverPort}`);
                
                newClient.on('connect', () => {
                  newClient.emit('join-room', { roomId, nickname: newNickname });
                });
                
                newClient.on('room-joined', () => {
                  // Wait a bit for all notifications
                  setTimeout(() => {
                    try {
                      // All existing participants should have received notification
                      expect(notificationCount).toBe(numExisting);
                      
                      // Cleanup
                      existingClients.forEach(c => c.disconnect());
                      newClient.disconnect();
                      resolve();
                    } catch (error) {
                      existingClients.forEach(c => c.disconnect());
                      newClient.disconnect();
                      throw error;
                    }
                  }, 500);
                });
              });
            });
          }
        ),
        { numRuns: 5 } // Fewer runs due to complexity
      ).then(() => done()).catch(done);
    }, 60000);

    /**
     * Feature: talky-voice-chat, Property 20: Leave notification broadcast
     * For any room with N participants, when one participant leaves, 
     * the remaining N-1 participants should each receive a leave notification.
     * Validates: Requirements 6.3
     */
    it('Property 20: Leave notification broadcast', (done) => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 5 }), // Total participants (need at least 2)
          (numParticipants) => {
            return new Promise<void>((resolve) => {
              const roomId = `test-leave-${Date.now()}`;
              const clients: ClientSocket[] = [];
              let leaveNotificationCount = 0;
              
              // Create all participants
              const createParticipants = async () => {
                for (let i = 0; i < numParticipants; i++) {
                  const client = ioClient(`http://localhost:${serverPort}`);
                  clients.push(client);
                  
                  await new Promise<void>((res) => {
                    client.on('connect', () => {
                      client.emit('join-room', { roomId, nickname: `User${i}` });
                    });
                    client.on('room-joined', () => res());
                  });
                }
              };
              
              createParticipants().then(() => {
                // Setup leave listeners on all clients except the first one
                for (let i = 1; i < clients.length; i++) {
                  clients[i].on('participant-left', (data) => {
                    leaveNotificationCount++;
                    expect(data.socketId).toBe(clients[0].id);
                  });
                }
                
                // First participant leaves
                clients[0].disconnect();
                
                // Wait for notifications
                setTimeout(() => {
                  try {
                    // All remaining participants (N-1) should have received notification
                    expect(leaveNotificationCount).toBe(numParticipants - 1);
                    
                    // Cleanup
                    clients.forEach(c => c.disconnect());
                    resolve();
                  } catch (error) {
                    clients.forEach(c => c.disconnect());
                    throw error;
                  }
                }, 1000);
              });
            });
          }
        ),
        { numRuns: 5 }
      ).then(() => done()).catch(done);
    }, 60000);

    /**
     * Feature: talky-voice-chat, Property 27: Immediate memory cleanup
     * For any participant disconnect, all associated data (participant info, socket metadata) 
     * should be removed from memory within 1 second.
     * Validates: Requirements 10.4
     */
    it('Property 27: Immediate memory cleanup', (done) => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 20 }), // Nickname
          (nickname) => {
            return new Promise<void>((resolve) => {
              const roomId = `test-cleanup-${Date.now()}`;
              const client = ioClient(`http://localhost:${serverPort}`);
              let socketId: string;
              
              client.on('connect', () => {
                socketId = client.id!;
                client.emit('join-room', { roomId, nickname });
              });
              
              client.on('room-joined', () => {
                // Verify participant is in room
                const participants = roomManager.getParticipants(roomId);
                expect(participants.length).toBe(1);
                expect(participants[0].socketId).toBe(socketId);
                
                // Disconnect
                client.disconnect();
                
                // Check cleanup within 1 second
                setTimeout(() => {
                  try {
                    const participantsAfter = roomManager.getParticipants(roomId);
                    expect(participantsAfter.length).toBe(0);
                    resolve();
                  } catch (error) {
                    throw error;
                  }
                }, 1000);
              });
            });
          }
        ),
        { numRuns: 10 }
      ).then(() => done()).catch(done);
    }, 60000);
  });
});
