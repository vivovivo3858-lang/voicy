# Implementation Plan

- [x] 1. Set up project structure and dependencies



  - Create monorepo structure with frontend and backend folders
  - Initialize React app for frontend with TypeScript
  - Initialize Node.js project for backend with TypeScript
  - Install core dependencies: Socket.io, Express, React, fast-check for property testing
  - Configure TypeScript for both projects
  - Set up Jest testing framework with fast-check integration


  - _Requirements: All_

- [ ] 2. Implement backend room management
  - Create RoomManager class with in-memory Map storage
  - Implement createRoom, getRoom, deleteRoom methods
  - Implement addParticipant and removeParticipant methods


  - Add room cleanup logic for empty rooms
  - _Requirements: 1.1, 1.4, 1.5, 10.1, 10.3_



- [x] 2.1 Write property test for room creation idempotence


  - **Property 1: Room creation idempotence**


  - **Validates: Requirements 1.1**

- [ ] 2.2 Write property test for empty room cleanup
  - **Property 3: Empty room cleanup**
  - **Validates: Requirements 1.4**





- [ ] 2.3 Write property test for timeout-based cleanup
  - **Property 4: Timeout-based room cleanup**
  - **Validates: Requirements 1.5**

- [ ] 3. Implement room ID generation and validation
  - Create utility function to generate URL-safe room IDs


  - Use crypto.randomBytes or nanoid for unique ID generation
  - Implement validation function for room ID format

  - _Requirements: 1.2_

- [x] 3.1 Write property test for URL-safe identifiers


  - **Property 2: URL-safe room identifiers**


  - **Validates: Requirements 1.2**

- [ ] 4. Implement participant management
  - Create ParticipantInfo interface and data structures
  - Implement nickname validation (1-20 chars, no whitespace-only)


  - Add participant to room logic with validation
  - Implement participant removal logic
  - _Requirements: 2.1, 2.2, 2.5_

- [ ] 4.1 Write property test for nickname validation
  - **Property 5: Nickname validation**


  - **Validates: Requirements 2.1**



- [ ] 4.2 Write property test for whitespace rejection
  - **Property 8: Whitespace nickname rejection**


  - **Validates: Requirements 2.5**



- [ ] 4.3 Write property test for participant addition
  - **Property 6: Participant addition**
  - **Validates: Requirements 2.2**



- [x] 5. Set up WebSocket signaling server


  - Create Express server with Socket.io integration
  - Implement connection handler for new clients
  - Set up CORS configuration for frontend origin
  - Add socket metadata tracking (roomId, nickname)
  - _Requirements: 8.1, 8.5_



- [x] 6. Implement signaling message handlers

  - Create handler for 'join-room' event with nickname and roomId
  - Implement 'signal' event handler for WebRTC messages (offer, answer, ICE)





  - Add 'disconnect' event handler for cleanup
  - Implement message validation and error responses
  - _Requirements: 8.2, 8.3, 8.5_

- [x] 6.1 Write property test for SDP relay correctness


  - **Property 23: SDP relay correctness**
  - **Validates: Requirements 8.2**

- [ ] 6.2 Write property test for ICE candidate relay
  - **Property 10: ICE candidate relay**
  - **Validates: Requirements 8.3**



- [ ] 6.3 Write property test for message validation
  - **Property 24: Message validation**
  - **Validates: Requirements 8.5**

- [x] 7. Implement join room broadcast logic


  - When participant joins, send participant list to new user


  - Broadcast new participant info to all existing participants
  - Send room state to joining participant
  - _Requirements: 2.3_

- [ ] 7.1 Write property test for join broadcast
  - **Property 7: Join broadcast**


  - **Validates: Requirements 2.3**

- [ ] 8. Implement leave room broadcast logic
  - When participant disconnects, remove from room
  - Broadcast leave notification to remaining participants
  - Trigger room cleanup if last participant left
  - _Requirements: 6.3, 1.4_




