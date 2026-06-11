import type { Module } from '../types';

interface HomeProps {
  onNavigate: (module: Module) => void;
}

export default function Home({ onNavigate }: HomeProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1A0A2E 50%, #0A1A2E 100%)' }}>

      {/* Logo & Title */}
      <div className="text-center mb-12 float-anim">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: 'linear-gradient(135deg, #6C63FF, #FF6584)', boxShadow: '0 0 40px rgba(108,99,255,0.5)' }}>
          <span className="text-4xl">🎙️</span>
        </div>
        <h1 className="text-4xl font-bold text-white mb-2">Voxy</h1>
        <p className="text-lg" style={{ color: '#A8A8C0' }}>
          목소리를 아끼고, 목소리를 키우다
        </p>
      </div>

      {/* Module Cards */}
      <div className="w-full max-w-sm space-y-4">

        {/* CoachVoice */}
        <button
          onClick={() => onNavigate('coach')}
          className="w-full p-6 rounded-2xl text-left transition-transform active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #1A1A2E, #2A1A3E)',
            border: '1px solid rgba(108,99,255,0.3)',
            boxShadow: '0 8px 32px rgba(108,99,255,0.15)',
          }}
        >
          <div className="flex items-center gap-4 mb-3">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
              style={{ background: 'rgba(108,99,255,0.2)' }}>
              ⚔️
            </div>
            <div>
              <div className="text-xl font-bold text-white">Voxy Coach</div>
              <div className="text-sm" style={{ color: '#A8A8C0' }}>펜싱 코치 어시스턴트</div>
            </div>
          </div>
          <p style={{ color: '#A8A8C0', fontSize: '14px' }}>
            코칭 멘트를 버튼 한 번으로 TTS 출력.<br />
            블루투스 스피커 연동으로 성대를 보호하세요.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(108,99,255,0.2)', color: '#6C63FF' }}>
              🔊 TTS 출력
            </span>
            <span className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(108,99,255,0.2)', color: '#6C63FF' }}>
              ⚡ 원터치
            </span>
          </div>
        </button>

        {/* VocalCoach */}
        <button
          onClick={() => onNavigate('vocal')}
          className="w-full p-6 rounded-2xl text-left transition-transform active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #1A1A2E, #1A2A1E)',
            border: '1px solid rgba(67,217,173,0.3)',
            boxShadow: '0 8px 32px rgba(67,217,173,0.1)',
          }}
        >
          <div className="flex items-center gap-4 mb-3">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
              style={{ background: 'rgba(67,217,173,0.2)' }}>
              🎤
            </div>
            <div>
              <div className="text-xl font-bold text-white">Voxy Vocal</div>
              <div className="text-sm" style={{ color: '#A8A8C0' }}>AI 보컬 트레이너</div>
            </div>
          </div>
          <p style={{ color: '#A8A8C0', fontSize: '14px' }}>
            코치·강사를 위한 성대결절 예방 프로그램.<br />
            워밍업 → 배발성 훈련 → 마무리 3단계.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(67,217,173,0.2)', color: '#43D9AD' }}>
              🩺 성대 보호
            </span>
            <span className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(67,217,173,0.2)', color: '#43D9AD' }}>
              3단계 훈련
            </span>
          </div>
        </button>
      </div>

      {/* Footer */}
      <div className="mt-12 text-center" style={{ color: '#666' }}>
        <p className="text-xs">voxy.app</p>
      </div>
    </div>
  );
}
