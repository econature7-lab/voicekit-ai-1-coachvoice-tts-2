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

  const speak = useCallback(
    (text: string, options?: { rate?: number; pitch?: number; volume?: number; voiceIndex?: number }) => {
      if (!('speechSynthesis' in window)) {
        alert('이 브라우저는 TTS를 지원하지 않습니다.');
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;

      let voiceList = window.speechSynthesis.getVoices();
      if (voiceList.length === 0) {
        voiceList = loadVoices();
      }

      // 한국어 목소리 우선 선택
      const koreanVoice = voiceList.find(
        (v) => v.lang.startsWith('ko') || v.lang === 'ko-KR'
      );

      if (options?.voiceIndex !== undefined && voiceList[options.voiceIndex]) {
        utterance.voice = voiceList[options.voiceIndex];
      } else if (koreanVoice) {
        utterance.voice = koreanVoice;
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
    [loadVoices]
  );

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  return { speak, stop, isSpeaking, voices, loadVoices };
}
