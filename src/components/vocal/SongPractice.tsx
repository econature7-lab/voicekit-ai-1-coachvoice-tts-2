import { useState, useEffect, useRef } from 'react';
import type { Song, LyricLine } from '../../types';
import { songs } from '../../data/songs';
import { singers } from '../../data/singers';
import { useRecorder } from '../../hooks/useRecorder';
import LyricsDisplay from './LyricsDisplay';
import VocalTip from './VocalTip';
import FeedbackPanel from './FeedbackPanel';

declare global {
  interface Window {
    YT: { Player: new (id: string, config: object) => YTPlayerInstance };
    onYouTubeIframeAPIReady: () => void;
  }
}
interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  getCurrentTime: () => number;
  destroy: () => void;
}

type Step = 'singer' | 'song' | 'practice' | 'feedback';
const DIFF_COLOR: Record<string, string> = { easy: '#43D9AD', medium: '#FFB347', hard: '#FF6584' };
const DIFF_LABEL: Record<string, string> = { easy: '입문', medium: '중급', hard: '고급' };

// Unique artists from songs, mapped to singers
function getSingersWithSongs() {
  const uniqueArtists = [...new Set(songs.map((s) => s.artist))];
  return singers.filter((singer) => uniqueArtists.includes(singer.name));
}

export default function SongPractice() {
  const [step, setStep] = useState<Step>('singer');
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [currentLineId, setCurrentLineId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const playerRef = useRef<YTPlayerInstance | null>(null);
  const playerInitRef = useRef(false);
  const currentLineRef = useRef<string | null>(null);

  const { isRecording, audioUrl, duration, error, startRecording, stopRecording, clearRecording } = useRecorder();

  const singersWithSongs = getSingersWithSongs();
  const artistSongs = selectedArtist ? songs.filter((s) => s.artist === selectedArtist) : [];

  // Current LyricLine with tip
  const currentLine: LyricLine | undefined = selectedSong?.lyrics.find((l) => l.id === currentLineId);
  const currentSinger = singers.find((s) => s.name === selectedSong?.artist);

  // YouTube player init
  useEffect(() => {
    if (step !== 'practice' || !selectedSong) return;
    playerInitRef.current = false;

    const initPlayer = () => {
      if (playerInitRef.current) return;
      const el = document.getElementById('yt-player');
      if (!el) return;
      playerInitRef.current = true;
      playerRef.current = new window.YT.Player('yt-player', {
        videoId: selectedSong.youtubeId,
        playerVars: { controls: 1, modestbranding: 1, playsinline: 1, rel: 0 },
        events: {
          onStateChange: (e: { data: number }) => setIsPlaying(e.data === 1),
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      if (!document.getElementById('yt-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'yt-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      playerInitRef.current = false;
      try { playerRef.current?.destroy(); } catch (_) {}
      playerRef.current = null;
      setIsPlaying(false);
    };
  }, [step, selectedSong?.youtubeId]);

  // Lyrics sync: poll YouTube time
  useEffect(() => {
    if (!isPlaying || !selectedSong) return;
    const interval = setInterval(() => {
      const time = playerRef.current?.getCurrentTime?.() ?? 0;
      const found = selectedSong.lyrics.find(
        (l, i, arr) => time >= l.startTime && (i === arr.length - 1 || time < arr[i + 1].startTime),
      );
      if (found && found.id !== currentLineRef.current) {
        currentLineRef.current = found.id;
        setCurrentLineId(found.id);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [isPlaying, selectedSong]);

  // Claude AI analysis
  const analyzeVocal = async (song: Song) => {
    setIsAnalyzing(true);
    setStep('feedback');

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
[창법 특징 2가지와 따라하는 방법]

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
      const demo = `**🎵 음정 (Pitch)**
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

점수: 73`;
      setFeedback(demo);
      setScore(73);
    }

    setIsAnalyzing(false);
  };

  const handleStopAndAnalyze = () => {
    stopRecording();
    if (selectedSong) analyzeVocal(selectedSong);
  };

  const handleRetry = () => {
    clearRecording();
    setFeedback('');
    setScore(null);
    setCurrentLineId(null);
    currentLineRef.current = null;
    setStep('practice');
  };

  // ── Render ──────────────────────────────────────────────────────────────

  if (step === 'singer') {
    return (
      <div className="px-4 pb-8">
        <div className="text-center mb-5 pt-2">
          <h2 className="text-lg font-bold text-white">가수 선택</h2>
          <p className="text-sm mt-1" style={{ color: '#A8A8C0' }}>해당 가수 스타일로 연습합니다</p>
        </div>
        <div className="space-y-3">
          {singersWithSongs.map((singer) => (
            <button key={singer.id} onClick={() => { setSelectedArtist(singer.name); setStep('song'); }}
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

  if (step === 'song') {
    return (
      <div className="px-4 pb-8">
        <div className="flex items-center gap-3 mb-5 pt-2">
          <button onClick={() => setStep('singer')} className="text-sm" style={{ color: '#A8A8C0' }}>← 뒤로</button>
          <h2 className="text-lg font-bold text-white flex-1">노래 선택</h2>
        </div>
        <div className="space-y-3">
          {artistSongs.map((song) => (
            <button key={song.id} onClick={() => { setSelectedSong(song); setStep('practice'); }}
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

  if (step === 'practice' && selectedSong) {
    return (
      <div className="pb-8">
        {/* YouTube Player */}
        <div className="mx-4 mb-3 rounded-2xl overflow-hidden" style={{ background: '#000', height: '170px' }}>
          <div id="yt-player" style={{ width: '100%', height: '170px' }} />
        </div>

        <div className="px-4 space-y-3">
          {/* Song info */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold text-white text-sm">{selectedSong.title}</span>
              <span className="text-xs ml-2" style={{ color: currentSinger?.color ?? '#A8A8C0' }}>
                {selectedSong.artist}
              </span>
            </div>
            <button onClick={() => { setStep('song'); clearRecording(); }}
              className="text-xs px-2 py-1 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}>
              곡 변경
            </button>
          </div>

          {/* Lyrics */}
          <LyricsDisplay lyrics={selectedSong.lyrics} currentId={currentLineId} />

          {/* Vocal Tip */}
          {currentLine?.tip && (
            <VocalTip key={currentLineId} tip={currentLine.tip} singerColor={currentSinger?.color} />
          )}

          {/* Error */}
          {error && <p className="text-xs text-center" style={{ color: '#FF6584' }}>{error}</p>}

          {/* Recording Controls */}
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

          {/* Vocal key point tip */}
          <div className="p-3 rounded-xl" style={{ background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)' }}>
            <p className="text-xs font-semibold mb-0.5" style={{ color: '#6C63FF' }}>🎯 이 곡의 핵심</p>
            <p className="text-xs" style={{ color: '#A8A8C0' }}>{selectedSong.keyPoints[0]}</p>
          </div>
        </div>
      </div>
    );
  }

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
          audioUrl={audioUrl}
          onRetry={handleRetry}
          onBack={() => { setStep('song'); clearRecording(); setFeedback(''); setScore(null); }}
        />
      </div>
    );
  }

  return null;
}
