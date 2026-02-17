// src/types/index.ts

// Add these to the top of src/types/index.ts
export type GameMode = "time" | "words";
export type TimeLimit = 15 | 30 | 60;
export type WordLimit = 10 | 25 | 50;
export type Difficulty = "easy" | "medium" | "hard" | "code";

export interface WordState {
  original: string;
  typed: string;
  isCompleted: boolean;
  isCorrect: boolean;
}

export interface GameStats {
  wpm: number;
  accuracy: number;
  timer: number;
  streak: number;
  correctWords: number;
  totalCompletedWords: number;
}
// Add this to the bottom of src/types/index.ts
export interface ScoreEntry {
  wpm: number;
  accuracy: number;
  date: string;
  difficulty: string;
}