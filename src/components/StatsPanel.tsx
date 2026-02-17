import { motion } from "framer-motion";
import type { GameStats } from "../types";

export const StatsPanel = ({ stats }: { stats: GameStats }) => {
  const isUrgent = stats.timer <= 10 && stats.timer > 0;

  return (
    <>
      {/* Psychological Urgency Glow */}
      <motion.div
        animate={isUrgent ? { boxShadow: "inset 0 0 100px rgba(239,68,68,0.15)" } : {}}
        transition={{ duration: 0.5 }}
        className="absolute inset-0 pointer-events-none rounded-3xl"
      />

      <div className="flex justify-between items-center mb-12 border-b border-slate-700/50 pb-6">
        <div className="flex gap-8">
          <div>
            <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest">WPM</p>
            <p className="text-4xl font-black text-blue-400">{stats.wpm}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest">Accuracy</p>
            <p className="text-4xl font-black text-emerald-400">{stats.accuracy}%</p>
          </div>
        </div>

        {/* Combo Multiplier Visual Feedback */}
        <motion.div 
          animate={{ scale: stats.streak > 10 ? [1, 1.1, 1] : 1 }}
          className={`text-center ${stats.streak > 25 ? 'text-purple-400 text-glow' : stats.streak > 10 ? 'text-orange-400' : 'text-slate-500'}`}
        >
          <p className="text-[10px] uppercase font-bold tracking-widest">Streak</p>
          <p className="text-2xl font-black">{stats.streak > 0 ? `${stats.streak}x` : '-'}</p>
        </motion.div>

        <div className="text-right">
          <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest">Time</p>
          <motion.p 
            animate={isUrgent ? { color: ["#e2e8f0", "#ef4444", "#e2e8f0"] } : {}}
            transition={{ repeat: Infinity, duration: 1 }}
            className="text-4xl font-black text-slate-200"
          >
            {stats.timer}
          </motion.p>
        </div>
      </div>
    </>
  );
};