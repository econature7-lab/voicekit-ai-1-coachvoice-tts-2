import { useState, useEffect } from 'react';
import type { Module } from '../types';
import { coachPhrases, categories } from '../data/coachPhrases';
import { useTTS } from '../hooks/useTTS';
import { useRecorder } from '../hooks/useRecorder';

interface CoachVoiceProps {
  onNavigate: (module: Module) => void;
}

const VOICE_NOTE: Record<string, string> = {
  '기본': '배에서 힘을 끌어올려 크고 또렷하게 외치세요',
  '공격': '공격적인 에너지로! 배에서 터뜨리듯 소리치세요',
  '방어': '단호하고 확신에 찬 목소리로 강하게 외치세요',
  '교정': '부드럽지만 명확하게, 선수에게 전달되도록',
  '격려': '따뜻하지만 힘차게! 에너지를 그대로 전달하세요',
  '전술': '침착하고 명확하게, 빠르고 정확하게',
};

const CAT_COLOR: Record<string, string> = {
  '전체': '#6C63FF', '기본': '#6C63FF', '공격': '#FF6584',
  '방어': '#43D9AD', '교정': '#FFB347', '격려': '#FFD700', '전술': '#C084FC',
};

type DrillStep = 'ready' | 'demo' | 'record' | 'feedback';

const VOICE_STORAGE_KEY = 'voxy_coach_voice_uri';

async function getAIFeedback(phrase: string, category: string, duration: number): Promise<string> {
  const apiKey = import.meta.env.VITE_CLAUDE_API_KEY;
  const prompt = `당신은 펜싱 코치 발성 트레이너입니다.
코치가 "${phrase}" 구호를 ${duration}초간 외쳤습니다. (카테고리: ${category})

발성 개선 피드백을 딱 3줄로 주세요:
1. 호흡/배에서 소리 내기
2. 발음/전달력
3. 에너지/강도

각 항목 한 줄씩, 구체적이고 실용적으로. 마지막에 점수: XX (100점 만점)`;

  try {
    if (!apiKey) throw new Error('no key');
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
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    return data.content?.[0]?.text ?? '';
  } catch {
    return `1. 배 근육을 사용해 소리를 밀어내듯 외치세요. 횡격막이 핵심입니다.\n2. 마지막 음절을 또렷하게 끊어주면 전달력이 올라갑니다.\n3. 더 강하게! 시합장 끝까지 들릴 정도의 에너지로 외치세요.\n\n점수: 72`;
  }
}

