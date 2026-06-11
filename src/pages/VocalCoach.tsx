import { useState } from 'react';
import type { Module } from '../types';
import WarmupSection from '../components/vocal/WarmupSection';
import { warmupExercises } from '../data/warmupExercises';
import { practiceExercises } from '../data/practiceExercises';
import { cooldownExercises } from '../data/cooldownExercises';

interface VocalCoachProps {
  onNavigate: (module: Module) => void;
}

type StageId = 1 | 2 | 3;

const STAGES = [
  {
    id: 1 as StageId,
    icon: '🌡️',
    title: '성대 워밍업',
    desc: '발성 전 성대 준비 · 혈액순환',
    tag: '필수 먼저',
    tagColor: '#43D9AD',
    color: '#43D9AD',
    exercises: warmupExercises,
    sectionTitle: '성대 워밍업',
    sectionSub: '발성 전 5분 워밍업으로 성대결절을 예방하세요',
    doneMsg: '워밍업 완료!',
    doneSub: '이제 실전 발성 훈련으로 이동하세요',
  },
  {
    id: 2 as StageId,
    icon: '🎙️',
    title: '실전 배발성 훈련',
    desc: '코치·강사를 위한 성대결절 예방 발성',
    tag: '핵심',
    tagColor: '#6C63FF',
    color: '#6C63FF',
    exercises: practiceExercises,
    sectionTitle: '실전 배발성 훈련',
    sectionSub: '목이 아닌 배에서 소리를 내세요. 코치·선생님 필수 훈련',
    doneMsg: '배발성 훈련 완료!',
    doneSub: '마무리 회복 운동으로 오늘 사용한 성대를 돌봐주세요',
  },
  {
    id: 3 as StageId,
    icon: '🧘',
    title: '마무리 & 성대 회복',
    desc: '코칭 후 성대 쿨다운 · 결절 예방',
    tag: '마무리',
    tagColor: '#C084FC',
    color: '#C084FC',
    exercises: cooldownExercises,
    sectionTitle: '마무리 & 성대 회복',
    sectionSub: '오늘 수고한 성대를 충분히 쉬게 해주세요',
    doneMsg: '오늘 훈련 완료!',
    doneSub: '성대를 잘 돌봐주셨어요 💜 내일도 건강한 목소리로!',
  },
];

