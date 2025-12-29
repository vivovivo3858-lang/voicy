# Design Document: Talky Voice Chat

## Overview

Talky - это минималистичный веб-сервис для голосового общения, построенный на архитектуре клиент-сервер с использованием WebRTC для peer-to-peer аудио передачи и WebSocket для сигнализации. Система не требует регистрации, не использует базы данных и хранит все данные в памяти сервера.

### Key Design Principles

- **Simplicity First**: Минимум шагов от открытия ссылки до начала общения
- **No Persistence**: Все данные временные, хранятся только в памяти
- **P2P Audio**: Аудио передаётся напрямую между участниками через WebRTC
- **Centralized Signaling**: Сервер координирует установку соединений, но не передаёт аудио
- **Ephemeral Rooms**: Комнаты существуют только пока в них есть участники

## Architecture

### High-Level Architecture

```
┌─────────────┐         WebSocket          ┌──────────────────┐
│   Client A  │◄──────Signaling───────────►│                  │
│  (Browser)  │                             │  Signaling       │
└──────┬──────┘                             │  Server          │
       │                                    │  (Node.js +      │
       │ WebRTC P2P Audio                   │   Socket.io)     │
       │                                    │                  │
       ▼                                    └──────────────────┘
┌─────────────┐                                      ▲
│   Client B  │                                      │
│  (Browser)  │──────────WebSocket Signaling─────────┘
└─────────────┘
```

### Component Architecture

**Frontend (Browser)**
- **UI Layer**: React компоненты для отображения интерфейса
- **WebRTC Manager**: Управление peer connections и media streams
- **Signaling Client**: WebSocket клиент для связи с сервером
- **State Manager**: Локальное состояние комнаты и участников

**Backend (Node.js)**
- **WebSocket Server**: Socket.io сервер для сигнализации
- **Room Manager**: In-memory управление комнатами
- **Connection Handler**: Обработка подключений и отключений
- **Message Router**: Маршрутизация сигнальных сообщений между peers

### Technology Stack

**Frontend:**
- React 18+ (UI framework)
- Socket.io-client (WebSocket communication)
- Native WebRTC API (peer connections)
- CSS Modules (styling)

**Backend:**
- Node.js 18+ (runtime)
- Express (HTTP server)
- Socket.io (WebSocket server)
- No database (in-memory only)

**Infrastructure:**
- STUN servers: Google's public STUN servers
- TURN servers: Optional, for NAT traversal fallback

## Components and Interfaces

### Frontend Components

#### 1. NicknameEntry Component
```typescript
interface NicknameEntryProps {
  roomId: string;
  onJoin: (nickname: string) => void;
}

// Отображает форму ввода никнейма
// Валидирует длину (1-20 символов)
// Проверяет на whitespace-only строки
```

#### 2. VoiceRoom Component
```typescript
interface VoiceRoomProps {
  roomId: string;
  nickname: string;
  onLeave: () => void;
}

// Главный компонент комнаты
// Управляет WebRTC соединениями
// Отображает список участников
// Содержит кнопки управления
```

#### 3. ParticipantList Component
```typescript
interface Participant {
  id: string;
  nickname: string;
  isSelf: boolean;
}

interface ParticipantListProps {
  participants: Participant[];
}

// Отображает список участников
// Выделяет текущего пользователя
// Анимирует добавление/удаление
```

#### 4. AudioControls Component
```typescript
interface AudioControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
}

// Кнопки управления микрофоном и выходом
// Визуальная индикация состояния
```

### Backend Components

#### 1. Room Manager
```typescript
interface Room {
  id: string;
  participants: Map<string, ParticipantInfo>;
  createdAt: number;
}

interface ParticipantInfo {
  socketId: string;
  nickname: string;
  joinedAt: number;
}

class RoomManager {
  private rooms: Map<string, Room>;
  
  createRoom(roomId: string): Room;
  getRoom(roomId: string): Room | undefined;
  deleteRoom(roomId: string): void;
  addParticipant(roomId: string, socketId: string, nickname: string): void;
  removeParticipant(roomId: string, socketId: string): void;
  getParticipants(roomId: string): ParticipantInfo[];
}
```

#### 2. Signaling Handler
```typescript
interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate';
  from: string;
  to: string;
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
}

class SignalingHandler {
  handleJoin(socket: Socket, roomId: string, nickname: string): void;
  handleSignal(socket: Socket, message: SignalingMessage): void;
  handleDisconnect(socket: Socket): void;
}
```

### WebRTC Connection Flow

**Step-by-Step Connection Establishment:**

1. **User A joins room**
   - Connects to signaling server via WebSocket
   - Server adds A to room
   - Server sends empty participant list to A