export default function CoachVoice({ onNavigate }: CoachVoiceProps) {
  const { speakShout, stop, isSpeaking, voices, loadVoices } = useTTS();
  const { isRecording, audioUrl, duration, error, startRecording, stopRecording, clearRecording } = useRecorder();

  const [category, setCategory] = useState('전체');
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState<DrillStep>('ready');
  const [isFlashing, setIsFlashing] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');

  useEffect(() => {
    const saved = localStorage.getItem(VOICE_STORAGE_KEY) ?? '';
    setSelectedVoiceURI(saved);
    if ('speechSynthesis' in window) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [loadVoices]);

  const filtered = category === '전체' ? coachPhrases : coachPhrases.filter(p => p.category === category);
  const phrase = filtered[idx] ?? filtered[0];
  const color = phrase ? CAT_COLOR[phrase.category] ?? '#6C63FF' : '#6C63FF';
  const voiceNote = phrase ? VOICE_NOTE[phrase.category] ?? VOICE_NOTE['기본'] : '';

  // 현재 선택된 목소리 표시 이름
  const selectedVoice = voices.find(v => v.voiceURI === selectedVoiceURI);
  const selectedVoiceName = selectedVoice?.name ?? '기본 (자동 선택)';

  const handleSelectVoice = (uri: string) => {
    setSelectedVoiceURI(uri);
    localStorage.setItem(VOICE_STORAGE_KEY, uri);
    // 바로 테스트
    speakShout('준비', uri);
  };

  const goTo = (newIdx: number) => {
    stop();
    clearRecording();
    setFeedback('');
    setScore(null);
    setStep('ready');
    setIdx(((newIdx % filtered.length) + filtered.length) % filtered.length);
  };

  const handleChangeCategory = (cat: string) => {
    setCategory(cat);
    setIdx(0);
    stop();
    clearRecording();
    setFeedback('');
    setScore(null);
    setStep('ready');
  };

  const handleDemo = () => {
    stop();
    setStep('demo');
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 250);
    setTimeout(() => setIsFlashing(true), 400);
    setTimeout(() => setIsFlashing(false), 700);
    speakShout(phrase.label, selectedVoiceURI || undefined);
  };

  const handleRecord = async () => {
    stop();
    setStep('record');
    clearRecording();
    setFeedback('');
    setScore(null);
    await startRecording();
  };

  const handleStopRecord = async () => {
    stopRecording();
    setIsAnalyzing(true);
    setStep('feedback');
    const fb = await getAIFeedback(phrase.text, phrase.category, duration);
    setFeedback(fb);
    const m = fb.match(/점수[:\s]*(\d+)/);
    if (m) setScore(parseInt(m[1]));
    setIsAnalyzing(false);
  };

  if (!phrase) return null;

  // 목소리 패널 — 한국어 우선, 그 다음 기타
  const koreanVoices = voices.filter(v => v.lang.startsWith('ko'));
  const otherVoices = voices.filter(v => !v.lang.startsWith('ko'));

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>

      {/* 목소리 설정 오버레이 */}
      {showVoiceSettings && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={() => setShowVoiceSettings(false)}>
          <div className="rounded-t-3xl p-5 max-h-[75vh] overflow-y-auto"
            style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)' }}
            onClick={e => e.stopPropagation()}>

            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-white text-base">🎙️ 코치 목소리 선택</h3>
              <button onClick={() => setShowVoiceSettings(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#A8A8C0' }}>✕</button>
            </div>

            <p className="text-xs mb-3" style={{ color: '#A8A8C0' }}>
              탭하면 바로 "준비!" 테스트 재생됩니다.
            </p>

            {/* 자동 선택 옵션 */}
            <button onClick={() => handleSelectVoice('')}
              className="w-full p-3 rounded-xl mb-2 text-left flex items-center gap-3"
              style={{
                background: !selectedVoiceURI ? 'rgba(108,99,255,0.2)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${!selectedVoiceURI ? '#6C63FF60' : 'transparent'}`,
              }}>
              <span className="text-lg">🤖</span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">자동 선택</p>
                <p className="text-xs" style={{ color: '#A8A8C0' }}>기기에서 최적 한국어 목소리</p>
              </div>
              {!selectedVoiceURI && <span style={{ color: '#6C63FF' }}>✓</span>}
            </button>

            {/* 한국어 목소리 */}
            {koreanVoices.length > 0 && (
              <>
                <p className="text-xs font-semibold mt-3 mb-2" style={{ color: '#43D9AD' }}>
                  🇰🇷 한국어 목소리 ({koreanVoices.length}개)
                </p>
                <div className="space-y-2">
                  {koreanVoices.map(v => (
                    <button key={v.voiceURI}
                      onClick={() => handleSelectVoice(v.voiceURI)}
                      className="w-full p-3 rounded-xl text-left flex items-center gap-3"
                      style={{
                        background: selectedVoiceURI === v.voiceURI ? 'rgba(67,217,173,0.15)' : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${selectedVoiceURI === v.voiceURI ? '#43D9AD50' : 'rgba(255,255,255,0.06)'}`,
                      }}>
                      <span className="text-lg">
                        {/male|남|man/i.test(v.name) ? '👨' : /female|여|woman/i.test(v.name) ? '👩' : '🎙️'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{v.name}</p>
                        <p className="text-xs" style={{ color: '#A8A8C0' }}>{v.lang}</p>
                      </div>
                      {selectedVoiceURI === v.voiceURI && <span style={{ color: '#43D9AD' }}>✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* 기타 목소리 (접힘) */}
            {otherVoices.length > 0 && (
              <>
                <p className="text-xs font-semibold mt-4 mb-2" style={{ color: '#A8A8C0' }}>
                  기타 ({otherVoices.length}개)
                </p>
                <div className="space-y-1.5">
                  {otherVoices.slice(0, 8).map(v => (
                    <button key={v.voiceURI}
                      onClick={() => handleSelectVoice(v.voiceURI)}
                      className="w-full p-2.5 rounded-xl text-left flex items-center gap-3"
                      style={{
                        background: selectedVoiceURI === v.voiceURI ? 'rgba(108,99,255,0.15)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${selectedVoiceURI === v.voiceURI ? '#6C63FF50' : 'transparent'}`,
                      }}>
                      <span className="text-base">🔊</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white truncate">{v.name}</p>
                        <p className="text-xs" style={{ color: '#666' }}>{v.lang}</p>
                      </div>
                      {selectedVoiceURI === v.voiceURI && <span className="text-xs" style={{ color: '#6C63FF' }}>✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}

            {voices.length === 0 && (
              <p className="text-center py-6 text-sm" style={{ color: '#A8A8C0' }}>
                목소리를 불러오는 중...
              </p>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="glass px-4 pt-10 pb-3 flex-shrink-0">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => onNavigate('home')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-white text-lg">⚔️ Voxy Coach</h1>
            <p className="text-xs truncate" style={{ color: '#A8A8C0' }}>🎙️ {selectedVoiceName}</p>
          </div>
          {/* 목소리 설정 버튼 */}
          <button onClick={() => { loadVoices(); setShowVoiceSettings(true); }}
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <span className="text-base">⚙️</span>
          </button>
          <span className="text-xs px-2 py-1 rounded-full flex-shrink-0"
            style={{ background: `${color}22`, color }}>
            {idx + 1}/{filtered.length}
          </span>
        </div>

        {/* Category tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {categories.map(cat => (
            <button key={cat} onClick={() => handleChangeCategory(cat)}
              className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all"
              style={{
                background: category === cat ? CAT_COLOR[cat] : 'rgba(255,255,255,0.07)',
                color: category === cat ? 'white' : '#A8A8C0',
              }}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Drill Card */}
      <div className="flex-1 flex flex-col px-4 py-4 gap-4">

        {/* BIG phrase card */}
        <div className="rounded-3xl p-6 flex flex-col items-center justify-center text-center transition-all"
          style={{
            background: isFlashing ? `${color}40` : `${color}12`,
            border: `2px solid ${color}${isFlashing ? 'CC' : '30'}`,
            boxShadow: isFlashing ? `0 0 40px ${color}60` : 'none',
            minHeight: '200px',
            transition: 'all 0.15s ease',
          }}>
          <div className="text-4xl mb-3">{phrase.icon}</div>
          <div className="font-black leading-none mb-3"
            style={{
              fontSize: phrase.label.length <= 4 ? '64px' : phrase.label.length <= 8 ? '48px' : '36px',
              color: '#FFFFFF',
              textShadow: `0 0 30px ${color}80`,
              letterSpacing: '-0.02em',
            }}>
            {phrase.label}
          </div>
          <p className="text-sm leading-relaxed" style={{ color: '#A8A8C0', maxWidth: '280px' }}>
            {phrase.text}
          </p>
        </div>

        {/* Voice coaching note */}
        <div className="px-4 py-3 rounded-2xl flex items-start gap-2"
          style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
          <span className="text-base flex-shrink-0">🎙️</span>
          <div>
            <p className="text-xs font-semibold mb-0.5" style={{ color }}>발성 포인트</p>
            <p className="text-sm" style={{ color: '#D0D0E8' }}>{voiceNote}</p>
          </div>
        </div>

        {/* Controls */}
        {step !== 'feedback' && (
          <div className="space-y-2.5">
            <button onClick={handleDemo} disabled={isRecording}
              className="w-full py-4 rounded-2xl font-bold text-white text-base active:scale-95 transition-transform flex items-center justify-center gap-3"
              style={{
                background: isSpeaking ? `linear-gradient(135deg,${color},#6C63FF)` : `${color}22`,
                border: `1.5px solid ${color}60`,
                color: isSpeaking ? 'white' : color,
              }}>
              {isSpeaking ? (
                <>
                  <span className="flex gap-0.5">
                    {[0,1,2,3].map(i => (
                      <span key={i} className="wave-bar inline-block w-1 h-4 rounded-full"
                        style={{ background: 'white', animationDelay: `${i*0.08}s` }} />
                    ))}
                  </span>
                  코치 외치는 중...
                </>
              ) : (
                <>🔊 코치 시범 듣기</>
              )}
            </button>

            {!isRecording ? (
              <button onClick={handleRecord}
                className="w-full py-4 rounded-2xl font-bold text-white text-base active:scale-95 transition-transform"
                style={{ background: 'linear-gradient(135deg,#FF6584,#FF4444)', boxShadow: '0 6px 24px rgba(255,101,132,0.4)' }}>
                🔴 따라 외치고 녹음
              </button>
            ) : (
              <div>
                <div className="flex justify-center gap-1 mb-2 h-6 items-end">
                  {Array.from({ length: 14 }, (_, i) => (
                    <div key={i} className="w-1.5 rounded-full wave-bar"
                      style={{ background: '#FF6584', minHeight: '3px', animationDelay: `${i*0.07}s` }} />
                  ))}
                </div>
                <div className="text-center text-3xl font-mono font-bold text-white mb-2">
                  {String(Math.floor(duration/60)).padStart(2,'0')}:{String(duration%60).padStart(2,'0')}
                </div>
                {error && <p className="text-xs text-center mb-2" style={{ color: '#FF6584' }}>{error}</p>}
                <button onClick={handleStopRecord}
                  className="w-full py-4 rounded-2xl font-bold text-white active:scale-95"
                  style={{ background: 'linear-gradient(135deg,#6C63FF,#43D9AD)' }}>
                  ⏹ 중지 & AI 피드백
                </button>
              </div>
            )}
          </div>
        )}

        {/* Feedback panel */}
        {step === 'feedback' && (
          <div className="space-y-3">
            {isAnalyzing ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">🤖</div>
                <p className="text-white font-bold">AI 분석 중...</p>
              </div>
            ) : (
              <>
                {score !== null && (
                  <div className="text-center py-3">
                    <span className="text-5xl font-black"
                      style={{
                        background: score >= 80 ? 'linear-gradient(135deg,#43D9AD,#6C63FF)' : 'linear-gradient(135deg,#FFB347,#FF6584)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                      }}>{score}점</span>
                    <span className="text-2xl ml-2">
                      {score >= 90 ? '🌟' : score >= 80 ? '✨' : score >= 70 ? '👍' : '💪'}
                    </span>
                  </div>
                )}
                <div className="p-4 rounded-2xl"
                  style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p className="text-xs font-bold mb-2" style={{ color }}>🤖 AI 발성 피드백</p>
                  <div className="text-sm leading-relaxed" style={{ color: '#D0D0E8' }}
                    dangerouslySetInnerHTML={{
                      __html: feedback
                        .replace(/\*\*(.*?)\*\*/g, '<strong style="color:white">$1</strong>')
                        .replace(/\n/g, '<br>')
                    }} />
                </div>
                {audioUrl && (
                  <div className="p-3 rounded-xl" style={{ background: '#1A1A2E' }}>
                    <p className="text-xs mb-1.5" style={{ color: '#A8A8C0' }}>🎵 내 녹음</p>
                    <audio controls src={audioUrl} className="w-full" />
                  </div>
                )}
              </>
            )}
            <div className="flex gap-2">
              <button onClick={() => { clearRecording(); setFeedback(''); setScore(null); setStep('ready'); }}
                className="flex-1 py-3 rounded-2xl font-semibold text-white active:scale-95"
                style={{ background: `linear-gradient(135deg,${color},#6C63FF)` }}>
                🔄 다시 외치기
              </button>
              <button onClick={() => goTo(idx + 1)}
                className="flex-1 py-3 rounded-2xl font-semibold active:scale-95"
                style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}>
                다음 구호 →
              </button>
            </div>
          </div>
        )}

        {step !== 'feedback' && (
          <div className="flex gap-2 mt-auto">
            <button onClick={() => goTo(idx - 1)}
              className="flex-1 py-2.5 rounded-2xl text-sm active:scale-95"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#A8A8C0' }}>
              ← 이전
            </button>
            <button onClick={() => goTo(idx + 1)}
              className="flex-1 py-2.5 rounded-2xl text-sm active:scale-95"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#A8A8C0' }}>
              다음 →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
