import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
import Home from './components/Home/Home';
import NicknameEntry from './components/NicknameEntry/NicknameEntry';
import VoiceRoom from './components/VoiceRoom/VoiceRoom';

function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/room/:roomId" element={<NicknameEntry />} />
          <Route path="/room/:roomId/voice" element={<VoiceRoom />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
