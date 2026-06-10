interface Props {
  score: number | null;
  feedback: string;
  isAnalyzing: boolean;
  singerName: string;
  songTitle: string;
  singerColor: string;
  audioUrl: string | null;
  onRetry: () => void;
  onBack: () => void;
}

const SCORE_EMOJI = (s: number) =>
  s >= 90 ? '🌟' : s >= 80 ? '✨' : s >= 70 ? '👍' : '💪';

const SCORE_LABEL = (s: number) =>
  s >= 90 ? '완벽해요!' : s >= 80 ? '잘했어요!' : s >= 70 ? '좋아요!' : '계속 연습!';

const renderFeedback = (text: string) =>
  text
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:white;display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/•\s/g, '<span style="color:#6C63FF">• </span>')
    .replace(/\n/g, '<br>');

export default function FeedbackPanel({
  score, feedback, isAnalyzing, singerName, songTitle, singerColor, audioUrl, onRetry, onBack,
}: Props) {
  if (isAnalyzing) {
    return (
      <div className="text-center py-20">
        <div className="text-5xl mb-4" style={{ display: 'inline-block', animation: 'spin-slow 2s linear infinite' }}>
          🤖
        </div>
        <p className="text-white font-bold mb-2">AI가 분석 중입니다...</p>
        <p className="text-sm" style={{ color: '#A8A8C0' }}>
          {singerName}의 {songTitle}<br />맞춤 피드백을 생성하고 있어요
        </p>
        <div className="flex justify-center gap-1 mt-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ background: '#6C63FF', animation: `pulse 1s ${i * 0.3}s ease-in-out infinite` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Song Info */}
      <div className="flex items-center gap-3 p-3 rounded-xl mb-4"
        style={{ background: `${singerColor}15`, border: `1px solid ${singerColor}30` }}>
        <span className="text-2xl">🎤</span>
        <div>
          <p className="font-bold text-white text-sm">{songTitle}</p>
          <p className="text-xs" style={{ color: singerColor }}>{singerName}</p>
        </div>
      </div>

      {/* Score */}
      {score !== null && (
        <div className="text-center mb-5">
          <div className="inline-flex flex-col items-center p-5 rounded-2xl"
            style={{ background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.3)' }}>
            <div
              className="text-6xl font-bold"
              style={{
                background: score >= 80
                  ? 'linear-gradient(135deg,#43D9AD,#6C63FF)'
                  : 'linear-gradient(135deg,#FFB347,#FF6584)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {score}
            </div>
            <div className="text-sm" style={{ color: '#A8A8C0' }}>/ 100점</div>
            <div className="mt-2 text-xl">
              {SCORE_EMOJI(score)} {SCORE_LABEL(score)}
            </div>
          </div>
        </div>
      )}

      {/* AI Feedback */}
      <div className="p-4 rounded-2xl mb-4"
        style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2 mb-3">
          <span>🤖</span>
          <span className="text-sm font-bold text-white">AI 피드백</span>
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
            style={{ background: `${singerColor}22`, color: singerColor }}>
            {singerName}
          </span>
        </div>
        <div
          className="text-sm leading-relaxed"
          style={{ color: '#D0D0E8' }}
          dangerouslySetInnerHTML={{ __html: renderFeedback(feedback) }}
        />
      </div>

      {/* Recorded audio */}
      {audioUrl && (
        <div className="p-3 rounded-xl mb-4" style={{ background: '#1A1A2E' }}>
          <p className="text-xs mb-2" style={{ color: '#A8A8C0' }}>🎵 내 녹음 듣기</p>
          <audio controls src={audioUrl} className="w-full" />
        </div>
      )}

      {/* Actions */}
      <div className="space-y-3">
        <button
          onClick={onRetry}
          className="w-full py-3 rounded-2xl font-semibold text-white active:scale-95 transition-transform"
          style={{ background: `linear-gradient(135deg,${singerColor},#6C63FF)` }}
        >
          🔄 다시 불러보기
        </button>
        <button
          onClick={onBack}
          className="w-full py-3 rounded-2xl font-semibold active:scale-95 transition-transform"
          style={{ background: 'rgba(255,255,255,0.08)', color: '#A8A8C0' }}
        >
          ← 노래 선택으로
        </button>
      </div>
    </div>
  );
}
