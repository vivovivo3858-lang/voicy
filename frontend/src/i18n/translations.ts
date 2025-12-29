export const translations = {
  en: {
    home: {
      title: 'Voicy',
      tagline: 'Voice chat without registration',
      createRoom: 'Create Room',
      createRoomSubtitle: 'Start a new voice chat',
      joinByCode: 'Enter room code...',
      joinButton: 'Join Room',
      orDivider: 'or',
      features: {
        instant: 'Instant start',
        noReg: 'No registration',
        share: 'Share by link',
      },
      errors: {
        enterCode: 'Please enter a room code',
        invalidCode: 'Invalid room code format',
      },
    },
    nickname: {
      title: 'Voicy',
      subtitle: 'Enter your nickname to join the room',
      label: 'Nickname',
      placeholder: 'Enter your nickname...',
      joinButton: 'Join Room',
      roomCode: 'Room Code:',
      errors: {
        required: 'Nickname is required',
        whitespace: 'Nickname cannot be only whitespace',
        tooShort: 'Nickname must be at least 1 character',
        tooLong: 'Nickname must be at most 20 characters',
      },
    },
    room: {
      title: 'Voice Room',
      code: 'Code:',
      shareLink: '🔗 Share Link',
      linkCopied: 'Link copied to clipboard! 🎉',
      participants: 'Participants',
      you: '(You)',
      mute: 'Mute',
      unmute: 'Unmute',
      leave: 'Leave',
      error: 'Error',
      goBack: 'Go Back',
    },
  },
  ru: {
    home: {
      title: 'Voicy',
      tagline: 'Голосовой чат без регистрации',
      createRoom: 'Создать комнату',
      createRoomSubtitle: 'Начать новый голосовой чат',
      joinByCode: 'Введите код комнаты...',
      joinButton: 'Войти в комнату',
      orDivider: 'или',
      features: {
        instant: 'Мгновенный старт',
        noReg: 'Без регистрации',
        share: 'Поделиться ссылкой',
      },
      errors: {
        enterCode: 'Пожалуйста, введите код комнаты',
        invalidCode: 'Неверный формат кода комнаты',
      },
    },
    nickname: {
      title: 'Voicy',
      subtitle: 'Введите ваш никнейм для входа в комнату',
      label: 'Никнейм',
      placeholder: 'Введите ваш никнейм...',
      joinButton: 'Войти в комнату',
      roomCode: 'Код комнаты:',
      errors: {
        required: 'Никнейм обязателен',
        whitespace: 'Никнейм не может состоять только из пробелов',
        tooShort: 'Никнейм должен быть не менее 1 символа',
        tooLong: 'Никнейм должен быть не более 20 символов',
      },
    },
    room: {
      title: 'Голосовая комната',
      code: 'Код:',
      shareLink: '🔗 Поделиться',
      linkCopied: 'Ссылка скопирована! 🎉',
      participants: 'Участники',
      you: '(Вы)',
      mute: 'Выкл. микрофон',
      unmute: 'Вкл. микрофон',
      leave: 'Выйти',
      error: 'Ошибка',
      goBack: 'Назад',
    },
  },
};

export type Language = 'en' | 'ru';
export type Translations = typeof translations.en;