export default function VocalCoach({ onNavigate }: VocalCoachProps) {
  const [activeStage, setActiveStage] = useState<StageId | null>(null);
  const [completedStages, setCompletedStages] = useState<Set<StageId>>(new Set());

  const currentStage = STAGES.find((s) => s.id === activeStage);

  const handleStageComplete = (stageId: StageId) => {
    setCompletedStages((prev) => new Set([...prev, stageId]));
    const next = (stageId + 1) as StageId;
    if (next <= 3) setActiveStage(next);
    else setActiveStage(null);
  };

  // ── Stage Exercise View ──────────────────────────────────────────
  if (activeStage && currentStage) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>
        <div className="glass px-4 pt-10 pb-3 flex-shrink-0 flex items-center gap-3">
          <button onClick={() => setActiveStage(null)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
          <div className="flex-1">
            <h1 className="font-bold text-white text-base">
              {currentStage.icon} {currentStage.title}
            </h1>
            <div className="flex gap-1 mt-1">
              {STAGES.map((s) => (
                <div key={s.id} className="h-1 rounded-full transition-all"
                  style={{
                    width: s.id === activeStage ? '24px' : '8px',
                    background: completedStages.has(s.id) ? s.color : s.id === activeStage ? s.color : 'rgba(255,255,255,0.15)',
                    opacity: s.id === activeStage ? 1 : 0.6,
                  }} />
              ))}
            </div>
          </div>
          <span className="text-xs px-2 py-1 rounded-full"
            style={{ background: `${currentStage.color}22`, color: currentStage.color }}>
            {currentStage.id}/3단계
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          <WarmupSection
            exercises={currentStage.exercises}
            title={currentStage.sectionTitle}
            subtitle={currentStage.sectionSub}
            completionMessage={currentStage.doneMsg}
            completionSub={currentStage.doneSub}
            onComplete={() => handleStageComplete(activeStage)}
          />
        </div>
      </div>
    );
  }

  // ── Stage Selector ───────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>
      <div className="glass px-4 pt-10 pb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate('home')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
          <div>
            <h1 className="font-bold text-white text-lg">🎤 Voxy Vocal</h1>
            <p className="text-xs" style={{ color: '#A8A8C0' }}>성대 보호 · 발성 트레이닝</p>
          </div>
          {completedStages.size > 0 && (
            <span className="ml-auto text-xs px-2 py-1 rounded-full"
              style={{ background: 'rgba(67,217,173,0.15)', color: '#43D9AD' }}>
              {completedStages.size}/3 완료
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 px-4 py-4 space-y-4">
        {/* 대상 안내 */}
        <div className="p-4 rounded-2xl flex items-start gap-3"
          style={{ background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)' }}>
          <span className="text-xl flex-shrink-0">🩺</span>
          <div>
            <p className="text-sm font-bold text-white mb-0.5">성대결절 예방 3단계 프로그램</p>
            <p className="text-xs leading-relaxed" style={{ color: '#A8A8C0' }}>
              코치·선생님·강사처럼 목소리를 많이 사용하는 분을 위한 훈련입니다. 순서대로 진행하면 더 효과적입니다.
            </p>
          </div>
        </div>

        {/* Stage Cards */}
        {STAGES.map((stage, idx) => {
          const isDone = completedStages.has(stage.id);
          const isNext = !isDone && (idx === 0 || completedStages.has(STAGES[idx - 1].id as StageId));

          return (
            <button key={stage.id}
              onClick={() => setActiveStage(stage.id)}
              className="w-full p-5 rounded-2xl text-left active:scale-98 transition-transform"
              style={{
                background: isDone ? `${stage.color}15` : '#1A1A2E',
                border: `1.5px solid ${isDone ? stage.color + '60' : isNext ? stage.color + '40' : 'rgba(255,255,255,0.08)'}`,
              }}>
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{ background: `${stage.color}20` }}>
                  {isDone ? '✅' : stage.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-bold text-white">{stage.title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ background: `${stage.tagColor}20`, color: stage.tagColor }}>
                      {isDone ? '완료 ✓' : stage.tag}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: '#A8A8C0' }}>{stage.desc}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex gap-1">
                      {stage.exercises.map((_, i) => (
                        <div key={i} className="w-2 h-2 rounded-full"
                          style={{ background: `${stage.color}40` }} />
                      ))}
                    </div>
                    <span className="text-xs" style={{ color: stage.color }}>
                      {stage.exercises.length}개 운동
                    </span>
                  </div>
                </div>
                <span className="text-lg flex-shrink-0 self-center"
                  style={{ color: isNext ? stage.color : '#444' }}>›</span>
              </div>
              {isNext && !isDone && (
                <div className="mt-3 pt-3 border-t"
                  style={{ borderColor: `${stage.color}20` }}>
                  <span className="text-xs" style={{ color: stage.color }}>
                    {idx === 0 ? '▶ 여기서 시작하세요' : '▶ 이전 단계 완료 후 진행하세요'}
                  </span>
                </div>
              )}
            </button>
          );
        })}

        {/* 전체 완료 */}
        {completedStages.size === 3 && (
          <div className="p-4 rounded-2xl text-center"
            style={{ background: 'rgba(67,217,173,0.1)', border: '1px solid rgba(67,217,173,0.3)' }}>
            <p className="text-2xl mb-1">🌟</p>
            <p className="font-bold text-white">오늘 훈련 모두 완료!</p>
            <p className="text-xs mt-1" style={{ color: '#43D9AD' }}>꾸준히 하면 성대결절을 예방할 수 있어요</p>
            <button onClick={() => setCompletedStages(new Set())}
              className="mt-3 text-xs px-4 py-2 rounded-full"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}>
              🔄 처음부터 다시
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