- [ ] 8.1 Write property test for leave notification broadcast
  - **Property 20: Leave notification broadcast**
  - **Validates: Requirements 6.3**

- [ ] 8.2 Write property test for immediate memory cleanup
  - **Property 27: Immediate memory cleanup**
  - **Validates: Requirements 10.4**


- [ ] 9. Checkpoint - Ensure backend tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Create frontend project structure
  - Set up React components folder structure
  - Create routing with React Router (nickname entry, voice room)

  - Set up CSS modules for styling
  - Create dark theme CSS variables
  - _Requirements: 7.1, 7.2_


- [ ] 11. Implement NicknameEntry component
  - Create form with nickname input field

  - Add input validation (1-20 chars, no whitespace-only)
  - Display validation errors inline

  - Auto-focus input field on mount
  - Handle form submission to join room
  - _Requirements: 1.3, 2.1, 2.5, 7.5_

- [ ] 12. Implement WebSocket signaling client
  - Create SignalingClient class with Socket.io-client
  - Implement connect, disconnect, and reconnect logic

  - Add event emitters for join, signal, and leave
  - Implement automatic reconnection with exponential backoff
  - _Requirements: 8.1, 8.4_


- [ ] 12.1 Write property test for reconnection attempts
  - **Property 25: Reconnection attempts**

  - **Validates: Requirements 8.4**

- [x] 13. Implement WebRTC manager

  - Create WebRTCManager class to handle peer connections
  - Implement createPeerConnection with STUN/TURN configuration

  - Add methods for creating offers and answers
  - Implement ICE candidate handling
  - Add peer connection state tracking
  - _Requirements: 3.1, 3.2, 9.2, 9.3_

- [x] 14. Implement WebRTC connection establishment flow

  - When new peer joins, create offer and send via signaling
  - Handle incoming offers, create answer, send back
  - Handle incoming answers, set remote description
  - Exchange ICE candidates between peers
  - Track all peer connections in a Map
  - _Requirements: 3.1, 3.2, 9.4_


- [ ] 14.1 Write property test for mesh network completeness
  - **Property 9: Mesh network completeness**
  - **Validates: Requirements 3.1, 9.4**

- [ ] 15. Implement audio stream handling
  - Request microphone access on room join
  - Add local audio stream to all peer connections

  - Handle incoming remote audio streams
  - Create audio elements to play remote streams
  - Handle microphone permission errors

  - _Requirements: 3.3, 3.4, 4.4, 4.5_

- [x] 16. Implement mute/unmute functionality

  - Create mute state management in component
  - Implement toggleMute function to enable/disable audio tracks

  - Update all peer connections when mute state changes
  - Update UI to reflect mute status
  - _Requirements: 4.1, 4.2, 4.3_

- [ ] 16.1 Write property test for mute disables audio
  - **Property 11: Mute disables audio track**
  - **Validates: Requirements 4.1**



- [x] 16.2 Write property test for unmute enables audio

  - **Property 12: Unmute enables audio track**
  - **Validates: Requirements 4.2**

- [ ] 16.3 Write property test for mute state UI consistency
  - **Property 13: Mute state UI consistency**
  - **Validates: Requirements 4.3**


- [ ] 17. Implement ParticipantList component
  - Display list of all participants with nicknames
  - Mark current user with visual indicator (e.g., "(You)")
  - Update list when participants join or leave
  - Add smooth animations for list changes
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 17.1 Write property test for complete participant display

  - **Property 14: Complete participant display**
  - **Validates: Requirements 5.1**


- [ ] 17.2 Write property test for join updates list
  - **Property 15: Join updates list**
  - **Validates: Requirements 5.2**

- [ ] 17.3 Write property test for leave updates list
  - **Property 16: Leave updates list**
  - **Validates: Requirements 5.3**

