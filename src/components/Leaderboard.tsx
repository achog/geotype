// src/components/Leaderboard.tsx
import { useEffect, useState } from "react";
import type { ScoreEntry } from "../types";

export const Leaderboard = () => {
  const [scores, setScores] = useState<ScoreEntry[]>([]);

  useEffect(() => {
    const savedScores = JSON.parse(localStorage.getItem("geotype_scores") || "[]");
    setScores(savedScores);
  }, []);

  if (scores.length === 0) return null;

  return (
    <div className="w-full max-w-lg mx-auto mt-12 bg-theme-card p-6 rounded-2xl border border-slate-700/50 shadow-xl">
      <h3 className="text-theme-text text-sm uppercase tracking-widest mb-4 font-bold text-center opacity-70">
        Top 10 Records
      </h3>
      <div className="flex flex-col gap-2">
        {scores.map((score, i) => (
          <div key={i} className="flex justify-between items-center p-3 bg-slate-800/40 rounded-xl transition-colors hover:bg-slate-700/40">
            <div className="flex items-center gap-4">
              <span className="font-black text-slate-500 w-4">#{i + 1}</span>
              <span className="font-bold text-theme-primary">{score.wpm} WPM</span>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
              <span className="text-theme-accent">{score.accuracy}% ACC</span>
              <span className="text-slate-500 opacity-50">{score.difficulty}</span>
              <span className="text-slate-500">{score.date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};