# Voicy - Voice Chat 🎤

Минималистичный веб-сервис голосового общения без регистрации. Просто открой ссылку, введи никнейм и начни общаться!

## ✨ Особенности

- 🚀 **Без регистрации** - вход только по ссылке
- ⚡ **Мгновенный старт** - никнейм → голосовая комната
- 🔒 **P2P аудио** - WebRTC для прямой передачи звука
- 🌙 **Тёмная тема** - приятный минималистичный дизайн
- 💾 **Без базы данных** - всё в памяти, полная приватность
- 🧪 **Property-based тесты** - 20+ тестов с fast-check
- 🌍 **Мультиязычность** - поддержка EN/RU

## 📁 Структура проекта

```
voicy/
├── backend/              # Node.js signaling server
│   ├── src/
│   │   ├── managers/     # RoomManager для управления комнатами
│   │   ├── utils/        # Валидация и генерация ID
│   │   ├── types/        # TypeScript типы
│   │   └── server.ts     # Express + Socket.io сервер
│   └── package.json
├── frontend/             # React frontend
│   ├── src/
│   │   ├── components/   # React компоненты
│   │   ├── services/     # SignalingClient, WebRTCManager
│   │   ├── i18n/         # Переводы и языковой контекст
│   │   ├── types/        # TypeScript типы
│   │   └── App.tsx       # Главный компонент
│   └── package.json
└── package.json          # Root workspace
```

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Запуск в режиме разработки

Запустить оба сервера одновременно:
```bash
npm run dev
```

Или по отдельности:
```bash
npm run dev:backend   # Backend на http://localhost:3001
npm run dev:frontend  # Frontend на http://localhost:3000
```

### 3. Открой в браузере

```
http://localhost:3000
```

Создай комнату или введи код существующей, затем введи никнейм и начни общение!

## 🧪 Тестирование

```bash
npm test              # Все тесты
npm run test:backend  # Только backend (Jest + fast-check)
npm run test:frontend # Только frontend (Vitest + fast-check)
```

## 🏗️ Сборка для продакшена

```bash
npm run build
```

Результат:
- `backend/dist/` - скомпилированный Node.js код
- `frontend/dist/` - статические файлы для деплоя

## 🌐 Деплой на хостинг

### Вариант 1: Render.com (Рекомендуется - бесплатный план)

#### Backend на Render

1. Зарегистрируйся на [render.com](https://render.com)
2. Создай новый **Web Service**
3. Подключи свой GitHub репозиторий
4. Настройки:
   - **Name**: `voicy-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`

5. Добавь переменные окружения:
   ```
   PORT=10000
   CORS_ORIGIN=https://voicy-frontend.onrender.com
   NODE_ENV=production
   ```

6. Нажми **Create Web Service**
7. Скопируй URL (например: `https://voicy-backend.onrender.com`)

#### Frontend на Render

1. Создай новый **Static Site**
2. Подключи тот же репозиторий
3. Настройки:
   - **Name**: `voicy-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`

4. Добавь переменную окружения:
   ```
   VITE_SIGNALING_SERVER_URL=https://voicy-backend.onrender.com
   ```

5. Нажми **Create Static Site**

**Готово!** Твой Voicy доступен по адресу `https://voicy-frontend.onrender.com`

---

### Вариант 2: Vercel (Frontend) + Railway (Backend)

#### Backend на Railway

1. Зарегистрируйся на [railway.app](https://railway.app)
2. Создай новый проект → **Deploy from GitHub repo**
3. Выбери свой репозиторий
4. Настройки:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`

5. Добавь переменные:
   ```
   PORT=3001
   CORS_ORIGIN=https://voicy.vercel.app
   NODE_ENV=production
   ```

6. Скопируй публичный URL

#### Frontend на Vercel

1. Зарегистрируйся на [vercel.com](https://vercel.com)
2. Импортируй проект из GitHub
3. Настройки:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

4. Добавь переменную окружения:
   ```
   VITE_SIGNALING_SERVER_URL=https://your-railway-url.railway.app
   ```

5. Deploy!

---

### Вариант 3: Полностью на одном хостинге (VPS)

Если у тебя есть VPS (например, на Timeweb, Beget, или DigitalOcean):

1. **Подключись по SSH**:
```bash
ssh user@your-server-ip
```

2. **Установи Node.js 18+**:
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. **Установи PM2**:
```bash
sudo npm install -g pm2
```

4. **Клонируй репозиторий**:
```bash
git clone https://github.com/your-username/voicy.git
cd voicy
npm install
```

5. **Собери проект**:
```bash
npm run build
```

6. **Создай файл `.env` для backend**:
```bash
cd backend
nano .env
```

Добавь:
```
PORT=3001
CORS_ORIGIN=https://your-domain.com
NODE_ENV=production
```

7. **Запусти backend через PM2**:
```bash
pm2 start dist/server.js --name voicy-backend
pm2 save
pm2 startup
```

8. **Настрой Nginx для frontend**:
```bash
sudo nano /etc/nginx/sites-available/voicy
```

Добавь:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    root /path/to/voicy/frontend/dist;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

9. **Активируй конфиг**:
```bash
sudo ln -s /etc/nginx/sites-available/voicy /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

10. **Установи SSL (Let's Encrypt)**:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

**Готово!** Voicy доступен на `https://your-domain.com`

---

## ⚠️ Важные моменты для продакшена

1. **HTTPS обязателен** - WebRTC не работает без HTTPS (кроме localhost)
2. **CORS настройки** - укажи правильный домен frontend в `CORS_ORIGIN`
3. **WebSocket соединение** - убедись что порты открыты и прокси настроен
4. **Бесплатные хостинги** - могут "засыпать" после 15 минут неактивности (Render Free tier)

## 🛠️ Технологии

### Frontend
- React 18, TypeScript, Vite
- Socket.io-client, WebRTC API
- React Router, i18n

### Backend
- Node.js 18+, Express, Socket.io
- TypeScript, nanoid

## 📝 Лицензия

MIT

Создано с ❤️ для быстрого голосового общения
