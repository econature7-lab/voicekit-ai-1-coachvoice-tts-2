import { useState, useEffect, useRef } from 'react';
import { warmupExercises } from '../../data/warmupExercises';
import type { WarmupExercise } from '../../types';
import { useTTS } from '../../hooks/useTTS';

interface Props {
  exercises?: WarmupExercise[];
  title?: string;
  subtitle?: string;
  completionMessage?: string;
  completionSub?: string;
  onComplete?: () => void;
  voiceURI?: string;
}

const LEVEL_COLOR: Record<string, string> = {
  '준비': '#43D9AD',
  '기본': '#FFB347',
  '심화': '#C084FC',
};

export default function WarmupSection({
  exercises = warmupExercises,
  title = '성대 보호 워밍업',
  subtitle = '발성 전 반드시 워밍업을 해주세요',
  completionMessage = '완료!',
  completionSub = '다음 단계로 이동하세요',
  onComplete,
  voiceURI,
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const { speak, stop, isSpeaking } = useTTS();
  const spokenStepRef = useRef(-1);

  const activeEx: WarmupExercise | undefined = exercises.find((e) => e.id === activeId);

  const startExercise = (ex: WarmupExercise) => {
    stop();
    spokenStepRef.current = -1;
    setActiveId(ex.id);
    setTimeLeft(ex.duration);
    setCurrentStepIdx(0);
  };

  const stopExercise = () => {
    stop();
    setActiveId(null);
    setTimeLeft(0);
    setCurrentStepIdx(0);
  };

  useEffect(() => {
    if (!activeId || timeLeft <= 0) return;
    const timer = setTimeout(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setCompleted((prev) => new Set([...prev, activeId]));
          setActiveId(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeId, timeLeft]);

  useEffect(() => {
    if (!activeEx) return;
    const stepDuration = activeEx.duration / activeEx.steps.length;
    const elapsed = activeEx.duration - timeLeft;
    const idx = Math.min(Math.floor(elapsed / stepDuration), activeEx.steps.length - 1);
    setCurrentStepIdx(idx);
    if (idx !== spokenStepRef.current) {
      spokenStepRef.current = idx;
      stop();
      setTimeout(() => speak(activeEx.steps[idx], { voiceURI, rate: 0.88, pitch: 1.0, volume: 1.0 }), 300);
    }
  }, [timeLeft, activeEx]);

  const allDone = completed.size === exercises.length && !activeId;

  return (
    <div className="px-4 pb-8">
      {/* Header */}
      <div className="text-center mb-5 pt-2">
        <h2 className="text-lg font-bold text-white">{title}</h2>
        <p className="text-sm mt-1" style={{ color: '#A8A8C0' }}>{subtitle}</p>
        <div className="flex gap-1.5 justify-center mt-3">
          {exercises.map((ex) => (
            <div key={ex.id} className="h-1.5 rounded-full transition-all"
              style={{
                background: completed.has(ex.id) ? '#43D9AD' : 'rgba(255,255,255,0.15)',
                width: completed.has(ex.id) ? '24px' : '10px',
              }} />
          ))}
        </div>
        {completed.size > 0 && (
          <p className="text-xs mt-2" style={{ color: '#43D9AD' }}>
            {completed.size}/{exercises.length} 완료 🎉
          </p>
        )}
      </div>

      {/* Active Exercise */}
      {activeEx && (
        <div className="mb-4 p-5 rounded-2xl"
          style={{ background: `${activeEx.color}12`, border: `1.5px solid ${activeEx.color}40` }}>
          <div className="flex justify-center mb-4">
            <div className="relative w-28 h-28">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                <circle cx="50" cy="50" r="44" fill="none"
                  stroke={activeEx.color} strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 44}`}
                  strokeDashoffset={`${2 * Math.PI * 44 * (1 - timeLeft / activeEx.duration)}`}
                  style={{ transition: 'stroke-dashoffset 1s linear' }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-white">{timeLeft}</span>
                <span className="text-xs" style={{ color: '#A8A8C0' }}>초</span>
              </div>
            </div>
          </div>

          <div className="text-center mb-4">
            <span className="text-2xl mr-2">{activeEx.icon}</span>
            <span className="text-lg font-bold text-white">{activeEx.name}</span>
            <p className="text-sm mt-1" style={{ color: '#A8A8C0' }}>{activeEx.subtitle}</p>
          </div>

          <div className="space-y-2 mb-4">
            {activeEx.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl transition-all"
                style={{
                  background: i === currentStepIdx ? `${activeEx.color}22` : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${i === currentStepIdx ? activeEx.color + '50' : 'transparent'}`,
                  opacity: i < currentStepIdx ? 0.45 : 1,
                }}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{
                    background: i <= currentStepIdx ? activeEx.color : 'rgba(255,255,255,0.1)',
                    color: i <= currentStepIdx ? '#0F0F1A' : '#A8A8C0',
                  }}>
                  {i < currentStepIdx ? '✓' : i + 1}
                </div>
                <p className="text-sm leading-relaxed"
                  style={{ color: i === currentStepIdx ? '#FFFFFF' : '#A8A8C0' }}>
                  {step}
                </p>
              </div>
            ))}
          </div>

          <button onClick={() => (isSpeaking ? stop() : speak(activeEx.steps[currentStepIdx], { voiceURI, rate: 0.88, pitch: 1.0, volume: 1.0 }))}
            className="w-full py-2.5 rounded-xl text-sm font-medium mb-3 transition-all"
            style={{
              background: isSpeaking ? 'rgba(67,217,173,0.2)' : 'rgba(255,255,255,0.08)',
              color: isSpeaking ? '#43D9AD' : '#D0D0E8',
              border: `1px solid ${isSpeaking ? '#43D9AD40' : 'rgba(255,255,255,0.1)'}`,
            }}>
            {isSpeaking ? '🔊 재생 중... (탭하면 중지)' : '🔁 현재 단계 다시 듣기'}
          </button>

          <div className="p-3 rounded-xl text-xs mb-3"
            style={{ background: 'rgba(255,255,255,0.05)', color: '#A8A8C0' }}>
            💡 {activeEx.tip}
          </div>

          <button onClick={stopExercise} className="w-full py-3 rounded-xl text-sm font-medium"
            style={{ background: 'rgba(255,101,132,0.15)', color: '#FF6584' }}>
            ✕ 중단하기
          </button>
        </div>
      )}

      {/* Exercise List */}
      {!activeId && !allDone && (
        <div className="space-y-3">
          {exercises.map((ex) => {
            const isDone = completed.has(ex.id);
            return (
              <button key={ex.id} onClick={() => startExercise(ex)}
                className="w-full p-4 rounded-2xl text-left flex items-center gap-4 transition-transform active:scale-98"
                style={{
                  background: isDone ? `${ex.color}15` : '#1A1A2E',
                  border: `1px solid ${isDone ? ex.color + '60' : 'rgba(255,255,255,0.08)'}`,
                }}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{ background: `${ex.color}20` }}>
                  {isDone ? '✅' : ex.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold text-white text-sm">{ex.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: `${LEVEL_COLOR[ex.level]}22`, color: LEVEL_COLOR[ex.level] }}>
                      {ex.level}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: '#A8A8C0' }}>{ex.subtitle}</p>
                </div>
                <div className="text-sm font-medium flex-shrink-0" style={{ color: ex.color }}>
                  {ex.duration}초
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* All done */}
      {allDone && (
        <div className="mt-4 p-5 rounded-2xl text-center"
          style={{ background: 'rgba(67,217,173,0.1)', border: '1px solid rgba(67,217,173,0.3)' }}>
          <p className="text-3xl mb-2">🎉</p>
          <p className="font-bold text-white text-lg">{completionMessage}</p>
          <p className="text-sm mt-1 mb-4" style={{ color: '#A8A8C0' }}>{completionSub}</p>
          {onComplete && (
            <button onClick={onComplete}
              className="px-6 py-3 rounded-2xl font-bold text-white text-sm active:scale-95"
              style={{ background: 'linear-gradient(135deg,#43D9AD,#6C63FF)' }}>
              다음 단계로 →
            </button>
          )}
          <button onClick={() => setCompleted(new Set())}
            className="block w-full mt-3 py-2.5 rounded-xl text-sm"
            style={{ color: '#A8A8C0' }}>
            🔄 다시 하기
          </button>
        </div>
      )}
    </div>
  );
}