- [ ] 17.4 Write property test for self-identification
  - **Property 17: Self-identification in list**
  - **Validates: Requirements 5.4**

- [ ] 18. Implement AudioControls component
  - Create mute/unmute button with icon
  - Create leave room button
  - Display current mute status visually
  - Handle button click events
  - _Requirements: 4.1, 4.2, 6.1_

- [ ] 19. Implement VoiceRoom component
  - Integrate SignalingClient, WebRTCManager, ParticipantList, AudioControls
  - Handle room join flow on component mount
  - Manage room state (participants, connections, mute status)
  - Implement leave room functionality
  - Clean up resources on unmount
  - _Requirements: 1.3, 2.2, 6.1, 6.2, 6.4, 6.5_

- [ ] 20. Implement leave room cleanup
  - Close all WebRTC peer connections
  - Stop and release all media streams
  - Disconnect from signaling server
  - Redirect to nickname entry screen
  - _Requirements: 6.1, 6.2, 6.4, 6.5_

- [x] 20.1 Write property test for leave closes connections


  - **Property 18: Leave closes all connections**
  - **Validates: Requirements 6.1**

- [ ] 20.2 Write property test for leave disconnects signaling
  - **Property 19: Leave disconnects signaling**
  - **Validates: Requirements 6.2**

- [ ] 20.3 Write property test for media stream cleanup
  - **Property 21: Media stream cleanup**
  - **Validates: Requirements 6.5**

- [ ] 21. Implement error handling UI
  - Create ErrorMessage component for displaying errors
  - Handle microphone permission denied errors
  - Handle WebRTC connection errors
  - Handle signaling connection errors
  - Display user-friendly error messages
  - _Requirements: 7.4, 4.5_

- [ ] 21.1 Write property test for error message display
  - **Property 22: Error message display**
  - **Validates: Requirements 7.4**

- [ ] 22. Implement routing and navigation
  - Set up React Router with routes for nickname entry and voice room
  - Extract roomId from URL parameters
  - Navigate to voice room after nickname submission
  - Navigate back to nickname entry after leaving room
  - _Requirements: 1.1, 1.3, 6.4_

- [ ] 23. Add styling and dark theme
  - Create CSS modules for all components
  - Implement dark theme with CSS variables
  - Style nickname entry form
  - Style voice room interface
  - Style participant list
  - Style audio controls buttons
  - Add responsive design for mobile
  - _Requirements: 7.1, 7.2, 7.3_

- [ ] 24. Checkpoint - Ensure frontend tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 25. Create environment configuration
  - Set up .env files for frontend and backend
  - Configure signaling server URL for frontend
  - Configure CORS origin for backend
  - Configure STUN/TURN server URLs
  - Add port configuration
  - _Requirements: All_

- [ ] 26. Add rate limiting and DoS protection
  - Implement rate limiting for room creation per IP
  - Add max participants per room limit (e.g., 50)
  - Add max rooms per IP limit
  - _Requirements: Security considerations_

- [ ] 27. Create deployment configuration
  - Create Dockerfile for backend (optional)
  - Create deployment config for Render/Railway
  - Create build script for frontend
  - Configure environment variables for production
  - Set up HTTPS redirect
  - _Requirements: Deployment_

- [ ] 28. Write integration tests for WebRTC flow
  - Test complete connection establishment between two peers
  - Test multi-peer scenarios (3+ participants)
  - Test connection failure and recovery
  - _Requirements: 3.1, 3.2, 9.4_

- [ ] 29. Write end-to-end tests
  - Test complete user journey: enter nickname → join → mute → leave
  - Test multi-user scenarios in separate browser contexts
  - Test error scenarios (denied permissions, network failures)
  - _Requirements: All_

- [ ] 30. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 31. Create README with setup instructions
  - Document installation steps
  - Document how to run development servers
  - Document how to run tests
  - Document deployment process
  - Add architecture diagram
  - _Requirements: Documentation_
