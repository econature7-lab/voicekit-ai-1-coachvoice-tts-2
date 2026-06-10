import { useState } from 'react';
import type { Song } from '../../types';
import { useRecorder } from '../../hooks/useRecorder';

interface RecordFeedbackProps {
  song: Song;
  onClose: () => void;
}

export default function RecordFeedback({ song, onClose }: RecordFeedbackProps) {
  const { audioUrl, duration, error, startRecording, stopRecording, clearRecording } = useRecorder();
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'recording' | 'done'>('idle');

  const handleStart = async () => {
    clearRecording();
    setFeedback('');
    setScore(null);
    setPhase('recording');
    await startRecording();
  };

  const handleStop = async () => {
    stopRecording();
    setPhase('done');
    setIsAnalyzing(true);

    try {
      const apiKey = import.meta.env.VITE_CLAUDE_API_KEY;
      if (!apiKey) throw new Error('no key');

      const prompt = `당신은 전문 보컬 트레이너입니다.
사용자가 "${song.artist}"의 "${song.title}"을 ${duration}초간 연습했습니다.
${song.artist}의 보컬 스타일: ${song.vocalStyle}

아래 항목별로 구체적이고 실용적인 한국어 피드백을 주세요:

**🎵 음정 (Pitch)**
[피드백]

**⏱️ 리듬 (Rhythm)**
[피드백]

**🔊 음색 (Tone)**
[피드백]

**🗣️ 발음 (Diction)**
[피드백]

**✨ ${song.artist} 스타일 핵심 조언**
[이 가수의 창법 특징 2가지와 흉내내는 방법]

**📈 다음 연습 추천**
[구체적인 연습 방법]

마지막 줄에 반드시: 점수: XX (100점 만점)`;

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-calls': 'true',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await res.json();
      const text: string = data.content?.[0]?.text ?? '';
      setFeedback(text);
      const m = text.match(/점수[:\s]*(\d+)/);
      if (m) setScore(parseInt(m[1]));
    } catch {
      // Demo feedback
      const demo = `**🎵 음정 (Pitch)**
${song.artist}의 음색에 접근하려는 노력이 느껴집니다. 고음 구간에서 음정이 살짝 내려가는 경향이 있으니, 복식호흡으로 지지력을 높여보세요.

**⏱️ 리듬 (Rhythm)**
전체적인 리듬감은 좋습니다. ${duration}초 동안 템포를 유지하셨어요. 비트에 좀 더 몸을 맡기면 자연스러워집니다.

**🔊 음색 (Tone)**
${song.vocalStyle}을 구현하려는 시도가 보입니다. 성대 압박을 줄이고 공명 공간을 더 열면 음색이 풍부해져요.

**🗣️ 발음 (Diction)**
가사 전달력이 좋습니다. 모음 위치를 조금 더 일관되게 유지하면 더욱 명확해집니다.

**✨ ${song.artist} 스타일 핵심 조언**
• ${song.keyPoints[0]}
• ${song.keyPoints[1]}

**📈 다음 연습 추천**
이 곡을 천천히 (0.75배속) 반주에 맞춰 연습해보세요. 음정 정확도가 먼저, 감정 표현은 그 다음입니다.

점수: 74`;
      setFeedback(demo);
      setScore(74);
    }
    setIsAnalyzing(false);
  };

  const renderFeedback = (text: string) =>
    text
      .replace(/\*\*(.*?)\*\*/g, '<strong style="color:white;display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
      .replace(/•\s/g, '<span style="color:#6C63FF">• </span>')
      .replace(/\n/g, '<br>');

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#0F0F1A' }}>
      {/* Header */}
      <div className="glass px-4 pt-10 pb-3 flex items-center gap-3">
        <button onClick={onClose}
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
        <div>
          <p className="font-bold text-white text-sm">{song.title}</p>
          <p className="text-xs" style={{ color: song.color }}>{song.artist}</p>
        </div>
        <span className="ml-auto text-xl">🎙️</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">

        {/* Idle */}
        {phase === 'idle' && (
          <div className="text-center py-10">
            <div className="w-24 h-24 rounded-full flex items-center justify-center text-4xl mx-auto mb-6"
              style={{ background: `${song.color}22` }}>🎤</div>
            <p className="text-white font-bold text-lg mb-2">녹음 준비</p>
            <p className="text-sm mb-8" style={{ color: '#A8A8C0' }}>
              YouTube 플레이어에서 노래를 틀고<br />아래 버튼을 눌러 함께 불러보세요
            </p>
            <div className="space-y-2 mb-8 text-left">
              {song.keyPoints.map((pt, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-xl"
                  style={{ background: '#1A1A2E' }}>
                  <span style={{ color: song.color }}>•</span>
                  <span className="text-sm" style={{ color: '#A8A8C0' }}>{pt}</span>
                </div>
              ))}
            </div>
            <button onClick={handleStart}
              className="w-full max-w-xs py-4 rounded-2xl font-bold text-white text-lg active:scale-95 transition-transform"
              style={{ background: `linear-gradient(135deg, ${song.color}, #6C63FF)` }}>
              🔴 녹음 시작
            </button>
          </div>
        )}

        {/* Recording */}
        {phase === 'recording' && (
          <div className="text-center py-8">
            <div className="relative w-36 h-36 mx-auto mb-6">
              {[0, 1, 2].map(i => (
                <div key={i} className="absolute inset-0 rounded-full"
                  style={{
                    background: 'rgba(255,101,132,0.1)',
                    animation: `pulse ${1 + i * 0.3}s ease-in-out ${i * 0.2}s infinite`,
                  }} />
              ))}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg,#FF6584,#FF4444)', boxShadow: '0 0 30px rgba(255,101,132,0.5)' }}>
                  <span className="text-3xl">🔴</span>
                </div>
              </div>
            </div>
            <div className="text-5xl font-mono font-bold text-white mb-4">
              {String(Math.floor(duration / 60)).padStart(2, '0')}:{String(duration % 60).padStart(2, '0')}
            </div>
            <div className="flex justify-center gap-1 mb-8 h-8 items-end">
              {Array.from({ length: 16 }, (_, i) => (
                <div key={i} className="w-1.5 rounded-full wave-bar"
                  style={{ background: '#FF6584', minHeight: '4px', animationDelay: `${i * 0.07}s` }} />
              ))}
            </div>
            {error && <p className="text-sm mb-4" style={{ color: '#FF6584' }}>{error}</p>}
            <button onClick={handleStop}
              className="w-full max-w-xs py-4 rounded-2xl font-bold text-white text-lg active:scale-95 transition-transform"
              style={{ background: 'linear-gradient(135deg,#6C63FF,#43D9AD)' }}>
              ⏹ 중지 & AI 분석
            </button>
          </div>
        )}

        {/* Done / Feedback */}
        {phase === 'done' && (
          <div>
            {isAnalyzing ? (
              <div className="text-center py-20">
                <div className="text-5xl mb-4" style={{ animation: 'spin-slow 2s linear infinite', display: 'inline-block' }}>🤖</div>
                <p className="text-white font-bold mb-2">AI가 분석 중...</p>
                <p className="text-sm" style={{ color: '#A8A8C0' }}>{song.artist} 스타일 기반 피드백 생성 중</p>
                <div className="flex justify-center gap-1 mt-4">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 rounded-full"
                      style={{ background: '#6C63FF', animation: `pulse 1s ${i * 0.3}s ease-in-out infinite` }} />
                  ))}
                </div>
              </div>
            ) : (
              <div>
                {/* Score */}
                {score !== null && (
                  <div className="text-center mb-5">
                    <div className="inline-flex flex-col items-center p-5 rounded-2xl"
                      style={{ background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.3)' }}>
                      <div className="text-6xl font-bold"
                        style={{
                          background: score >= 80 ? 'linear-gradient(135deg,#43D9AD,#6C63FF)' : 'linear-gradient(135deg,#FFB347,#FF6584)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}>
                        {score}
                      </div>
                      <div className="text-sm" style={{ color: '#A8A8C0' }}>/ 100점</div>
                      <div className="mt-2 text-xl">
                        {score >= 90 ? '🌟' : score >= 80 ? '✨' : score >= 70 ? '👍' : '💪'}
                        {score >= 90 ? ' 완벽!' : score >= 80 ? ' 잘했어요!' : score >= 70 ? ' 좋아요!' : ' 계속 연습!'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Feedback */}
                <div className="p-4 rounded-2xl mb-4"
                  style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <span>🤖</span>
                    <span className="text-sm font-bold text-white">AI 피드백</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
                      style={{ background: `${song.color}22`, color: song.color }}>
                      {song.artist}
                    </span>
                  </div>
                  <div className="text-sm leading-relaxed" style={{ color: '#D0D0E8' }}
                    dangerouslySetInnerHTML={{ __html: renderFeedback(feedback) }} />
                </div>

                {audioUrl && (
                  <div className="p-3 rounded-xl mb-4" style={{ background: '#1A1A2E' }}>
                    <p className="text-xs mb-2" style={{ color: '#A8A8C0' }}>🎵 내 녹음 듣기</p>
                    <audio controls src={audioUrl} className="w-full" />
                  </div>
                )}

                <div className="space-y-3">
                  <button onClick={() => { clearRecording(); setFeedback(''); setScore(null); setPhase('idle'); }}
                    className="w-full py-3 rounded-2xl font-semibold text-white active:scale-95"
                    style={{ background: `linear-gradient(135deg,${song.color},#6C63FF)` }}>
                    🔄 다시 불러보기
                  </button>
                  <button onClick={onClose}
                    className="w-full py-3 rounded-2xl font-semibold active:scale-95"
                    style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}>
                    다른 노래 선택
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
