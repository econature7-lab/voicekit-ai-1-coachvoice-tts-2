import { useState } from 'react';
import type { Module } from '../types';
import WarmupSection from '../components/vocal/WarmupSection';
import SongPractice from '../components/vocal/SongPractice';

type Tab = 'warmup' | 'song';

interface VocalCoachProps {
  onNavigate: (module: Module) => void;
}

export default function VocalCoach({ onNavigate }: VocalCoachProps) {
  const [tab, setTab] = useState<Tab>('warmup');

  return (
    <div className="flex flex-col min-h-screen" style={{ background: '#0F0F1A' }}>
      {/* Header */}
      <div
        className="glass px-4 pt-10 pb-0 flex-shrink-0 sticky top-0 z-10"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={() => onNavigate('home')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}
          >
            ←
          </button>
          <div>
            <h1 className="font-bold text-white text-lg">🎤 Voxy Vocal</h1>
            <p className="text-xs" style={{ color: '#A8A8C0' }}>보컬 트레이닝</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1">
          {(
            [
              { id: 'warmup' as const, label: '🫁 성대 보호', desc: '워밍업' },
              { id: 'song' as const, label: '🎵 노래 연습', desc: '따라 부르기' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2.5 text-sm font-medium transition-all"
              style={{
                color: tab === t.id ? '#FFFFFF' : '#7070A0',
                borderBottom: `2px solid ${tab === t.id ? '#6C63FF' : 'transparent'}`,
              }}
            >
              {t.label}
              <span className="block text-xs" style={{ color: tab === t.id ? '#A8A8C0' : '#505070' }}>
                {t.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'warmup' && <WarmupSection />}
        {tab === 'song' && <SongPractice />}
      </div>
    </div>
  );
}
