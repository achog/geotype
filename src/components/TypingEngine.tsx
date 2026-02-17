import confetti from "canvas-confetti";
import { toPng } from "html-to-image";
import { Leaderboard } from "./Leaderboard";
import { KeyboardHeatmap } from "./KeyboardHeatmap";
import type { ScoreEntry, GameMode, TimeLimit, WordLimit, WordState, GameStats } from "../types";
import { useState, useEffect, useRef, useCallback } from "react";
import { WordDisplay } from "./WordDisplay";
import { StatsPanel } from "./StatsPanel";
import { Sparkline } from "./Sparkline";
import { playMechanicalKeystroke, playLevelUpSound, type SoundProfile } from "../utils/audioEngine";
import { dictionaries, type DifficultyLevel } from "../utils/dictionaries";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

// --- PURE FUNCTIONS (Extracted to prevent re-creation) ---
const shuffleArray = (array: string[]) => {
  if (!array?.length) return ["error"];
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const getPerformanceRank = (wpm: number, accuracy: number) => {
  if (wpm >= 100 && accuracy >= 98) return { label: "God Mode", emoji: "🚀", color: "text-purple-400", glow: "shadow-glow-accent" };
  if (wpm >= 80 && accuracy >= 95) return { label: "Diamond", emoji: "💎", color: "text-cyan-400", glow: "shadow-glow-accent" };
  if (wpm >= 60 && accuracy >= 90) return { label: "Elite", emoji: "🥇", color: "text-yellow-400", glow: "shadow-glow-accent" };
  if (wpm >= 40 && accuracy >= 85) return { label: "Pro", emoji: "🥈", color: "text-slate-200", glow: "" };
  if (wpm >= 20) return { label: "Novice", emoji: "🥉", color: "text-orange-400", glow: "" };
  return { label: "Turtle", emoji: "🐌", color: "text-theme-danger", glow: "" };
};

// --- ELITE ANIMATION VARIANTS ---
const fadeSlideUp = {
  hidden: { opacity: 0, y: 15, filter: "blur(4px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -10, filter: "blur(4px)", transition: { duration: 0.2 } }
};

export const TypingEngine = () => {
  // Config State
  const [mode, setMode] = useState<GameMode>("time");
  const [timeLimit, setTimeLimit] = useState<TimeLimit>(30);
  const [wordLimit, setWordLimit] = useState<WordLimit>(25);
  const [soundProfile, setSoundProfile] = useState<SoundProfile>("topre");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("medium");
  
  // Engine State
  const [words, setWords] = useState<WordState[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentInput, setCurrentInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  
  // Metrics
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);
  const [missedKeys, setMissedKeys] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<GameStats>({
    wpm: 0, accuracy: 100, timer: 30, streak: 0, correctWords: 0, totalCompletedWords: 0
  });

  // Refs for Performance & DOM
  const captureRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // A11y Preference
  const prefersReducedMotion = useReducedMotion();

  // --- ENGINE LOGIC ---
  const resetGame = useCallback(() => {
    const activeBank = dictionaries[difficulty] || dictionaries["medium"];
    const targetLength = mode === "words" ? wordLimit : 100;
    
    // Efficient padding of words to prevent mid-game array re-allocation
    let gameWords = shuffleArray(activeBank).slice(0, targetLength);
    while (gameWords.length < targetLength) {
      gameWords.push(activeBank[Math.floor(Math.random() * activeBank.length)] || "error");
    }

    setWords(gameWords.map(word => ({ original: word, typed: "", isCompleted: false, isCorrect: false })));
    setCurrentIndex(0);
    setCurrentInput("");
    setIsRunning(false);
    setIsFinished(false);
    setWpmHistory([]);
    setMissedKeys({});
    setStats({ wpm: 0, accuracy: 100, timer: mode === "time" ? timeLimit : 0, streak: 0, correctWords: 0, totalCompletedWords: 0 });
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    // Refocus seamlessly on reset
    if (window.innerWidth > 768) setTimeout(() => inputRef.current?.focus(), 10);
  }, [difficulty, mode, timeLimit, wordLimit]);

  useEffect(() => {
    resetGame();
    // Lazy initialize AudioContext to respect browser autoplay policies
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    } catch (err) {}
    
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [resetGame]);

  const endGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunning(false);
    setIsFinished(true);
    
    setStats(currentStats => {
      const rank = getPerformanceRank(currentStats.wpm, currentStats.accuracy);
      if (["Elite", "Diamond", "God Mode"].includes(rank.label)) playLevelUpSound(audioCtxRef.current);
      
      // Hardware-aware Confetti
      if (currentStats.wpm > 40 && !prefersReducedMotion) {
        const isMobile = window.innerWidth < 768;
        confetti({ 
          particleCount: isMobile ? 60 : 150, // Save GPU on mobile
          spread: isMobile ? 50 : 90, 
          origin: { y: 0.6 },
          disableForReducedMotion: true
        });
      }
      
      try {
        const newScore: ScoreEntry = { wpm: currentStats.wpm, accuracy: currentStats.accuracy, difficulty, date: new Date().toLocaleDateString() };
        const saved = JSON.parse(localStorage.getItem("geotype_scores") || "[]");
        localStorage.setItem("geotype_scores", JSON.stringify([...saved, newScore].sort((a, b) => b.wpm - a.wpm).slice(0, 10)));
      } catch (err) { console.warn("Local storage disabled."); }
      
      return currentStats;
    });
  }, [difficulty, prefersReducedMotion]);

  const startGame = useCallback(() => {
    setIsRunning(true);
    const startTime = Date.now();
    
    timerRef.current = setInterval(() => {
      setStats(prev => {
        // Precise WPM Calculation based on real-time elapsed
        const elapsedMinutes = (Date.now() - startTime) / 60000;
        const currentWpm = Math.round(prev.correctWords / elapsedMinutes) || 0;
        
        if (mode === "time" && prev.timer <= 1) {
          endGame();
          return { ...prev, timer: 0, wpm: currentWpm };
        }
        
        setWpmHistory(h => [...h, currentWpm]);
        return { ...prev, timer: mode === "time" ? prev.timer - 1 : prev.timer + 1, wpm: currentWpm };
      });
    }, 1000);
  }, [mode, endGame]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isFinished || words.length === 0 || currentIndex >= words.length) return;
    
    const val = e.target.value;
    const targetWord = words[currentIndex]?.original;

    if (!isRunning && val.length > 0) {
      if (audioCtxRef.current?.state === 'suspended') audioCtxRef.current.resume().catch(() => {});
      startGame();
    }

    playMechanicalKeystroke(audioCtxRef.current, soundProfile);

    // Heatmap Tracking
    if (val.length > currentInput.length) {
      const lastTypedChar = val.slice(-1);
      const expectedChar = targetWord ? targetWord[val.length - 1] : null;
      if (expectedChar && lastTypedChar !== expectedChar && lastTypedChar !== " ") {
        setMissedKeys(prev => ({ ...prev, [expectedChar]: (prev[expectedChar] || 0) + 1 }));
      }
    }

    if (val.endsWith(" ")) {
      if (val.trim().length > 0) handleWordCompletion(val.trim());
    } else {
      setCurrentInput(val);
    }
  };

  const handleWordCompletion = (typedWord: string) => {
    if (!words[currentIndex]) return;
    const isCorrect = typedWord === words[currentIndex].original;
    
    setWords(prev => {
      const newWords = [...prev];
      newWords[currentIndex] = { ...newWords[currentIndex], typed: typedWord, isCompleted: true, isCorrect };
      return newWords;
    });
    
    setStats(prev => {
      const totalCompleted = prev.totalCompletedWords + 1;
      const correct = prev.correctWords + (isCorrect ? 1 : 0);
      if (mode === "words" && totalCompleted >= wordLimit) setTimeout(() => endGame(), 0);
      return { 
        ...prev, 
        streak: isCorrect ? prev.streak + 1 : 0, 
        correctWords: correct, 
        totalCompletedWords: totalCompleted, 
        accuracy: Math.round((correct / totalCompleted) * 100) 
      };
    });
    
    setCurrentInput("");
    setCurrentIndex(prev => prev + 1);
  };

  const handleShare = async () => {
    if (!captureRef.current) return;
    try {
      const dataUrl = await toPng(captureRef.current, { cacheBust: true, backgroundColor: "#020617", pixelRatio: 2 });
      const link = document.createElement("a");
      link.download = `velocity-${Date.now()}.png`;
      link.click();
    } catch (err) {}
  };

  // --- RENDER ---
  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center selection:bg-theme-accent/30 font-sans">
      
      {/* 1440px Container - Perfect Scaling */}
      <div className="w-full max-w-[1440px] px-4 sm:px-8 lg:px-12 py-6 flex flex-col h-[100dvh] relative">
        
        {/* === HEADER === */}
        {/* Fades out seamlessly on type to maximize mobile viewport */}
        <header aria-hidden={isRunning} className={`flex flex-col lg:flex-row justify-between items-center gap-6 w-full transition-all duration-500 ease-out-expo ${isRunning ? 'opacity-0 translate-y-[-10px] pointer-events-none absolute' : 'opacity-100 translate-y-0 relative z-10 mb-8'}`}>
          
          <nav className="flex flex-wrap justify-center items-center gap-x-2 gap-y-3 text-[12px] font-bold tracking-widest uppercase text-theme-muted w-full lg:w-auto">
            
            {/* Control Pill */}
            <div className="flex bg-theme-surface/50 backdrop-blur-md p-1 rounded-2xl border border-[var(--border-subtle)]">
              {["time", "words"].map((m) => (
                <button 
                  key={m} 
                  onClick={() => setMode(m as GameMode)} 
                  className={`px-5 py-2 min-h-[44px] min-w-[44px] rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-theme-accent outline-none ${mode === m ? 'bg-theme-elevated text-theme-primary shadow-sm' : 'hover:text-theme-primary'}`}
                >
                  {m}
                </button>
              ))}
            </div>
            
            <div className="flex bg-theme-surface/50 backdrop-blur-md p-1 rounded-2xl border border-[var(--border-subtle)]">
              {mode === "time" 
                ? [15, 30, 60].map(t => <button key={t} onClick={() => setTimeLimit(t as TimeLimit)} className={`px-4 py-2 min-h-[44px] rounded-xl transition-all ${timeLimit === t ? 'text-theme-accent' : 'hover:text-theme-primary'}`}>{t}</button>)
                : [10, 25, 50].map(w => <button key={w} onClick={() => setWordLimit(w as WordLimit)} className={`px-4 py-2 min-h-[44px] rounded-xl transition-all ${wordLimit === w ? 'text-theme-accent' : 'hover:text-theme-primary'}`}>{w}</button>)
              }
            </div>
            
            <div className="flex bg-theme-surface/50 backdrop-blur-md p-1 rounded-2xl border border-[var(--border-subtle)]">
              {["easy", "medium", "hard"].map(l => (
                <button key={l} onClick={() => setDifficulty(l as DifficultyLevel)} className={`px-4 py-2 min-h-[44px] rounded-xl transition-all ${difficulty === l ? 'bg-theme-elevated text-theme-primary' : 'hover:text-theme-primary'}`}>{l}</button>
              ))}
            </div>
          </nav>

          <select 
            aria-label="Select Keyboard Sound"
            value={soundProfile} 
            onChange={(e) => setSoundProfile(e.target.value as SoundProfile)} 
            className="bg-transparent text-[12px] font-bold tracking-widest uppercase text-theme-muted outline-none cursor-pointer hover:text-theme-primary transition-colors appearance-none min-h-[44px] text-center w-full lg:w-auto"
          >
            <option className="bg-theme-elevated" value="topre">🔈 Topre</option>
            <option className="bg-theme-elevated" value="cherry">🔈 Cherry</option>
            <option className="bg-theme-elevated" value="membrane">🔈 Membrane</option>
          </select>
        </header>

        {/* === MAIN GAME AREA === */}
        {/* ERGONOMICS FIX: md:justify-start md:pt-[15vh] moves text to the optimal visual reading zone on desktop, avoids dead space above. Mobile uses justify-center. */}
        <main className="flex-1 w-full flex flex-col justify-center md:justify-start md:pt-[15vh] items-center relative z-20">
          
          <AnimatePresence mode="wait">
            {!isFinished ? (
              <motion.div 
                key="game" 
                variants={prefersReducedMotion ? {} : fadeSlideUp}
                initial="hidden" animate="visible" exit="exit"
                className="w-full max-w-5xl relative flex flex-col items-center"
              >
                
                {/* INVISIBLE INPUT OVERLAY
                  text-[16px] prevents iOS Zoom. autoCorrect="off" prevents OS lag. 
                */}
                <input 
                  ref={inputRef}
                  type="text" 
                  autoFocus 
                  value={currentInput} 
                  onChange={handleInput} 
                  className="absolute inset-0 w-full h-full opacity-0 z-50 cursor-default text-[16px] touch-manipulation" 
                  autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false"
                  onBlur={(e) => { 
                    // Do not steal focus on mobile to allow keyboard closing if needed, but strict on desktop
                    if (!isFinished && window.innerWidth > 1024) e.target.focus();
                  }} 
                />

                <div className={`w-full max-w-4xl mb-6 transition-opacity duration-300 pointer-events-none ${isRunning ? 'opacity-100' : 'opacity-30'}`}>
                   <StatsPanel stats={stats} />
                </div>
                
                <div className="w-full relative px-2 sm:px-4">
                  {words.length > 0 && (
                     <WordDisplay words={words} currentIndex={currentIndex} currentInput={currentInput} />
                  )}
                </div>

                {!isRunning && (
                  <div className="absolute top-[80%] text-theme-muted text-[11px] font-bold tracking-[0.2em] uppercase animate-pulse pointer-events-none w-full text-center">
                    Start Typing To Begin
                  </div>
                )}
              </motion.div>
            ) : (
              /* === PREMIUM RESULTS CARD === */
              <motion.div 
                key="results" 
                variants={prefersReducedMotion ? {} : fadeSlideUp}
                initial="hidden" animate="visible"
                className="w-full max-w-4xl glass-panel rounded-3xl p-6 sm:p-10 lg:p-14 flex flex-col items-center mt-4 md:mt-0"
              >
                <div ref={captureRef} className="w-full flex flex-col items-center bg-transparent">
                  
                  {(() => {
                    const rank = getPerformanceRank(stats.wpm, stats.accuracy);
                    return (
                      <div className="flex flex-col items-center text-center w-full">
                        <div className={`text-6xl sm:text-7xl mb-4 drop-shadow-2xl ${rank.glow}`}>{rank.emoji}</div>
                        <div className={`text-xl sm:text-3xl font-black uppercase tracking-[0.4em] ${rank.color} mb-12`}>
                          {rank.label}
                        </div>
                        
                        {/* Fluid Typography - Scales beautifully from mobile to 4K */}
                        <div className="flex justify-center gap-10 sm:gap-24 w-full mb-12">
                          <div className="flex flex-col items-center">
                            <span className="text-xs uppercase tracking-[0.2em] text-theme-muted mb-2 font-bold">WPM</span>
                            <span className="text-[clamp(3.5rem,8vw,6rem)] text-theme-primary font-black leading-none tracking-tighter">{stats.wpm}</span>
                          </div>
                          <div className="w-[1px] bg-[var(--border-strong)] self-stretch"></div>
                          <div className="flex flex-col items-center">
                            <span className="text-xs uppercase tracking-[0.2em] text-theme-muted mb-2 font-bold">Accuracy</span>
                            <span className="text-[clamp(3.5rem,8vw,6rem)] text-theme-primary font-black leading-none tracking-tighter">{stats.accuracy}<span className="text-2xl sm:text-4xl text-theme-muted ml-1">%</span></span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="w-full max-w-3xl mb-10">
                     <Sparkline data={wpmHistory} />
                  </div>
                  
                  {/* Heatmap Layout Constraint */}
                  <div className="w-full overflow-x-auto touch-pan-x overscroll-x-contain no-scrollbar py-4 mask-fade-edges -mx-6 px-6 sm:mx-0 sm:px-0">
                      <div className="min-w-[500px] sm:min-w-full flex justify-center">
                         <KeyboardHeatmap missedKeys={missedKeys} />
                      </div>
                  </div>
                </div>

                {/* Tactile Actions */}
                <div className="flex flex-col sm:flex-row justify-center gap-4 mt-8 w-full max-w-md mx-auto">
                  <button 
                    onClick={resetGame} 
                    className="flex-1 min-h-[48px] bg-theme-elevated hover:bg-theme-surface border border-[var(--border-strong)] text-theme-primary rounded-2xl font-bold text-xs uppercase tracking-[0.2em] transition-all duration-200 active:scale-95 focus-visible:ring-2 focus-visible:ring-theme-accent outline-none"
                  >
                     Next Test
                  </button>
                  <button 
                    onClick={handleShare} 
                    className="flex-1 min-h-[48px] bg-theme-accent/10 border border-theme-accent/30 text-theme-accent hover:bg-theme-accent/20 rounded-2xl font-bold text-xs uppercase tracking-[0.2em] transition-all duration-200 active:scale-95 shadow-glow-accent focus-visible:ring-2 focus-visible:ring-theme-accent outline-none"
                  >
                     Share Result
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer aria-hidden={isRunning} className={`w-full transition-opacity duration-500 mt-auto pt-8 ${isRunning ? 'opacity-0 pointer-events-none' : 'opacity-60 hover:opacity-100'}`}>
             {isFinished && <Leaderboard />}
        </footer>
      </div>
    </div>
  );
};