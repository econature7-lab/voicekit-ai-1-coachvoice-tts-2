export interface CoachPhrase {
  id: string;
  label: string;
  text: string;
  category: string;
  icon: string;
  color: string;
}

export interface Singer {
  id: string;
  name: string;
  genre: string;
  style: string;
  description: string;
  image: string;
  color: string;
}

export interface VocalSession {
  id: string;
  singerId: string;
  singerName: string;
  timestamp: Date;
  feedback: string;
  score: number;
  duration: number;
}

export interface TTSSettings {
  voice: string;
  rate: number;
  pitch: number;
  volume: number;
}

export type Module = 'home' | 'coach' | 'vocal';

export interface WarmupExercise {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  steps: string[];
  duration: number;
  icon: string;
  color: string;
  level: '준비' | '기본' | '심화';
  tip: string;
}

export interface LyricLine {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  tip?: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  youtubeId: string;
  color: string;
  difficulty: 'easy' | 'medium' | 'hard';
  difficultyLabel: string;
  vocalStyle: string;
  keyPoints: string[];
  lyrics: LyricLine[];
}
