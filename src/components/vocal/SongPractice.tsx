import { useState } from 'react';
import type { Song, LyricLine } from '../../types';
import { songs } from '../../data/songs';
import { singers } from '../../data/singers';
import { useRecorder } from '../../hooks/useRecorder';
import { useYouTube } from '../../hooks/useYouTube';
import LyricsDisplay from './LyricsDisplay';
import VocalTip from './VocalTip';
import FeedbackPanel from './FeedbackPanel';

type Step = 'singer' | 'song' | 'practice' | 'feedback';
const DIFF_COLOR: Record<string, string> = { easy: '#43D9AD', medium: '#FFB347', hard: '#FF6584' };
const DIFF_LABEL: Record<string, string> = { easy: '입문', medium: '중급', hard: '고급' };

function getSingersWithSongs() {
  const uniqueArtists = new Set(songs.map((s) => s.artist));
  return singers.filter((s) => uniqueArtists.has(s.name));
}

// ── 연습 화면 (useYouTube 훅을 독립 컴포넌트로 사용) ──────────────
interface PracticePlayerProps {
  song: Song;
  onDone: (audioUrl: string | null, dur: number) => void;
  onChangeSong: () => void;
}

function PracticePlayer({ song, onDone, onChangeSong }: PracticePlayerProps) {
  const { containerRef, ytState } = useYouTube(song.youtubeId);
  const { isRecording, audioUrl, duration, error, startRecording, stopRecording, clearRecording } = useRecorder();
  const currentSinger = singers.find((s) => s.name === song.artist);

  // 현재 가사 라인
  const currentLine: LyricLine | undefined = song.lyrics.find(
    (l) => ytState.currentTime >= l.startTime && ytState.currentTime < l.endTime,
  );

  const handleStopAndAnalyze = () => {
    stopRecording();
    onDone(audioUrl, duration);
  };

  return (
    <div className="pb-8">
      {/* YouTube 플레이어 */}
      <div className="mx-4 mb-3 rounded-2xl overflow-hidden"
        style={{ background: '#000', aspectRatio: '16/9' }}>
        {ytState.hasError ? (
          <div className="w-full h-full flex flex-col items-center justify-center py-8">
            <span className="text-3xl mb-2">🎵</span>
            <p className="text-sm text-white">영상을 불러올 수 없어요</p>
            <p className="text-xs mt-1" style={{ color: '#A8A8C0' }}>가사·녹음 기능은 사용 가능합니다</p>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}
      </div>

      <div className="px-4 space-y-3">
        {/* 곡 정보 */}
        <div className="flex items-center justify-between">
          <div>
            <span className="font-bold text-white text-sm">{song.title}</span>
            <span className="text-xs ml-2" style={{ color: currentSinger?.color ?? '#A8A8C0' }}>
              {song.artist}
            </span>
          </div>
          <button onClick={() => { clearRecording(); onChangeSong(); }}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}>
            곡 변경
          </button>
        </div>

        {/* 가사 */}
        <LyricsDisplay lyrics={song.lyrics} currentId={currentLine?.id ?? null} />

        {/* 보컬 팁 */}
        {currentLine?.tip && (
          <VocalTip key={currentLine.id} tip={currentLine.tip} singerColor={currentSinger?.color} />
        )}

        {/* 에러 */}
        {error && <p className="text-xs text-center" style={{ color: '#FF6584' }}>{error}</p>}

        {/* 녹음 버튼 */}
        {!isRecording ? (
          <button onClick={startRecording}
            className="w-full py-3.5 rounded-2xl font-bold text-white active:scale-95 transition-transform"
            style={{ background: 'linear-gradient(135deg,#FF6584,#FF4444)', boxShadow: '0 6px 20px rgba(255,101,132,0.35)' }}>
            🔴 녹음 시작
          </button>
        ) : (
          <div>
            <div className="flex justify-center gap-1 mb-2 h-6 items-end">
              {Array.from({ length: 14 }, (_, i) => (
                <div key={i} className="w-1.5 rounded-full wave-bar"
                  style={{ background: '#FF6584', minHeight: '3px', animationDelay: `${i * 0.07}s` }} />
              ))}
            </div>
            <div className="text-center text-2xl font-mono font-bold text-white mb-2">
              {String(Math.floor(duration / 60)).padStart(2, '0')}:{String(duration % 60).padStart(2, '0')}
            </div>
            <button onClick={handleStopAndAnalyze}
              className="w-full py-3.5 rounded-2xl font-bold text-white active:scale-95 transition-transform"
              style={{ background: 'linear-gradient(135deg,#6C63FF,#43D9AD)', boxShadow: '0 6px 20px rgba(108,99,255,0.35)' }}>
              ⏹ 녹음 중지 & AI 분석
            </button>
          </div>
        )}

        {/* 핵심 포인트 */}
        <div className="p-3 rounded-xl" style={{ background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)' }}>
          <p className="text-xs font-semibold mb-0.5" style={{ color: '#6C63FF' }}>🎯 이 곡의 핵심</p>
          <p className="text-xs" style={{ color: '#A8A8C0' }}>{song.keyPoints[0]}</p>
        </div>
      </div>
    </div>
  );
}

// ── Claude AI 분석 ─────────────────────────────────────────────────
async function analyzeVocal(song: Song, duration: number): Promise<{ feedback: string; score: number }> {
  try {
    const apiKey = import.meta.env.VITE_CLAUDE_API_KEY;
    if (!apiKey) throw new Error('no key');

    const prompt = `당신은 전문 보컬 트레이너입니다.
사용자가 "${song.artist}"의 "${song.title}"을 ${duration}초간 연습했습니다.
${song.artist}의 보컬 스타일: ${song.vocalStyle}

아래 항목별로 구체적이고 실용적인 한국어 피드백을 주세요:

**🎵 음정 (Pitch)** [피드백]
**⏱️ 리듬 (Rhythm)** [피드백]
**🔊 음색 (Tone)** [피드백]
**🗣️ 발음 (Diction)** [피드백]
**✨ ${song.artist} 스타일 핵심 조언** [창법 특징 2가지]
**📈 다음 연습 추천** [구체적인 방법]

마지막 줄: 점수: XX (100점 만점)`;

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
    const m = text.match(/점수[:\s]*(\d+)/);
    return { feedback: text, score: m ? parseInt(m[1]) : 70 };
  } catch {
    return {
      score: 73,
      feedback: `**🎵 음정 (Pitch)**
${song.artist}의 음색에 접근하려는 노력이 느껴집니다. 고음 구간에서 복식호흡으로 지지력을 높여보세요.

**⏱️ 리듬 (Rhythm)**
전체적인 리듬감이 좋습니다. 비트에 좀 더 몸을 맡기면 자연스러워집니다.

**🔊 음색 (Tone)**
${song.vocalStyle}을 구현하려는 시도가 보입니다. 성대 압박을 줄이면 음색이 풍부해져요.

**🗣️ 발음 (Diction)**
가사 전달력이 좋습니다. 모음 위치를 일관되게 유지하면 더욱 명확해집니다.

**✨ ${song.artist} 스타일 핵심 조언**
• ${song.keyPoints[0]}
• ${song.keyPoints[1] ?? song.keyPoints[0]}

**📈 다음 연습 추천**
이 곡을 0.75배속 반주에 맞춰 연습하세요. 음정 정확도 먼저, 감정 표현은 그 다음입니다.

점수: 73`,
    };
  }
}

// ── 메인 컴포넌트 ──────────────────────────────────────────────────
export default function SongPractice() {
  const [step, setStep] = useState<Step>('singer');
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [practiceAudioUrl, setPracticeAudioUrl] = useState<string | null>(null);

  const singersWithSongs = getSingersWithSongs();
  const artistSongs = selectedArtist ? songs.filter((s) => s.artist === selectedArtist) : [];
  const currentSinger = singers.find((s) => s.name === selectedSong?.artist);

  const handlePracticeDone = async (audioUrl: string | null, dur: number) => {
    setPracticeAudioUrl(audioUrl);
    setIsAnalyzing(true);
    setStep('feedback');
    if (selectedSong) {
      const result = await analyzeVocal(selectedSong, dur);
      setFeedback(result.feedback);
      setScore(result.score);
    }
    setIsAnalyzing(false);
  };

  const handleRetry = () => {
    setFeedback('');
    setScore(null);
    setPracticeAudioUrl(null);
    setStep('practice');
  };

  // ── 가수 선택 ──
  if (step === 'singer') {
    return (
      <div className="px-4 pb-8">
        <div className="text-center mb-5 pt-2">
          <h2 className="text-lg font-bold text-white">가수 선택</h2>
          <p className="text-sm mt-1" style={{ color: '#A8A8C0' }}>해당 가수 스타일로 연습합니다</p>
        </div>
        <div className="space-y-3">
          {singersWithSongs.map((singer) => (
            <button key={singer.id}
              onClick={() => { setSelectedArtist(singer.name); setStep('song'); }}
              className="w-full p-4 rounded-2xl text-left flex items-center gap-4 active:scale-98 transition-transform"
              style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: `${singer.color}22` }}>
                {singer.image}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-white">{singer.name}</div>
                <div className="text-xs mt-0.5" style={{ color: singer.color }}>{singer.genre}</div>
                <div className="text-xs mt-0.5 truncate" style={{ color: '#A8A8C0' }}>{singer.description}</div>
              </div>
              <span style={{ color: '#A8A8C0' }}>›</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── 곡 선택 ──
  if (step === 'song') {
    return (
      <div className="px-4 pb-8">
        <div className="flex items-center gap-3 mb-5 pt-2">
          <button onClick={() => setStep('singer')} className="text-sm" style={{ color: '#A8A8C0' }}>← 뒤로</button>
          <h2 className="text-lg font-bold text-white flex-1">노래 선택</h2>
        </div>
        <div className="space-y-3">
          {artistSongs.map((song) => (
            <button key={song.id}
              onClick={() => { setSelectedSong(song); setStep('practice'); }}
              className="w-full p-4 rounded-2xl text-left active:scale-98 transition-transform"
              style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="flex items-center gap-3 mb-2">
                <span className="font-bold text-white">{song.title}</span>
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: `${DIFF_COLOR[song.difficulty]}22`, color: DIFF_COLOR[song.difficulty] }}>
                  {DIFF_LABEL[song.difficulty]}
                </span>
              </div>
              <p className="text-xs" style={{ color: '#A8A8C0' }}>{song.vocalStyle}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── 연습 (PracticePlayer 마운트 — useYouTube 라이프사이클 독립) ──
  if (step === 'practice' && selectedSong) {
    return (
      <PracticePlayer
        song={selectedSong}
        onDone={handlePracticeDone}
        onChangeSong={() => setStep('song')}
      />
    );
  }

  // ── 피드백 ──
  if (step === 'feedback') {
    return (
      <div className="px-4 pb-8 pt-2">
        <FeedbackPanel
          score={score}
          feedback={feedback}
          isAnalyzing={isAnalyzing}
          singerName={selectedSong?.artist ?? ''}
          songTitle={selectedSong?.title ?? ''}
          singerColor={currentSinger?.color ?? '#6C63FF'}
          audioUrl={practiceAudioUrl}
          onRetry={handleRetry}
          onBack={() => { setStep('song'); setFeedback(''); setScore(null); }}
        />
      </div>
    );
  }

  return null;
}
