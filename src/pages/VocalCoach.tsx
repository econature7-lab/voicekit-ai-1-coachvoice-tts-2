import { useState, useEffect, useCallback } from 'react';
import type { Module } from '../types';
import WarmupSection from '../components/vocal/WarmupSection';
import { useTTS } from '../hooks/useTTS';
import { warmupExercises } from '../data/warmupExercises';
import { practiceExercises } from '../data/practiceExercises';
import { cooldownExercises } from '../data/cooldownExercises';
import {
  singerWarmupExercises,
  singerVoiceExercises,
  singerExpressionExercises,
} from '../data/singerExercises';

interface VocalCoachProps {
  onNavigate: (module: Module) => void;
}

type StageId = 1 | 2 | 3;
type ProgramId = 'protection' | 'singer';

const PROTECTION_STAGES = [
  {
    id: 1 as StageId, icon: '🌡️', title: '성대 워밍업',
    desc: '발성 전 성대 준비 · 혈액순환', tag: '필수 먼저', tagColor: '#43D9AD', color: '#43D9AD',
    exercises: warmupExercises,
    sectionTitle: '성대 워밍업', sectionSub: '발성 전 5분 워밍업으로 성대결절을 예방하세요',
    doneMsg: '워밍업 완료!', doneSub: '실전 배발성 훈련으로 이동하세요',
  },
  {
    id: 2 as StageId, icon: '🎙️', title: '실전 배발성 훈련',
    desc: '코치·강사를 위한 성대결절 예방', tag: '핵심', tagColor: '#6C63FF', color: '#6C63FF',
    exercises: practiceExercises,
    sectionTitle: '실전 배발성 훈련', sectionSub: '목이 아닌 배에서 소리를 내세요',
    doneMsg: '배발성 훈련 완료!', doneSub: '마무리 회복 운동으로 성대를 돌봐주세요',
  },
  {
    id: 3 as StageId, icon: '🧘', title: '마무리 & 성대 회복',
    desc: '코칭 후 성대 쿨다운 · 결절 예방', tag: '마무리', tagColor: '#C084FC', color: '#C084FC',
    exercises: cooldownExercises,
    sectionTitle: '마무리 & 성대 회복', sectionSub: '오늘 수고한 성대를 충분히 쉬게 해주세요',
    doneMsg: '오늘 훈련 완료!', doneSub: '성대를 잘 돌봐주셨어요 💜 내일도 건강한 목소리로!',
  },
];

const SINGER_STAGES = [
  {
    id: 1 as StageId, icon: '🎵', title: '발성 워밍업',
    desc: '공연·연습 전 성대 준비', tag: '시작', tagColor: '#FF9FB2', color: '#FF9FB2',
    exercises: singerWarmupExercises,
    sectionTitle: '발성 워밍업', sectionSub: '노래 전 반드시 5분 워밍업으로 성대를 준비하세요',
    doneMsg: '워밍업 완료!', doneSub: '음역대 & 발성 기법 훈련으로 이동하세요',
  },
  {
    id: 2 as StageId, icon: '🎭', title: '음역대 & 발성 기법',
    desc: '흉성·두성·믹스보이스·팔세토', tag: '핵심', tagColor: '#C084FC', color: '#C084FC',
    exercises: singerVoiceExercises,
    sectionTitle: '음역대 & 발성 기법', sectionSub: '흉성·두성·믹스보이스를 단계별로 연습합니다',
    doneMsg: '발성 기법 훈련 완료!', doneSub: '표현력 훈련으로 이동하세요',
  },
  {
    id: 3 as StageId, icon: '✨', title: '표현력 & 완성도',
    desc: '다이나믹·비브라토·딕션·감정 표현', tag: '완성', tagColor: '#FFD700', color: '#FFD700',
    exercises: singerExpressionExercises,
    sectionTitle: '표현력 & 완성도', sectionSub: '기술을 넘어 감동을 전달하는 발성을 완성합니다',
    doneMsg: '오늘 훈련 완료! 🌟', doneSub: '훌륭해요! 꾸준히 하면 무대가 달라집니다',
  },
];

const PROGRAMS = [
  {
    id: 'protection' as ProgramId,
    icon: '🛡️',
    title: '성대 보호 프로그램',
    subtitle: '코치 · 강사 · 선생님',
    desc: '목소리를 많이 쓰는 분들을 위한 성대결절 예방 3단계 훈련',
    color: '#43D9AD',
    stages: PROTECTION_STAGES,
  },
  {
    id: 'singer' as ProgramId,
    icon: '🎤',
    title: '발성 훈련 프로그램',
    subtitle: '가수 · 뮤지컬 배우 · 성악가',
    desc: '음역대 확장, 흉성·두성·믹스보이스, 표현력까지 완성하는 전문 발성 훈련',
    color: '#C084FC',
    stages: SINGER_STAGES,
  },
];

