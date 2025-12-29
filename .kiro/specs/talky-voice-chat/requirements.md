# Requirements Document

## Introduction

Talky - это минималистичный веб-сервис голосового общения в реальном времени, который позволяет пользователям мгновенно создавать и присоединяться к голосовым комнатам без регистрации. Система работает по принципу "открыл ссылку → ввёл никнейм → начал общаться", обеспечивая максимально быстрый старт коммуникации через WebRTC.

## Glossary

- **Talky System**: Веб-приложение для голосового общения в реальном времени
- **Voice Room**: Временная голосовая комната для группового общения
- **Participant**: Пользователь, подключённый к голосовой комнате
- **Signaling Server**: Backend-сервер для координации WebRTC соединений
- **WebRTC Connection**: Peer-to-peer соединение для передачи аудио между участниками
- **Room Link**: Уникальная URL-ссылка для доступа к конкретной комнате
- **Nickname**: Временное имя пользователя для отображения в комнате

## Requirements

### Requirement 1

**User Story:** Как пользователь, я хочу создавать голосовую комнату по уникальной ссылке, чтобы быстро начать общение без регистрации

#### Acceptance Criteria

1. WHEN a user navigates to a room URL with a unique room identifier THEN the Talky System SHALL create a new Voice Room if it does not exist
2. WHEN a Voice Room is created THEN the Talky System SHALL generate a unique room identifier that is URL-safe
3. WHEN a user accesses a Room Link THEN the Talky System SHALL display a nickname entry interface before joining
4. WHEN the last Participant leaves a Voice Room THEN the Talky System SHALL delete the Voice Room immediately
5. WHEN a Voice Room has zero Participants for more than 5 seconds THEN the Talky System SHALL remove the Voice Room from memory

### Requirement 2

**User Story:** Как пользователь, я хочу присоединиться к комнате, введя только никнейм, чтобы мгновенно начать общение

#### Acceptance Criteria

1. WHEN a user enters a Nickname and submits the form THEN the Talky System SHALL validate that the Nickname is between 1 and 20 characters
2. WHEN a Nickname is validated successfully THEN the Talky System SHALL add the Participant to the Voice Room
3. WHEN a Participant joins a Voice Room THEN the Talky System SHALL broadcast the updated participant list to all existing Participants
4. WHEN a Participant joins THEN the Talky System SHALL NOT persist any user data to a database
5. IF a Nickname contains only whitespace characters THEN the Talky System SHALL reject the submission and display an error message

### Requirement 3

**User Story:** Как участник комнаты, я хочу слышать других участников в реальном времени, чтобы вести голосовое общение

#### Acceptance Criteria

1. WHEN a Participant joins a Voice Room THEN the Talky System SHALL establish WebRTC Connections with all existing Participants
2. WHEN a new Participant joins THEN the Signaling Server SHALL coordinate ICE candidate exchange between all peers
3. WHEN a WebRTC Connection is established THEN the Talky System SHALL transmit audio streams between connected Participants
4. WHEN audio data is received from a peer THEN the Talky System SHALL play the audio through the user's speakers
5. WHILE a Participant is connected THEN the Talky System SHALL maintain stable WebRTC Connections with all other Participants

### Requirement 4

**User Story:** Как участник комнаты, я хочу управлять своим микрофоном, чтобы контролировать передачу звука

#### Acceptance Criteria

1. WHEN a Participant clicks the mute button THEN the Talky System SHALL stop transmitting audio from the microphone to all peers
2. WHEN a Participant clicks the unmute button THEN the Talky System SHALL resume transmitting audio from the microphone to all peers
3. WHEN microphone state changes THEN the Talky System SHALL update the UI to reflect the current mute status
4. WHEN a Participant first joins THEN the Talky System SHALL request microphone permissions from the browser
5. IF microphone permissions are denied THEN the Talky System SHALL display an error message and prevent joining the Voice Room

### Requirement 5

**User Story:** Как участник комнаты, я хочу видеть список других участников, чтобы знать, кто находится в комнате

