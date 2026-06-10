import { useEffect, useRef, useState, useCallback } from 'react';

/* ---------- One-time API loader ---------- */
let apiLoaded = false;
let apiLoading = false;
const pendingCallbacks: (() => void)[] = [];

function loadYouTubeAPI(onReady: () => void) {
  if (apiLoaded) { onReady(); return; }
  pendingCallbacks.push(onReady);
  if (apiLoading) return;
  apiLoading = true;
  (window as any).onYouTubeIframeAPIReady = () => {
    apiLoaded = true;
    pendingCallbacks.forEach(fn => fn());
    pendingCallbacks.length = 0;
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
}

/* ---------- Hook ---------- */
export interface YTState {
  isReady: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  hasError: boolean;
}

export function useYouTube(videoId: string) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const pollRef = useRef<number | null>(null);
  const destroyedRef = useRef(false);

  const [ytState, setYtState] = useState<YTState>({
    isReady: false,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    hasError: false,
  });

  const startPoll = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = window.setInterval(() => {
      if (!playerRef.current) return;
      try {
        setYtState(prev => ({
          ...prev,
          currentTime: playerRef.current.getCurrentTime() ?? prev.currentTime,
          duration: playerRef.current.getDuration() ?? prev.duration,
        }));
      } catch { /* ignore */ }
    }, 300);
  }, []);

  const stopPoll = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  }, []);

  useEffect(() => {
    destroyedRef.current = false;

    loadYouTubeAPI(() => {
      if (destroyedRef.current || !containerRef.current) return;

      // Create inner div for YouTube to replace
      const inner = document.createElement('div');
      inner.id = `yt-${videoId}-${Date.now()}`;
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(inner);

      playerRef.current = new (window as any).YT.Player(inner, {
        videoId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: () => {
            if (destroyedRef.current) return;
            setYtState(prev => ({
              ...prev,
              isReady: true,
              duration: playerRef.current?.getDuration() ?? 0,
            }));
          },
          onStateChange: (e: { data: number }) => {
            const YTP = (window as any).YT?.PlayerState;
            if (e.data === YTP?.PLAYING) {
              setYtState(prev => ({ ...prev, isPlaying: true }));
              startPoll();
            } else if (e.data === YTP?.PAUSED || e.data === YTP?.ENDED) {
              setYtState(prev => ({ ...prev, isPlaying: false }));
              stopPoll();
            }
          },
          onError: () => {
            setYtState(prev => ({ ...prev, hasError: true }));
          },
        },
      });
    });

    return () => {
      destroyedRef.current = true;
      stopPoll();
      try { playerRef.current?.destroy(); } catch { /* ignore */ }
      playerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  const play = useCallback(() => { try { playerRef.current?.playVideo(); } catch { /* ignore */ } }, []);
  const pause = useCallback(() => { try { playerRef.current?.pauseVideo(); } catch { /* ignore */ } }, []);
  const seekTo = useCallback((t: number) => { try { playerRef.current?.seekTo(t, true); } catch { /* ignore */ } }, []);

  return { containerRef, ytState, play, pause, seekTo };
}
