export interface PeerConnectionInfo {
  peerId: string;
  connection: RTCPeerConnection;
  stream: MediaStream | null;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export class WebRTCManager {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private remoteStreams: Map<string, MediaStream> = new Map();

  // Event handlers
  private onIceCandidateHandler: ((peerId: string, candidate: RTCIceCandidate) => void) | null = null;
  private onRemoteStreamHandler: ((peerId: string, stream: MediaStream) => void) | null = null;
  private onConnectionStateChangeHandler: ((peerId: string, state: RTCPeerConnectionState) => void) | null = null;

  async getLocalStream(): Promise<MediaStream> {
    if (this.localStream) {
      return this.localStream;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      return this.localStream;
    } catch (error) {
      console.error('Failed to get local stream:', error);
      throw new Error('Microphone access denied or unavailable');
    }
  }

  createPeerConnection(peerId: string): RTCPeerConnection {
    if (this.peerConnections.has(peerId)) {
      return this.peerConnections.get(peerId)!;
    }

    const peerConnection = new RTCPeerConnection(ICE_SERVERS);

    // Add local stream tracks to peer connection
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.onIceCandidateHandler) {
        this.onIceCandidateHandler(peerId, event.candidate);
      }
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const [remoteStream] = event.streams;
      this.remoteStreams.set(peerId, remoteStream);
      
      if (this.onRemoteStreamHandler) {
        this.onRemoteStreamHandler(peerId, remoteStream);
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      if (this.onConnectionStateChangeHandler) {
        this.onConnectionStateChangeHandler(peerId, peerConnection.connectionState);
      }

      // Clean up if connection failed or closed
      if (peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'closed') {
        this.removePeerConnection(peerId);
      }
    };

    this.peerConnections.set(peerId, peerConnection);
    return peerConnection;
  }

  async createOffer(peerId: string): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.createPeerConnection(peerId);

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    return offer;
  }

  async createAnswer(peerId: string, offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.createPeerConnection(peerId);

    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    return answer;
  }

  async handleAnswer(peerId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const peerConnection = this.peerConnections.get(peerId);
    if (!peerConnection) {
      throw new Error(`No peer connection found for ${peerId}`);
    }

    await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  }

  async handleIceCandidate(peerId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const peerConnection = this.peerConnections.get(peerId);
    if (!peerConnection) {
      console.warn(`No peer connection found for ${peerId}, ignoring ICE candidate`);
      return;
    }

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  removePeerConnection(peerId: string): void {
    const peerConnection = this.peerConnections.get(peerId);
    if (peerConnection) {
      peerConnection.close();
      this.peerConnections.delete(peerId);
    }

    this.remoteStreams.delete(peerId);
  }

  closeAllConnections(): void {
    this.peerConnections.forEach((connection) => {
      connection.close();
    });
    this.peerConnections.clear();
    this.remoteStreams.clear();
  }

  stopLocalStream(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        track.stop();
      });
      this.localStream = null;
    }
  }

  muteLocalAudio(muted: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
  }

  isLocalAudioMuted(): boolean {
    if (!this.localStream) {
      return true;
    }

    const audioTracks = this.localStream.getAudioTracks();
    return audioTracks.length === 0 || !audioTracks[0].enabled;
  }

  getPeerConnection(peerId: string): RTCPeerConnection | undefined {
    return this.peerConnections.get(peerId);
  }

  getAllPeerIds(): string[] {
    return Array.from(this.peerConnections.keys());
  }

  getPeerConnectionCount(): number {
    return this.peerConnections.size;
  }

  getRemoteStream(peerId: string): MediaStream | undefined {
    return this.remoteStreams.get(peerId);
  }

  // Event handler setters
  onIceCandidate(handler: (peerId: string, candidate: RTCIceCandidate) => void): void {
    this.onIceCandidateHandler = handler;
  }

  onRemoteStream(handler: (peerId: string, stream: MediaStream) => void): void {
    this.onRemoteStreamHandler = handler;
  }

  onConnectionStateChange(handler: (peerId: string, state: RTCPeerConnectionState) => void): void {
    this.onConnectionStateChangeHandler = handler;
  }

  cleanup(): void {
    this.closeAllConnections();
    this.stopLocalStream();
  }
}
