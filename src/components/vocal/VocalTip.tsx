interface Props {
  tip: string;
  singerColor?: string;
}

// Infer visual type from emoji in tip text
function getTipStyle(tip: string): { icon: string; color: string; label: string } {
  if (tip.includes('🌬️') || tip.includes('호흡') || tip.includes('복식')) {
    return { icon: '🌬️', color: '#43D9AD', label: '호흡' };
  }
  if (tip.includes('팔세토') || tip.includes('두성') || tip.includes('헤드') || tip.includes('✨')) {
    return { icon: '🎵', color: '#DDA0DD', label: '팔세토' };
  }
  if (tip.includes('벨팅') || tip.includes('💪') || tip.includes('지지') || tip.includes('공명')) {
    return { icon: '💪', color: '#FFB347', label: '지지력' };
  }
  if (tip.includes('발음') || tip.includes('🗣️') || tip.includes('가사')) {
    return { icon: '🗣️', color: '#87CEEB', label: '발음' };
  }
  return { icon: '💡', color: '#6C63FF', label: '팁' };
}

export default function VocalTip({ tip, singerColor }: Props) {
  const style = getTipStyle(tip);
  const color = singerColor || style.color;

  return (
    <div
      className="p-3 rounded-xl"
      style={{
        background: `${color}15`,
        border: `1px solid ${color}35`,
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm">{style.icon}</span>
        <span className="text-xs font-semibold" style={{ color }}>
          보컬 팁 · {style.label}
        </span>
      </div>
      <p className="text-sm leading-relaxed" style={{ color: '#D0D0E8' }}>
        {tip.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim()}
      </p>
    </div>
  );
}
