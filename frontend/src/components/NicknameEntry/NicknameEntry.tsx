import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import styles from './NicknameEntry.module.css';

const NicknameEntry: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const validateNickname = (value: string): string | null => {
    if (!value) {
      return t.nickname.errors.required;
    }

    const trimmed = value.trim();

    if (trimmed.length === 0) {
      return t.nickname.errors.whitespace;
    }

    if (trimmed.length < 1) {
      return t.nickname.errors.tooShort;
    }

    if (trimmed.length > 20) {
      return t.nickname.errors.tooLong;
    }

    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateNickname(nickname);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Navigate to voice room with nickname in state
    navigate(`/room/${roomId}/voice`, {
      state: { nickname: nickname.trim() },
    });
  };

  const handleNicknameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNickname(value);

    // Clear error when user starts typing
    if (error) {
      setError('');
    }

    // Show inline validation for length
    if (value.trim().length > 20) {
      setError(t.nickname.errors.tooLong);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>{t.nickname.title}</h1>
        <p className={styles.subtitle}>{t.nickname.subtitle}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label htmlFor="nickname" className={styles.label}>
              {t.nickname.label}
            </label>
            <input
              ref={inputRef}
              id="nickname"
              type="text"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={nickname}
              onChange={handleNicknameChange}
              placeholder={t.nickname.placeholder}
              maxLength={25}
              autoComplete="off"
            />
            {error && <div className={styles.errorMessage}>{error}</div>}
          </div>

          <button type="submit" className={styles.button} disabled={!!error || !nickname}>
            {t.nickname.joinButton}
          </button>
        </form>

        <div className={styles.roomInfo}>
          <p className={styles.roomLabel}>{t.nickname.roomCode}</p>
          <p className={styles.roomCode}>{roomId}</p>
        </div>
      </div>
    </div>
  );
};

export default NicknameEntry;
