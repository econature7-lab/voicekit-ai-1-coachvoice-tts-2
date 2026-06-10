import { useRef, useEffect, useState } from 'react';
import type { Song, LyricLine } from '../../types';
import { useYouTube } from '../../hooks/useYouTube';
import RecordFeedback from './RecordFeedback';

interface SongPlayerProps {
  song: Song;
  onBack: () => void;
}

function getActiveLyric(lyrics: LyricLine[], currentTime: number): LyricLine | null {
  return lyrics.find((l) => currentTime >= l.startTime && currentTime < l.endTime) ?? null;
}

export default function SongPlayer({ song, onBack }: SongPlayerProps) {
  const { containerRef, ytState, play, pause, seekTo } = useYouTube(song.youtubeId);
  const [showRecord, setShowRecord] = useState(false);
  const [shownTips, setShownTips] = useState<Set<string>>(new Set());
  const lyricsRef = useRef<HTMLDivElement>(null);
  const activeLyricRef = useRef<HTMLDivElement>(null);

  const activeLyric = getActiveLyric(song.lyrics, ytState.currentTime);
  const activeTip = activeLyric?.tip ?? null;
  const showTip = activeTip && !shownTips.has(activeLyric!.id);

  // Auto-scroll lyrics to active line
  useEffect(() => {
    if (activeLyricRef.current && lyricsRef.current) {
      activeLyricRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyric?.id]);

  // Dismiss tip after 4 seconds
  useEffect(() => {
    if (!activeLyric?.tip) return;
    const id = activeLyric.id;
    const timer = setTimeout(() => {
      setShownTips((prev) => new Set([...prev, id]));
    }, 4000);
    return () => clearTimeout(timer);
  }, [activeLyric?.id]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (showRecord) {
    return <RecordFeedback song={song} onClose={() => setShowRecord(false)} />;
  }

  return (
    <div className="flex flex-col h-screen" style={{ background: '#0F0F1A' }}>
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 pt-10 pb-3 flex-shrink-0"
        style={{ background: 'rgba(15,15,26,0.95)' }}
      >
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white"
          style={{ background: 'rgba(255,255,255,0.1)' }}
        >
          ←
        </button>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white truncate">{song.title}</p>
          <p className="text-xs truncate" style={{ color: song.color }}>{song.artist}</p>
        </div>
        <span
          className="text-xs px-2 py-1 rounded-full"
          style={{ background: `${song.color}22`, color: song.color }}
        >
          {song.difficultyLabel}
        </span>
      </div>

      {/* YouTube Player */}
      <div className="flex-shrink-0 px-4 pb-2">
        {ytState.hasError ? (
          <div
            className="w-full rounded-2xl flex flex-col items-center justify-center py-8"
            style={{ background: '#1A1A2E', aspectRatio: '16/9' }}
          >
            <span className="text-3xl mb-2">🎵</span>
            <p className="text-sm text-white font-medium">영상을 불러올 수 없습니다</p>
            <p className="text-xs mt-1" style={{ color: '#A8A8C0' }}>가사 및 녹음 기능은 사용 가능해요</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="w-full rounded-2xl overflow-hidden"
            style={{ aspectRatio: '16/9', background: '#000' }}
          />
        )}

        {/* Playback controls */}
        <div className="flex items-center gap-3 mt-2 px-1">
          <span className="text-xs tabular-nums" style={{ color: '#A8A8C0' }}>
            {formatTime(ytState.currentTime)}
          </span>

          {/* Progress bar */}
          <div
            className="flex-1 h-1 rounded-full cursor-pointer relative"
            style={{ background: 'rgba(255,255,255,0.1)' }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              seekTo(ratio * ytState.duration);
            }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: ytState.duration > 0 ? `${(ytState.currentTime / ytState.duration) * 100}%` : '0%',
                background: `linear-gradient(90deg, ${song.color}, #6C63FF)`,
              }}
            />
          </div>

          <span className="text-xs tabular-nums" style={{ color: '#A8A8C0' }}>
            {formatTime(ytState.duration)}
          </span>

          <button
            onClick={ytState.isPlaying ? pause : play}
            className="w-9 h-9 rounded-full flex items-center justify-center text-base"
            style={{ background: `${song.color}33`, color: song.color }}
          >
            {ytState.isPlaying ? '⏸' : '▶'}
          </button>
        </div>
      </div>

      {/* Tip Bubble */}
      {showTip && (
        <div
          className="mx-4 mb-2 p-3 rounded-2xl flex items-start gap-2 animate-pulse flex-shrink-0"
          style={{ background: `${song.color}18`, border: `1px solid ${song.color}40` }}
        >
          <span className="text-base flex-shrink-0">💡</span>
          <p className="text-sm leading-relaxed" style={{ color: '#F0F0FF' }}>
            {activeTip}
          </p>
          <button
            onClick={() => setShownTips((prev) => new Set([...prev, activeLyric!.id]))}
            className="flex-shrink-0 text-xs px-1.5 py-0.5 rounded-lg"
            style={{ color: '#A8A8C0', background: 'rgba(255,255,255,0.05)' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Lyrics */}
      <div
        ref={lyricsRef}
        className="flex-1 overflow-y-auto px-4 pb-4"
      >
        <div className="space-y-1.5">
          {song.lyrics.map((line) => {
            const isActive = activeLyric?.id === line.id;
            const isPast = ytState.currentTime > line.endTime;

            return (
              <div
                key={line.id}
                ref={isActive ? activeLyricRef : null}
                onClick={() => seekTo(line.startTime)}
                className="py-2 px-3 rounded-xl cursor-pointer transition-all"
                style={{
                  background: isActive ? `${song.color}22` : 'transparent',
                  border: `1px solid ${isActive ? song.color + '50' : 'transparent'}`,
                }}
              >
                <p
                  className="text-lg font-medium leading-snug transition-all"
                  style={{
                    color: isActive ? '#FFFFFF' : isPast ? '#4A4A6A' : '#A8A8C0',
                    fontSize: isActive ? '19px' : '16px',
                  }}
                >
                  {line.text}
                </p>
                {line.tip && !isActive && (
                  <p className="text-xs mt-0.5" style={{ color: `${song.color}80` }}>
                    💡 팁 있음
                  </p>
                )}
              </div>
            );
          })}

          {/* Padding at bottom */}
          <div className="h-4" />
        </div>
      </div>

      {/* Record Button */}
      <div className="flex-shrink-0 px-4 pb-8 pt-2" style={{ background: 'rgba(15,15,26,0.97)' }}>
        <button
          onClick={() => setShowRecord(true)}
          className="w-full py-4 rounded-2xl font-bold text-white text-base active:scale-95 transition-transform"
          style={{ background: `linear-gradient(135deg, ${song.color}, #6C63FF)` }}
        >
          🎙️ 녹음하고 AI 피드백 받기
        </button>
        <p className="text-xs text-center mt-2" style={{ color: '#A8A8C0' }}>
          가사를 보며 노래하고, AI가 보컬 피드백을 드려요
        </p>
      </div>
    </div>
  );
}
