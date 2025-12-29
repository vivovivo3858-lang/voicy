import React from 'react';
import styles from './AudioControls.module.css';

interface AudioControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
  muteLabel?: string;
  unmuteLabel?: string;
  leaveLabel?: string;
}

const AudioControls: React.FC<AudioControlsProps> = ({ 
  isMuted, 
  onToggleMute, 
  onLeave,
  muteLabel = 'Mute',
  unmuteLabel = 'Unmute',
  leaveLabel = 'Leave'
}) => {
  return (
    <div className={styles.container}>
      <button
        className={`${styles.button} ${styles.muteButton} ${isMuted ? styles.muted : ''}`}
        onClick={onToggleMute}
        title={isMuted ? unmuteLabel : muteLabel}
      >
        {isMuted ? '🔇' : '🎤'}
        <span className={styles.buttonText}>{isMuted ? unmuteLabel : muteLabel}</span>
      </button>

      <button
        className={`${styles.button} ${styles.leaveButton}`}
        onClick={onLeave}
        title={leaveLabel}
      >
        📞
        <span className={styles.buttonText}>{leaveLabel}</span>
      </button>
    </div>
  );
};

export default AudioControls;
