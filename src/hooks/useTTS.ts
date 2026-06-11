import { useState, useCallback, useRef } from 'react';

export function useTTS() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const loadVoices = useCallback(() => {
    const available = window.speechSynthesis.getVoices();
    setVoices(available);
    return available;
  }, []);

  // 가장 낮은 음 남성 한국어 목소리 선택
  const getKoreanVoice = useCallback(() => {
    let voiceList = window.speechSynthesis.getVoices();
    if (voiceList.length === 0) voiceList = loadVoices();
    // 남성 한국어 목소리 우선
    const male = voiceList.find(
      (v) => (v.lang.startsWith('ko') || v.lang === 'ko-KR') &&
        (/male|남|man|heamale/i.test(v.name))
    );
    if (male) return male;
    // 그냥 한국어 목소리
    return voiceList.find((v) => v.lang.startsWith('ko') || v.lang === 'ko-KR') ?? null;
  }, [loadVoices]);

  // 일반 TTS
  const speak = useCallback(
    (text: string, options?: { rate?: number; pitch?: number; volume?: number; voiceIndex?: number }) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;

      const voice = getKoreanVoice();
      if (options?.voiceIndex !== undefined) {
        const list = window.speechSynthesis.getVoices();
        if (list[options.voiceIndex]) utterance.voice = list[options.voiceIndex];
      } else if (voice) {
        utterance.voice = voice;
      }

      utterance.rate = options?.rate ?? 1.0;
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;
      utterance.lang = 'ko-KR';

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [getKoreanVoice],
  );

  // 🎙️ 코치 드릴 외침 — 단어를 하나씩 끊어서 시합장 스타일로
  const speakShout = useCallback(
    (label: string) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const voice = getKoreanVoice();

      // 단어 분리 후 각각 "펀치" 발화
      const clean = label.replace(/[!！？?。.]/g, '').trim();
      const words = clean.split(/\s+/);

      setIsSpeaking(true);

      let idx = 0;
      const speakNext = () => {
        if (idx >= words.length) {
          setIsSpeaking(false);
          return;
        }
        const word = words[idx++];
        const isLast = idx >= words.length;

        const u = new SpeechSynthesisUtterance(word + '!');
        if (voice) u.voice = voice;
        u.lang = 'ko-KR';
        u.pitch = 0;         // 바닥 피치 — 가장 묵직한 목소리
        u.rate = 0.72;       // 태권도 사범처럼 느리고 강하게
        u.volume = 1.0;

        u.onend = () => {
          if (isLast) {
            setIsSpeaking(false);
          } else {
            // 단어 사이 침묵 — 코치가 끊어치는 느낌
            setTimeout(speakNext, 350);
          }
        };
        u.onerror = () => {
          setIsSpeaking(false);
        };

        window.speechSynthesis.speak(u);
      };

      speakNext();
    },
    [getKoreanVoice],
  );

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  return { speak, speakShout, stop, isSpeaking, voices, loadVoices };
}
