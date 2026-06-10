import { useState } from 'react';
import type { Module } from './types';
import Home from './pages/Home';
import CoachVoice from './pages/CoachVoice';
import VocalCoach from './pages/VocalCoach';
import './index.css';

function App() {
  const [currentModule, setCurrentModule] = useState<Module>('home');

  const handleNavigate = (module: Module) => {
    setCurrentModule(module);
  };

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', minHeight: '100vh' }}>
      {currentModule === 'home' && <Home onNavigate={handleNavigate} />}
      {currentModule === 'coach' && <CoachVoice onNavigate={handleNavigate} />}
      {currentModule === 'vocal' && <VocalCoach onBack={() => handleNavigate('home')} />}
    </div>
  );
}

export default App;
