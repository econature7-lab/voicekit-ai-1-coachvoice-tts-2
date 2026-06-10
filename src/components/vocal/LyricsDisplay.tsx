import { useEffect, useRef } from 'react';
import type { LyricLine } from '../../types';

interface Props {
  lyrics: LyricLine[];
  currentId: string | null;
}

export default function LyricsDisplay({ lyrics, currentId }: Props) {
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (currentId && itemRefs.current[currentId]) {
      itemRefs.current[currentId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentId]);

  return (
    <div className="space-y-1.5 max-h-56 overflow-y-auto py-1 px-1"
      style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(108,99,255,0.3) transparent' }}>
      {lyrics.map((line, i) => {
        const isCurrent = line.id === currentId;
        const isPast = currentId
          ? lyrics.findIndex((l) => l.id === currentId) > i
          : false;

        return (
          <div
            key={line.id}
            ref={(el) => { itemRefs.current[line.id] = el; }}
            className="px-3 py-2 rounded-xl transition-all"
            style={{
              background: isCurrent ? 'rgba(108,99,255,0.2)' : 'transparent',
              border: `1px solid ${isCurrent ? 'rgba(108,99,255,0.5)' : 'transparent'}`,
              opacity: isPast ? 0.35 : 1,
              transform: isCurrent ? 'scale(1.01)' : 'scale(1)',
              transition: 'all 0.35s ease',
            }}
          >
            <p
              className="text-sm leading-relaxed"
              style={{
                color: isCurrent ? '#FFFFFF' : '#A8A8C0',
                fontWeight: isCurrent ? 600 : 400,
              }}
            >
              {line.text}
            </p>
            {isCurrent && line.tip && (
              <p className="text-xs mt-1" style={{ color: '#6C63FF' }}>
                {line.tip}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