2. **User B joins same room**
   - Connects to signaling server
   - Server adds B to room
   - Server notifies A about B's arrival
   - Server sends A's info to B

3. **WebRTC Negotiation (A → B)**
   - A creates RTCPeerConnection for B
   - A creates offer (SDP)
   - A sends offer to B via signaling server
   - B receives offer
   - B creates RTCPeerConnection for A
   - B sets remote description (A's offer)
   - B creates answer (SDP)
   - B sends answer to A via signaling server
   - A receives and sets remote description (B's answer)

4. **ICE Candidate Exchange**
   - Both A and B generate ICE candidates
   - Candidates are sent via signaling server
   - Each peer adds received candidates to connection
   - Connection established when compatible candidates found

5. **Audio Streaming**
   - A's microphone stream added to peer connection
   - B receives A's audio track
   - B's microphone stream added to peer connection
   - A receives B's audio track
   - Audio plays automatically

## Data Models

### Client-Side Models

```typescript
// Participant model
interface Participant {
  id: string;              // Socket ID
  nickname: string;        // Display name
  isSelf: boolean;         // Is current user
}

// Room state
interface RoomState {
  roomId: string;
  nickname: string;
  participants: Participant[];
  isMuted: boolean;
  isConnected: boolean;
}

// Peer connection tracking
interface PeerConnection {
  peerId: string;
  connection: RTCPeerConnection;
  stream: MediaStream | null;
}
```

### Server-Side Models

```typescript
// Room data structure
interface Room {
  id: string;
  participants: Map<string, ParticipantInfo>;
  createdAt: number;
}

// Participant info
interface ParticipantInfo {
  socketId: string;
  nickname: string;
  joinedAt: number;
}

// Socket metadata
interface SocketData {
  roomId: string | null;
  nickname: string | null;
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Room Management Properties

**Property 1: Room creation idempotence**
*For any* room ID, accessing it multiple times should result in the same room being returned (either existing or newly created), never creating duplicate rooms.
**Validates: Requirements 1.1**

**Property 2: URL-safe room identifiers**
*For any* generated room ID, it should contain only characters that are valid in URLs without encoding (alphanumeric, hyphens, underscores).
**Validates: Requirements 1.2**

**Property 3: Empty room cleanup**
*For any* room, when the last participant leaves, the room should be immediately removed from the room manager's collection.
**Validates: Requirements 1.4**

**Property 4: Timeout-based room cleanup**
*For any* room with zero participants, after 5 seconds the room should no longer exist in memory.
**Validates: Requirements 1.5**

### Participant Management Properties

**Property 5: Nickname validation**
*For any* string input, the validation function should accept it if and only if its trimmed length is between 1 and 20 characters.
**Validates: Requirements 2.1**

**Property 6: Participant addition**
*For any* room and valid nickname, adding a participant should increase the room's participant count by exactly 1.
**Validates: Requirements 2.2**

**Property 7: Join broadcast**
*For any* room with N participants, when a new participant joins, all N existing participants should receive a notification containing the new participant's information.
**Validates: Requirements 2.3**

**Property 8: Whitespace nickname rejection**
*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), the nickname validation should reject it.
**Validates: Requirements 2.5**

### WebRTC Connection Properties

**Property 9: Mesh network completeness**
*For any* room with N participants, each participant should have exactly N-1 active peer connections.
**Validates: Requirements 3.1, 9.4**

**Property 10: ICE candidate relay**
*For any* ICE candidate generated by participant A for participant B, the signaling server should forward it to B with A's identity preserved.
**Validates: Requirements 3.2, 8.3**

### Audio Control Properties

**Property 11: Mute disables audio track**
*For any* participant with active peer connections, muting should set the enabled property to false on all outgoing audio tracks.
**Validates: Requirements 4.1**

**Property 12: Unmute enables audio track**
*For any* participant with active peer connections, unmuting should set the enabled property to true on all outgoing audio tracks.
**Validates: Requirements 4.2**

**Property 13: Mute state UI consistency**
*For any* mute state change, the UI should reflect the new state (muted/unmuted) immediately after the change.
**Validates: Requirements 4.3**

### Participant List Properties

**Property 14: Complete participant display**
*For any* room state, the displayed participant list should contain exactly the same nicknames as the room's participant collection.
**Validates: Requirements 5.1**

**Property 15: Join updates list**
*For any* participant list with N entries, when a new participant joins, the list should grow to N+1 entries.
**Validates: Requirements 5.2**

**Property 16: Leave updates list**
*For any* participant list with N entries, when a participant leaves, the list should shrink to N-1 entries.
**Validates: Requirements 5.3**

**Property 17: Self-identification in list**
*For any* participant viewing the list, exactly one entry should be marked as "self" (the current user).
**Validates: Requirements 5.4**

### Disconnect and Cleanup Properties

**Property 18: Leave closes all connections**
*For any* participant with N peer connections, clicking leave should close all N connections.
**Validates: Requirements 6.1**

**Property 19: Leave disconnects signaling**
*For any* participant, leaving should result in the WebSocket connection to the signaling server being closed.
**Validates: Requirements 6.2**

**Property 20: Leave notification broadcast**
*For any* room with N participants, when one participant leaves, the remaining N-1 participants should each receive a leave notification.
**Validates: Requirements 6.3**

**Property 21: Media stream cleanup**
*For any* participant, after closing all peer connections, all media stream tracks should be stopped and released.
**Validates: Requirements 6.5**

### Error Handling Properties

**Property 22: Error message display**
*For any* error that occurs during room operations, an error message should be displayed to the user.
**Validates: Requirements 7.4**

### Signaling Properties

**Property 23: SDP relay correctness**
*For any* SDP offer or answer sent from participant A to participant B, the signaling server should deliver it to B with A's identity and the correct payload.
**Validates: Requirements 8.2**

**Property 24: Message validation**
*For any* signaling message with an invalid room ID or participant ID, the server should reject it and not forward it to other participants.
**Validates: Requirements 8.5**

**Property 25: Reconnection attempts**
*For any* WebSocket disconnection, the client should attempt to reconnect within a reasonable timeout period.
**Validates: Requirements 8.4**

### Persistence Properties

**Property 26: No data persistence across restarts**
*For any* server restart, all room and participant data from before the restart should be lost (not persisted).
**Validates: Requirements 10.2**

**Property 27: Immediate memory cleanup**
*For any* participant disconnect, all associated data (participant info, socket metadata) should be removed from memory within 1 second.
**Validates: Requirements 10.4**

## Error Handling

### Client-Side Error Handling

**Microphone Access Errors**
- **Error**: User denies microphone permissions
- **Handling**: Display clear error message, prevent room entry, provide instructions to enable permissions
- **Recovery**: User must manually grant permissions and refresh

**WebRTC Connection Errors**
- **Error**: Peer connection fails to establish
- **Handling**: Log error, attempt reconnection with exponential backoff (max 3 attempts)
- **Recovery**: If all attempts fail, notify user and suggest checking network/firewall

**Signaling Connection Errors**
- **Error**: WebSocket connection lost
- **Handling**: Automatic reconnection with exponential backoff
- **Recovery**: Reconnect and rejoin room with same nickname
- **Fallback**: After 5 failed attempts, redirect to nickname entry with error message

**Invalid Nickname Errors**
- **Error**: Nickname validation fails (too short, too long, whitespace-only)
- **Handling**: Display inline validation error, prevent form submission
- **Recovery**: User corrects nickname and resubmits

### Server-Side Error Handling

**Invalid Room Operations**
- **Error**: Attempt to join non-existent room or invalid room ID
- **Handling**: Create room if ID is valid, reject if ID is malformed
- **Recovery**: Send error message to client

**Duplicate Participant Errors**
- **Error**: Same socket tries to join room twice
- **Handling**: Remove old participant entry, add new one
- **Recovery**: Notify other participants of the update

**Message Routing Errors**
- **Error**: Signaling message targets non-existent participant
- **Handling**: Log error, send error response to sender
- **Recovery**: Sender should refresh participant list

**Memory Pressure**
- **Error**: Too many rooms or participants (DoS protection)
- **Handling**: Implement rate limiting per IP, max rooms per IP
- **Recovery**: Reject new room creation with "service busy" message

### Error Recovery Strategies

1. **Graceful Degradation**: If WebRTC fails, show clear error rather than silent failure
2. **Automatic Retry**: Reconnect WebSocket and peer connections automatically
3. **User Feedback**: Always inform user of errors with actionable messages
4. **Resource Cleanup**: Always clean up resources even when errors occur
5. **Logging**: Log all errors for debugging (client console, server logs)

## Testing Strategy

### Unit Testing

**Frontend Unit Tests (Jest + React Testing Library)**
- Component rendering and props handling
- Nickname validation logic
- Mute/unmute state management
- Participant list updates
- Error message display
- UI event handlers

**Backend Unit Tests (Jest)**
- Room creation and deletion
- Participant add/remove operations
- Message routing logic
- Room cleanup timers
- Input validation

**Test Coverage Goals**
- Core business logic: 90%+
- UI components: 80%+
- Error handling: 85%+

### Property-Based Testing

**Property Testing Library**: fast-check (JavaScript/TypeScript)

**Configuration**:
- Minimum 100 iterations per property test
- Use seed for reproducibility
- Generate edge cases automatically

**Property Test Requirements**:
- Each property test MUST be tagged with: `// Feature: talky-voice-chat, Property N: [property text]`
- Each correctness property MUST be implemented by exactly ONE property-based test
- Tests should use smart generators that constrain inputs to valid ranges

**Key Property Tests**:

1. **Room Management**
   - Property 1: Room creation idempotence
   - Property 2: URL-safe identifiers
   - Property 3: Empty room cleanup
   - Property 4: Timeout cleanup

2. **Participant Management**
   - Property 5: Nickname validation
   - Property 6: Participant addition
   - Property 7: Join broadcast
   - Property 8: Whitespace rejection

3. **WebRTC Connections**
   - Property 9: Mesh network completeness
   - Property 10: ICE candidate relay

4. **Audio Controls**
   - Property 11-13: Mute/unmute behavior

5. **Participant List**
   - Property 14-17: List consistency

6. **Cleanup**
   - Property 18-21: Disconnect cleanup

7. **Signaling**
   - Property 23-25: Message relay and validation

8. **Persistence**
   - Property 26-27: No persistence guarantees

### Integration Testing

**WebRTC Integration Tests**
- Full connection establishment flow
- Audio stream transmission (using mock media streams)
- Multi-peer scenarios (3+ participants)
- Connection failure and recovery

**End-to-End Tests (Playwright)**
- Complete user journey: enter nickname → join room → mute → leave
- Multi-user scenarios in separate browser contexts
- Error scenarios (denied permissions, network failures)
- Room cleanup verification

**Signaling Integration Tests**
- WebSocket connection lifecycle
- Message routing between multiple clients
- Reconnection scenarios
- Room state synchronization

### Manual Testing Checklist

- [ ] Audio quality in real network conditions
- [ ] NAT traversal with different network configurations
- [ ] Browser compatibility (Chrome, Firefox, Safari, Edge)
- [ ] Mobile browser support
- [ ] Multiple participants (5+, 10+)
- [ ] Network interruption recovery
- [ ] UI responsiveness and animations
- [ ] Accessibility (keyboard navigation, screen readers)

## Deployment Architecture

### Development Environment

```
Frontend: http://localhost:3000 (React dev server)
Backend: http://localhost:3001 (Node.js + Socket.io)
```

### Production Deployment

**Frontend Deployment (Vercel/Netlify)**
- Static React build
- Environment variable: `REACT_APP_SIGNALING_SERVER_URL`
- CDN distribution for global low latency

**Backend Deployment (Render/Railway/Fly.io)**
- Node.js server with Socket.io
- WebSocket support required
- Environment variables:
  - `PORT`: Server port
  - `CORS_ORIGIN`: Frontend URL for CORS
  - `STUN_SERVERS`: Comma-separated STUN server URLs
  - `TURN_SERVERS`: Optional TURN server configuration

**Infrastructure Requirements**
- WebSocket support (persistent connections)
- No database required
- Minimal memory footprint (< 512MB for small deployments)
- Horizontal scaling possible (with sticky sessions for WebSocket)

### Scaling Considerations

**Single Server Limits**
- ~100-200 concurrent rooms
- ~1000-2000 concurrent users
- Limited by memory and WebSocket connections

**Scaling Strategy**
- Horizontal scaling with load balancer
- Sticky sessions for WebSocket connections
- Room sharding by room ID hash
- Redis pub/sub for cross-server signaling (future enhancement)

**Performance Optimization**
- Gzip compression for HTTP responses
- WebSocket message batching
- Efficient room cleanup (background job)
- Connection pooling for TURN servers

## Security Considerations

### Client-Side Security

- **XSS Prevention**: Sanitize all user-generated content (nicknames)
- **HTTPS Only**: Enforce HTTPS in production for WebRTC
- **CSP Headers**: Content Security Policy to prevent injection attacks

### Server-Side Security

- **Rate Limiting**: Limit room creation per IP (e.g., 10 rooms/hour)
- **Input Validation**: Validate all incoming messages and room IDs
- **DoS Protection**: Max participants per room (e.g., 50)
- **CORS Configuration**: Restrict origins to known frontend domains

### WebRTC Security

- **DTLS-SRTP**: WebRTC uses encryption by default
- **ICE Consent**: Prevents connection hijacking
- **TURN Authentication**: Use time-limited TURN credentials

### Privacy

- **No Persistence**: No user data stored permanently
- **No Tracking**: No analytics or user tracking
- **Ephemeral**: All data deleted when room closes

## Future Enhancements

### Phase 2 Features
- Screen sharing
- Text chat alongside voice
- Room passwords/access control
- Persistent room links (optional)

### Phase 3 Features
- Recording capability
- Noise suppression
- Echo cancellation
- Bandwidth adaptation

### Technical Improvements
- Redis for multi-server deployments
- Metrics and monitoring
- Admin dashboard
- Better mobile support