#### Acceptance Criteria

1. WHEN a Participant is in a Voice Room THEN the Talky System SHALL display a list of all Participant Nicknames
2. WHEN a new Participant joins THEN the Talky System SHALL add the new Nickname to the displayed list for all users
3. WHEN a Participant leaves THEN the Talky System SHALL remove the Nickname from the displayed list for all remaining users
4. WHEN displaying the participant list THEN the Talky System SHALL show the current user's Nickname with a visual indicator
5. WHEN the participant list updates THEN the Talky System SHALL animate the changes smoothly

### Requirement 6

**User Story:** Как участник комнаты, я хочу покинуть комнату одной кнопкой, чтобы быстро завершить сеанс общения

#### Acceptance Criteria

1. WHEN a Participant clicks the leave button THEN the Talky System SHALL close all WebRTC Connections with other Participants
2. WHEN a Participant leaves THEN the Talky System SHALL disconnect from the Signaling Server
3. WHEN a Participant leaves THEN the Talky System SHALL notify all remaining Participants about the departure
4. WHEN a Participant leaves THEN the Talky System SHALL redirect the user to the nickname entry screen
5. WHEN all WebRTC Connections are closed THEN the Talky System SHALL release all media stream resources

### Requirement 7

**User Story:** Как пользователь, я хочу использовать простой и понятный интерфейс, чтобы сосредоточиться на общении

#### Acceptance Criteria

1. WHEN the application loads THEN the Talky System SHALL display a dark-themed minimalist interface
2. WHEN displaying UI elements THEN the Talky System SHALL use clear visual hierarchy with primary actions prominent
3. WHEN a user interacts with buttons THEN the Talky System SHALL provide immediate visual feedback
4. WHEN errors occur THEN the Talky System SHALL display user-friendly error messages
5. WHEN the nickname entry screen is shown THEN the Talky System SHALL focus the input field automatically

### Requirement 8

**User Story:** Как разработчик, я хочу использовать WebSocket для сигнализации, чтобы координировать WebRTC соединения между участниками

#### Acceptance Criteria

1. WHEN a Participant connects to the Signaling Server THEN the Talky System SHALL establish a WebSocket connection
2. WHEN WebRTC negotiation begins THEN the Signaling Server SHALL relay SDP offers and answers between peers
3. WHEN ICE candidates are generated THEN the Signaling Server SHALL forward them to the appropriate peer
4. WHEN a WebSocket connection is lost THEN the Talky System SHALL attempt to reconnect automatically
5. WHEN signaling messages are exchanged THEN the Signaling Server SHALL validate the room identifier and participant identity

### Requirement 9

**User Story:** Как разработчик, я хочу использовать peer-to-peer архитектуру WebRTC, чтобы минимизировать нагрузку на сервер

#### Acceptance Criteria

1. WHEN audio streams are transmitted THEN the Talky System SHALL send data directly between Participants using WebRTC
2. WHEN establishing connections THEN the Talky System SHALL use STUN servers for NAT traversal
3. IF direct peer connection fails THEN the Talky System SHALL attempt connection through TURN relay servers
4. WHEN a Voice Room has N Participants THEN the Talky System SHALL establish N-1 WebRTC Connections for each Participant
5. WHEN WebRTC Connections are active THEN the Signaling Server SHALL NOT relay audio data

### Requirement 10

**User Story:** Как системный администратор, я хочу, чтобы приложение не использовало базу данных, чтобы упростить развёртывание и обслуживание

#### Acceptance Criteria

1. WHEN the Signaling Server starts THEN the Talky System SHALL store all Voice Room data in memory only
2. WHEN the Signaling Server restarts THEN the Talky System SHALL NOT persist any Voice Room or Participant information
3. WHEN managing Voice Rooms THEN the Talky System SHALL use in-memory data structures for all state management
4. WHEN a Participant disconnects THEN the Talky System SHALL remove all associated data from memory immediately
5. WHEN the application runs THEN the Talky System SHALL NOT create, read, or write to any database files
