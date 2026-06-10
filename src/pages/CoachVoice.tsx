import { useState, useEffect } from 'react';
import type { Module } from '../types';
import { coachPhrases, categories } from '../data/coachPhrases';
import { useTTS } from '../hooks/useTTS';

interface CoachVoiceProps {
  onNavigate: (module: Module) => void;
}

export default function CoachVoice({ onNavigate }: CoachVoiceProps) {
  const { speak, stop, isSpeaking, loadVoices } = useTTS();
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.1);
  const [volume, setVolume] = useState(1.0);
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    // Load voices on mount
    if ('speechSynthesis' in window) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [loadVoices]);

  const filtered = selectedCategory === '전체'
    ? coachPhrases
    : coachPhrases.filter((p) => p.category === selectedCategory);

  const handleSpeak = (id: string, text: string) => {
    if (activeId === id && isSpeaking) {
      stop();
      setActiveId(null);
      return;
    }
    setActiveId(id);
    setLastPlayed(id);
    speak(text, { rate, pitch, volume });
    setTimeout(() => setActiveId(null), 100);
  };

  const categoryColors: Record<string, string> = {
    '전체': '#6C63FF',
    '기본': '#6C63FF',
    '공격': '#FF6584',
    '방어': '#43D9AD',
    '교정': '#FFB347',
    '격려': '#FFD700',
    '전술': '#C084FC',
  };

  return (
    <div className="min-h-screen" style={{ background: '#0F0F1A' }}>
      {/* Header */}
      <div className="sticky top-0 z-10 glass px-4 pt-10 pb-4">
        <div className="flex items-center justify-between mb-1">
          <button onClick={() => onNavigate('home')}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.1)' }}>
            ←
          </button>
          <h1 className="text-xl font-bold text-white">⚔️ Voxy Coach</h1>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: showSettings ? 'rgba(108,99,255,0.4)' : 'rgba(255,255,255,0.1)' }}>
            ⚙️
          </button>
        </div>
        <p className="text-center text-sm" style={{ color: '#A8A8C0' }}>
          버튼을 누르면 즉시 음성 출력됩니다
        </p>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="mx-4 mt-2 p-4 rounded-2xl" style={{ background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.2)' }}>
          <h3 className="text-white font-semibold mb-3 text-sm">🔊 음성 설정</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1" style={{ color: '#A8A8C0' }}>
                <span>속도</span><span>{rate.toFixed(1)}x</span>
              </div>
              <input type="range" min="0.5" max="2" step="0.1" value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full accent-purple-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1" style={{ color: '#A8A8C0' }}>
                <span>음높이</span><span>{pitch.toFixed(1)}</span>
              </div>
              <input type="range" min="0.5" max="2" step="0.1" value={pitch}
                onChange={(e) => setPitch(parseFloat(e.target.value))}
                className="w-full accent-purple-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1" style={{ color: '#A8A8C0' }}>
                <span>음량</span><span>{Math.round(volume * 100)}%</span>
              </div>
              <input type="range" min="0" max="1" step="0.1" value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full accent-purple-500" />
            </div>
          </div>
          <div className="mt-3 p-3 rounded-xl text-xs" style={{ background: 'rgba(108,99,255,0.1)', color: '#A8A8C0' }}>
            💡 블루투스 스피커 연결 후 기기 볼륨을 높이면<br />성대를 보호하며 큰 소리로 코칭할 수 있습니다.
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="px-4 mt-4 overflow-x-auto">
        <div className="flex gap-2 pb-2" style={{ minWidth: 'max-content' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="px-4 py-2 rounded-full text-sm font-medium transition-all"
              style={{
                background: selectedCategory === cat
                  ? categoryColors[cat] || '#6C63FF'
                  : 'rgba(255,255,255,0.07)',
                color: selectedCategory === cat ? 'white' : '#A8A8C0',
                border: selectedCategory === cat
                  ? 'none'
                  : '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Speaking Indicator */}
      {isSpeaking && (
        <div className="mx-4 mt-3 p-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(108,99,255,0.15)', border: '1px solid rgba(108,99,255,0.3)' }}>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-1 h-4 rounded-full wave-bar"
                style={{
                  background: '#6C63FF',
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: `${0.6 + i * 0.1}s`,
                }} />
            ))}
          </div>
          <span className="text-sm" style={{ color: '#6C63FF' }}>음성 출력 중...</span>
          <button onClick={stop}
            className="ml-auto text-xs px-3 py-1 rounded-full"
            style={{ background: 'rgba(255,101,132,0.2)', color: '#FF6584' }}>
            중지
          </button>
        </div>
      )}

      {/* Phrase Grid */}
      <div className="px-4 mt-4 pb-8">
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((phrase) => (
            <button
              key={phrase.id}
              onClick={() => handleSpeak(phrase.id, phrase.text)}
              className="p-4 rounded-2xl text-left transition-all active:scale-95"
              style={{
                background: lastPlayed === phrase.id
                  ? `${phrase.color}25`
                  : '#1A1A2E',
                border: `1px solid ${lastPlayed === phrase.id ? phrase.color + '60' : 'rgba(255,255,255,0.08)'}`,
                boxShadow: lastPlayed === phrase.id
                  ? `0 4px 20px ${phrase.color}30`
                  : 'none',
              }}
            >
              <div className="text-2xl mb-2">{phrase.icon}</div>
              <div className="text-sm font-semibold text-white mb-1">{phrase.label}</div>
              <div className="text-xs leading-relaxed" style={{ color: '#A8A8C0' }}>
                {phrase.text.length > 40 ? phrase.text.substring(0, 40) + '...' : phrase.text}
              </div>
              <div className="mt-2">
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: `${phrase.color}20`, color: phrase.color }}>
                  {phrase.category}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
