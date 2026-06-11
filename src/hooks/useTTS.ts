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

  // 선택된 URI로 목소리 찾기, 없으면 한국어 목소리 fallback
  const resolveVoice = useCallback(
    (voiceURI?: string): SpeechSynthesisVoice | null => {
      const list = window.speechSynthesis.getVoices();
      if (voiceURI) {
        const found = list.find((v) => v.voiceURI === voiceURI);
        if (found) return found;
      }
      // 남성 한국어 우선
      const male = list.find(
        (v) => v.lang.startsWith('ko') && /male|남|man/i.test(v.name),
      );
      if (male) return male;
      // 그냥 한국어
      return list.find((v) => v.lang.startsWith('ko')) ?? null;
    },
    [],
  );

  // 일반 TTS (워밍업 단계 안내 등)
  const speak = useCallback(
    (
      text: string,
      options?: { rate?: number; pitch?: number; volume?: number; voiceURI?: string },
    ) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;

      const voice = resolveVoice(options?.voiceURI);
      if (voice) utterance.voice = voice;

      utterance.rate = options?.rate ?? 1.0;
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;
      utterance.lang = 'ko-KR';

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [resolveVoice],
  );

  // 🎙️ 코치 드릴 외침 — 단어를 끊어서 시합장 스타일 / voiceURI로 목소리 지정 가능
  const speakShout = useCallback(
    (label: string, voiceURI?: string) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const voice = resolveVoice(voiceURI);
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
        u.pitch = 0;      // 바닥 피치 — 가장 묵직한 목소리
        u.rate = 0.72;    // 태권도 사범처럼 느리고 강하게
        u.volume = 1.0;

        u.onend = () => {
          if (isLast) {
            setIsSpeaking(false);
          } else {
            setTimeout(speakNext, 350); // 끊어치는 침묵
          }
        };
        u.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(u);
      };

      speakNext();
    },
    [resolveVoice],
  );

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  return { speak, speakShout, stop, isSpeaking, voices, loadVoices };
}