const VOICE_KEY = 'voxy_coach_voice_uri';

export default function VocalCoach({ onNavigate }: VocalCoachProps) {
  const [selectedProgram, setSelectedProgram] = useState<ProgramId | null>(null);
  const [activeStage, setActiveStage] = useState<StageId | null>(null);
  const [protCompleted, setProtCompleted] = useState<Set<StageId>>(new Set());
  const [singerCompleted, setSingerCompleted] = useState<Set<StageId>>(new Set());
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const { speakShout, voices, loadVoices } = useTTS();

  useEffect(() => {
    setSelectedVoiceURI(localStorage.getItem(VOICE_KEY) ?? '');
    if ('speechSynthesis' in window) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [loadVoices]);

  const handleSelectVoice = useCallback((uri: string) => {
    setSelectedVoiceURI(uri);
    localStorage.setItem(VOICE_KEY, uri);
    speakShout('안녕하세요', uri || undefined);
  }, [speakShout]);

  const program = PROGRAMS.find(p => p.id === selectedProgram);
  const stages = program?.stages ?? [];
  const completedStages = selectedProgram === 'protection' ? protCompleted : singerCompleted;
  const setCompleted = selectedProgram === 'protection' ? setProtCompleted : setSingerCompleted;

  const currentStage = stages.find(s => s.id === activeStage);

  const handleStageComplete = (stageId: StageId) => {
    setCompleted(prev => new Set([...prev, stageId]));
    const next = (stageId + 1) as StageId;
    if (next <= 3) setActiveStage(next);
    else setActiveStage(null);
  };

  // ── 목소리 설정 패널 (공통) ──────────────────────────────────────
  const koreanVoices = voices.filter(v => v.lang.startsWith('ko'));
  const otherVoices = voices.filter(v => !v.lang.startsWith('ko'));
  const VoicePanel = (
    showVoiceSettings ? (
      <div className="fixed inset-0 z-50 flex flex-col justify-end"
        style={{ background: 'rgba(0,0,0,0.7)' }}
        onClick={() => setShowVoiceSettings(false)}>
        <div className="rounded-t-3xl p-5 max-h-[75vh] overflow-y-auto"
          style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)' }}
          onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-white text-base">🎙️ 안내 목소리 선택</h3>
            <button onClick={() => setShowVoiceSettings(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#A8A8C0' }}>✕</button>
          </div>
          <p className="text-xs mb-3" style={{ color: '#A8A8C0' }}>탭하면 바로 테스트 재생됩니다. CoachVoice와 공유됩니다.</p>
          <button onClick={() => handleSelectVoice('')}
            className="w-full p-3 rounded-xl mb-2 text-left flex items-center gap-3"
            style={{
              background: !selectedVoiceURI ? 'rgba(108,99,255,0.2)' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${!selectedVoiceURI ? '#6C63FF60' : 'transparent'}`,
            }}>
            <span className="text-lg">🤖</span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">자동 선택</p>
              <p className="text-xs" style={{ color: '#A8A8C0' }}>기기 기본값</p>
            </div>
            {!selectedVoiceURI && <span style={{ color: '#6C63FF' }}>✓</span>}
          </button>
          {koreanVoices.length > 0 && (
            <p className="text-xs font-semibold mb-2 mt-3" style={{ color: '#6C63FF' }}>한국어</p>
          )}
          {koreanVoices.map(v => (
            <button key={v.voiceURI} onClick={() => handleSelectVoice(v.voiceURI)}
              className="w-full p-3 rounded-xl mb-1.5 text-left flex items-center gap-3"
              style={{
                background: selectedVoiceURI === v.voiceURI ? 'rgba(108,99,255,0.2)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${selectedVoiceURI === v.voiceURI ? '#6C63FF60' : 'transparent'}`,
              }}>
              <span className="text-lg">{/female|여|woman/i.test(v.name) ? '👩' : '👨'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{v.name}</p>
                <p className="text-xs" style={{ color: '#A8A8C0' }}>{v.lang}</p>
              </div>
              {selectedVoiceURI === v.voiceURI && <span style={{ color: '#6C63FF' }}>✓</span>}
            </button>
          ))}
          {otherVoices.length > 0 && (
            <p className="text-xs font-semibold mb-2 mt-3" style={{ color: '#A8A8C0' }}>기타 언어</p>
          )}
          {otherVoices.map(v => (
            <button key={v.voiceURI} onClick={() => handleSelectVoice(v.voiceURI)}
              className="w-full p-3 rounded-xl mb-1.5 text-left flex items-center gap-3"
              style={{
                background: selectedVoiceURI === v.voiceURI ? 'rgba(108,99,255,0.2)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${selectedVoiceURI === v.voiceURI ? '#6C63FF60' : 'transparent'}`,
              }}>
              <span className="text-lg">🌐</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{v.name}</p>
                <p className="text-xs" style={{ color: '#A8A8C0' }}>{v.lang}</p>
              </div>
              {selectedVoiceURI === v.voiceURI && <span style={{ color: '#6C63FF' }}>✓</span>}
            </button>
          ))}
        </div>
      </div>
    ) : null
  );

  // ── Stage 운동 화면 ─────────────────────────────────────────────
  if (activeStage && currentStage && program) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>
        {VoicePanel}
        <div className="glass px-4 pt-10 pb-3 flex-shrink-0 flex items-center gap-3">
          <button onClick={() => setActiveStage(null)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
          <div className="flex-1">
            <h1 className="font-bold text-white text-base">
              {currentStage.icon} {currentStage.title}
            </h1>
            <div className="flex gap-1 mt-1">
              {stages.map(s => (
                <div key={s.id} className="h-1 rounded-full transition-all"
                  style={{
                    width: s.id === activeStage ? '24px' : '8px',
                    background: completedStages.has(s.id) ? s.color
                      : s.id === activeStage ? s.color : 'rgba(255,255,255,0.15)',
                    opacity: s.id === activeStage ? 1 : 0.6,
                  }} />
              ))}
            </div>
          </div>
          <button onClick={() => setShowVoiceSettings(true)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-base"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#A8A8C0' }}>⚙️</button>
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
            voiceURI={selectedVoiceURI || undefined}
          />
        </div>
      </div>
    );
  }

  // ── Stage 선택 화면 ─────────────────────────────────────────────
  if (selectedProgram && program) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>
        <div className="glass px-4 pt-10 pb-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedProgram(null)}
              className="w-10 h-10 rounded-full flex items-center justify-center text-white"
              style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
            <div>
              <h1 className="font-bold text-white text-base">{program.icon} {program.title}</h1>
              <p className="text-xs" style={{ color: program.color }}>{program.subtitle}</p>
            </div>
            {completedStages.size > 0 && (
              <span className="ml-auto text-xs px-2 py-1 rounded-full"
                style={{ background: `${program.color}15`, color: program.color }}>
                {completedStages.size}/3 완료
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 px-4 py-4 space-y-3">
          {stages.map((stage, idx) => {
            const isDone = completedStages.has(stage.id);
            const isNext = !isDone && (idx === 0 || completedStages.has(stages[idx - 1].id as StageId));
            return (
              <button key={stage.id} onClick={() => setActiveStage(stage.id)}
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
                    <p className="text-xs" style={{ color: '#A8A8C0' }}>{stage.desc}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {stage.exercises.map((_, i) => (
                        <div key={i} className="w-2 h-2 rounded-full"
                          style={{ background: `${stage.color}40` }} />
                      ))}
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

          {completedStages.size === 3 && (
            <div className="p-4 rounded-2xl text-center"
              style={{ background: `${program.color}12`, border: `1px solid ${program.color}30` }}>
              <p className="text-2xl mb-1">🌟</p>
              <p className="font-bold text-white">오늘 훈련 모두 완료!</p>
              <button onClick={() => setCompleted(new Set())}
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

  // ── 프로그램 선택 화면 ──────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0F0F1A' }}>
      <div className="glass px-4 pt-10 pb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate('home')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white"
            style={{ background: 'rgba(255,255,255,0.1)' }}>←</button>
          <div>
            <h1 className="font-bold text-white text-lg">🎤 Voxy Vocal</h1>
            <p className="text-xs" style={{ color: '#A8A8C0' }}>프로그램을 선택하세요</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-5 space-y-4">
        {PROGRAMS.map(prog => {
          const done = prog.id === 'protection' ? protCompleted.size : singerCompleted.size;
          return (
            <button key={prog.id} onClick={() => setSelectedProgram(prog.id)}
              className="w-full p-5 rounded-2xl text-left active:scale-98 transition-transform"
              style={{
                background: '#1A1A2E',
                border: `1.5px solid ${prog.color}40`,
                boxShadow: `0 4px 20px ${prog.color}15`,
              }}>
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                  style={{ background: `${prog.color}18` }}>
                  {prog.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="font-bold text-white text-base">{prog.title}</span>
                    {done > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: `${prog.color}20`, color: prog.color }}>
                        {done}/3
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium mb-2" style={{ color: prog.color }}>
                    {prog.subtitle}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: '#A8A8C0' }}>
                    {prog.desc}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex gap-1.5">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-1.5 rounded-full"
                      style={{
                        width: '28px',
                        background: (prog.id === 'protection' ? protCompleted : singerCompleted).has(i as StageId)
                          ? prog.color : `${prog.color}25`,
                      }} />
                  ))}
                </div>
                <span className="text-sm font-semibold" style={{ color: prog.color }}>
                  시작하기 →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
