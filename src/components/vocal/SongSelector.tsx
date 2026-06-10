import type { Song } from '../../types';
import { songs } from '../../data/songs';

interface SongSelectorProps {
  onSelect: (song: Song) => void;
}

export default function SongSelector({ onSelect }: SongSelectorProps) {
  const diffColor = { easy: '#43D9AD', medium: '#FFB347', hard: '#FF6584' };

  return (
    <div className="px-4 pb-8">
      <div className="text-center mb-5 pt-2">
        <h2 className="text-lg font-bold text-white">노래 선택</h2>
        <p className="text-sm mt-1" style={{ color: '#A8A8C0' }}>
          가수를 선택하면 가사와 보컬 팁을 함께 드려요
        </p>
      </div>

      <div className="space-y-3">
        {songs.map((song) => (
          <button
            key={song.id}
            onClick={() => onSelect(song)}
            className="w-full p-4 rounded-2xl text-left flex items-center gap-4 transition-transform active:scale-98"
            style={{
              background: '#1A1A2E',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {/* Artist Icon */}
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
              style={{ background: `${song.color}22` }}>
              🎵
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-white">{song.title}</span>
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{
                    background: `${diffColor[song.difficulty]}22`,
                    color: diffColor[song.difficulty],
                  }}>
                  {song.difficultyLabel}
                </span>
              </div>
              <p className="text-sm mt-0.5" style={{ color: song.color }}>{song.artist}</p>
              <p className="text-xs mt-0.5 truncate" style={{ color: '#A8A8C0' }}>{song.vocalStyle}</p>
            </div>

            <span style={{ color: '#A8A8C0', fontSize: '18px' }}>›</span>
          </button>
        ))}
      </div>

      {/* Tip */}
      <div className="mt-4 p-3 rounded-xl text-xs" style={{ background: 'rgba(108,99,255,0.1)', color: '#A8A8C0' }}>
        💡 노래 연습 전 성대 보호 워밍업을 꼭 해주세요!
      </div>
    </div>
  );
}
