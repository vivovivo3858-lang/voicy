import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { generateRoomId } from '../../utils/roomId';
import LanguageSwitcher from '../LanguageSwitcher/LanguageSwitcher';
import styles from './Home.module.css';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');

  const handleCreateRoom = () => {
    const newRoomId = generateRoomId();
    navigate(`/room/${newRoomId}`);
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!roomCode.trim()) {
      setError(t.home.errors.enterCode);
      return;
    }

    // Validate room code (alphanumeric, hyphens, underscores)
    const validPattern = /^[A-Za-z0-9_-]+$/;
    if (!validPattern.test(roomCode.trim())) {
      setError(t.home.errors.invalidCode);
      return;
    }

    navigate(`/room/${roomCode.trim()}`);
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRoomCode(e.target.value);
    if (error) setError('');
  };

  return (
    <div className={styles.container}>
      <div className={styles.languageSwitcherWrapper}>
        <LanguageSwitcher />
      </div>
      
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logoWrapper}>
            <div className={styles.logoIcon}>🎤</div>
            <h1 className={styles.logo}>{t.home.title}</h1>
          </div>
          <p className={styles.tagline}>{t.home.tagline}</p>
        </div>

        <div className={styles.actions}>
          <button className={styles.createButton} onClick={handleCreateRoom}>
            <span className={styles.buttonIcon}>➕</span>
            <div className={styles.buttonContent}>
              <span className={styles.buttonTitle}>{t.home.createRoom}</span>
              <span className={styles.buttonSubtitle}>{t.home.createRoomSubtitle}</span>
            </div>
          </button>

          <div className={styles.divider}>
            <span>{t.home.orDivider}</span>
          </div>

          <form className={styles.joinForm} onSubmit={handleJoinByCode}>
            <div className={styles.inputGroup}>
              <input
                type="text"
                className={`${styles.input} ${error ? styles.inputError : ''}`}
                placeholder={t.home.joinByCode}
                value={roomCode}
                onChange={handleCodeChange}
                autoComplete="off"
              />
              {error && <div className={styles.errorMessage}>{error}</div>}
            </div>
            <button type="submit" className={styles.joinButton}>
              {t.home.joinButton}
            </button>
          </form>
        </div>

        <div className={styles.features}>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>🚀</span>
            <span>{t.home.features.instant}</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>🔒</span>
            <span>{t.home.features.noReg}</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>🌐</span>
            <span>{t.home.features.share}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
