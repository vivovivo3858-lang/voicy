import React from 'react';
import { Participant } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import styles from './ParticipantList.module.css';

interface ParticipantListProps {
  participants: Participant[];
  activeSpeakers?: Set<string>;
  youLabel?: string;
}

const ParticipantList: React.FC<ParticipantListProps> = ({ participants, activeSpeakers = new Set(), youLabel }) => {
  const { t } = useLanguage();
  const youText = youLabel || t.room.you;
  
  return (
    <div className={styles.container}>
      <h3 className={styles.title}>{t.room.participants} ({participants.length})</h3>
      <ul className={styles.list}>
        {participants.map((participant) => (
          <li 
            key={participant.id} 
            className={`${styles.item} ${activeSpeakers.has(participant.id) ? styles.speaking : ''}`}
          >
            <div className={styles.avatar}>{participant.nickname[0].toUpperCase()}</div>
            <span className={styles.nickname}>
              {participant.nickname}
              {participant.isSelf && <span className={styles.badge}>{youText}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ParticipantList;
