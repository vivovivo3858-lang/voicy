import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { SignalingClient } from '../../services/SignalingClient';
import { WebRTCManager } from '../../services/WebRTCManager';
import { Participant } from '../../types';
import ParticipantList from '../ParticipantList/ParticipantList';
import AudioControls from '../AudioControls/AudioControls';
import styles from './VoiceRoom.module.css';

const VoiceRoom: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  
  const nickname = (location.state as any)?.nickname;
  
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<Set<string>>(new Set());
  const [showCopied, setShowCopied] = useState(false);
  
  const signalingClient = useRef<SignalingClient | null>(null);
  const webrtcManager = useRef<WebRTCManager | null>(null);
  const audioElements = useRef<Map<string, HTMLAudioElement>>(new Map());
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!nickname || !roomId) {
      navigate(`/room/${roomId || 'lobby'}`);
      return;
    }

    // Prevent double initialization in StrictMode
    if (isInitialized.current) {
      return;
    }
    isInitialized.current = true;

    initializeRoom();

    return () => {
      cleanup();
      isInitialized.current = false;
    };
  }, []);

  const initializeRoom = async () => {
    try {
      // Initialize managers
      signalingClient.current = new SignalingClient();
      webrtcManager.current = new WebRTCManager();

      // Get local stream
      const localStream = await webrtcManager.current.getLocalStream();

      // Monitor local audio activity
      const myId = 'local'; // Temporary ID until we get socket ID
      monitorAudioActivity(myId, localStream);

      // Setup signaling handlers
      setupSignalingHandlers();

      // Setup WebRTC handlers
      setupWebRTCHandlers();

      // Connect and join room
      signalingClient.current.connect();
      
      // Wait a bit for connection
      setTimeout(() => {
        if (signalingClient.current?.isConnected()) {
          signalingClient.current.joinRoom(roomId!, nickname);
          setIsConnected(true);
          
          // Update local monitoring with real socket ID
          const realId = signalingClient.current.getSocketId();
          if (realId) {
            setActiveSpeakers(prev => {
              const newSet = new Set(prev);
              if (newSet.has('local')) {
                newSet.delete('local');
                newSet.add(realId);
              }
              return newSet;
            });
          }
        }
      }, 500);

    } catch (err: any) {
      setError(err.message || 'Failed to initialize room');
    }
  };

  const setupSignalingHandlers = () => {
    if (!signalingClient.current) return;

    signalingClient.current.onRoomJoined((data) => {
      const myId = signalingClient.current!.getSocketId()!;
      
      console.log('Room joined event:', { myId, existingParticipants: data.participants });
      
      // Add existing participants (not including ourselves)
      const existingParticipants: Participant[] = data.participants
        .filter(p => p.socketId !== myId) // Extra safety: exclude ourselves from existing
        .map(p => ({
          id: p.socketId,
          nickname: p.nickname,
          isSelf: false,
        }));

      // Add self
      existingParticipants.push({
        id: myId,
        nickname,
        isSelf: true,
      });

      console.log('Setting participants:', existingParticipants);
      setParticipants(existingParticipants);

      // Create offers for existing participants
      data.participants
        .filter(p => p.socketId !== myId)
        .forEach(async (p) => {
          const offer = await webrtcManager.current!.createOffer(p.socketId);
          signalingClient.current!.sendSignal(p.socketId, 'offer', offer);
        });
    });

    signalingClient.current.onParticipantJoined((data) => {
      const myId = signalingClient.current!.getSocketId()!;
      
      console.log('Participant joined event:', { myId, newParticipant: data });
      
      // Don't add if it's ourselves (we already added in onRoomJoined)
      if (data.socketId === myId) {
        console.log('Ignoring self join event');
        return;
      }
      
      setParticipants(prev => {
        console.log('Current participants before add:', prev);
        
        // Check if already exists
        if (prev.some(p => p.id === data.socketId)) {
          console.log('Participant already exists, skipping');
          return prev;
        }
        
        const updated = [...prev, {
          id: data.socketId,
          nickname: data.nickname,
          isSelf: false,
        }];
        
        console.log('Updated participants:', updated);
        return updated;
      });
    });

    signalingClient.current.onParticipantLeft((data) => {
      setParticipants(prev => prev.filter(p => p.id !== data.socketId));
      webrtcManager.current?.removePeerConnection(data.socketId);
      
      // Remove audio element
      const audio = audioElements.current.get(data.socketId);
      if (audio) {
        audio.pause();
        audio.srcObject = null;
        audioElements.current.delete(data.socketId);
      }
    });

    signalingClient.current.onSignal(async (message) => {
      if (message.type === 'offer') {
        const answer = await webrtcManager.current!.createAnswer(message.from, message.payload);
        signalingClient.current!.sendSignal(message.from, 'answer', answer);
      } else if (message.type === 'answer') {
        await webrtcManager.current!.handleAnswer(message.from, message.payload);
      } else if (message.type === 'ice-candidate') {
        await webrtcManager.current!.handleIceCandidate(message.from, message.payload);
      }
    });

    signalingClient.current.onError((err) => {
      setError(err.message);
    });
  };

  const setupWebRTCHandlers = () => {
    if (!webrtcManager.current) return;

    webrtcManager.current.onIceCandidate((peerId, candidate) => {
      signalingClient.current?.sendSignal(peerId, 'ice-candidate', candidate.toJSON());
    });

    webrtcManager.current.onRemoteStream((peerId, stream) => {
      // Create audio element for remote stream
      let audio = audioElements.current.get(peerId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audioElements.current.set(peerId, audio);
      }
      audio.srcObject = stream;
      
      // Monitor audio activity
      monitorAudioActivity(peerId, stream);
    });
  };

  const monitorAudioActivity = (peerId: string, stream: MediaStream) => {
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    const microphone = audioContext.createMediaStreamSource(stream);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    
    analyser.smoothingTimeConstant = 0.8;
    analyser.fftSize = 512;
    microphone.connect(analyser);
    
    let isSpeaking = false;
    let animationId: number;
    
    const checkAudioLevel = () => {
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      
      // Threshold for speaking detection
      const threshold = 10;
      const nowSpeaking = average > threshold;
      
      if (nowSpeaking !== isSpeaking) {
        isSpeaking = nowSpeaking;
        
        // Get current socket ID if this is local stream
        let currentPeerId = peerId;
        if (peerId === 'local' && signalingClient.current?.getSocketId()) {
          currentPeerId = signalingClient.current.getSocketId()!;
        }
        
        setActiveSpeakers(prev => {
          const newSet = new Set(prev);
          if (isSpeaking) {
            newSet.add(currentPeerId);
          } else {
            newSet.delete(currentPeerId);
          }
          return newSet;
        });
      }
      
      animationId = requestAnimationFrame(checkAudioLevel);
    };
    
    checkAudioLevel();
    
    // Cleanup function
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      audioContext.close();
    };
  };

  const handleToggleMute = () => {
    webrtcManager.current?.muteLocalAudio(!isMuted);
    setIsMuted(!isMuted);
  };

  const handleLeave = () => {
    cleanup();
    navigate('/');
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/room/${roomId}`;
    
    try {
      // Copy to clipboard
      await navigator.clipboard.writeText(shareUrl);
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback: show alert with link
      alert(`Share this link:\n${shareUrl}`);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId!);
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const cleanup = () => {
    signalingClient.current?.leaveRoom();
    signalingClient.current?.disconnect();
    webrtcManager.current?.cleanup();
    
    // Clean up audio elements
    audioElements.current.forEach(audio => {
      audio.pause();
      audio.srcObject = null;
    });
    audioElements.current.clear();
  };

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <h2>{t.room.error}</h2>
          <p>{error}</p>
          <button onClick={() => navigate(`/room/${roomId}`)}>{t.room.goBack}</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.roomTitle}>{t.room.title}</h1>
          <div className={styles.roomInfo}>
            <span className={styles.roomId}>{t.room.code} {roomId}</span>
            <button className={styles.copyButton} onClick={handleCopyCode} title="Copy room code">
              📋
            </button>
          </div>
        </div>
        <button className={styles.shareButton} onClick={handleShareLink}>
          {t.room.shareLink}
        </button>
        {showCopied && <div className={styles.copiedToast}>{t.room.linkCopied}</div>}
      </header>

      <main className={styles.main}>
        <section className={styles.participantsSection}>
          <ParticipantList participants={participants} activeSpeakers={activeSpeakers} youLabel={t.room.you} />
        </section>
      </main>

      <footer className={styles.controls}>
        <AudioControls
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onLeave={handleLeave}
          muteLabel={t.room.mute}
          unmuteLabel={t.room.unmute}
          leaveLabel={t.room.leave}
        />
      </footer>
    </div>
  );
};

export default VoiceRoom;
