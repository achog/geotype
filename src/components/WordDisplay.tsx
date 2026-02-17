import { motion } from "framer-motion";
import { useRef, useEffect, useState } from "react";
import type { WordState } from "../types";

interface WordDisplayProps {
  words: WordState[];
  currentIndex: number;
  currentInput: string;
}

export const WordDisplay = ({ words, currentIndex, currentInput }: WordDisplayProps) => {
  const [xOffset, setXOffset] = useState(0);
  
  // Refs to measure exact pixel widths dynamically
  const containerRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const calculateOffset = () => {
      const container = containerRef.current;
      const activeWord = wordRefs.current[currentIndex];

      if (container && activeWord) {
        const containerWidth = container.offsetWidth;
        const wordLeft = activeWord.offsetLeft;
        const wordWidth = activeWord.offsetWidth;
        
        const targetX = (containerWidth / 2) - wordLeft - (wordWidth / 2);
        setXOffset(targetX);
      }
    };

    // გამოვთვალოთ მაშინვე
    calculateOffset();

    // 🔥 დავამატოთ Event Listener ეკრანის ზომის შეცვლისთვის (რესპონსიულობისთვის)
    window.addEventListener("resize", calculateOffset);
    return () => window.removeEventListener("resize", calculateOffset);

  }, [currentIndex, words, currentInput]); // 🔥 დაემატა currentInput

  return (
    <div ref={containerRef} className="relative w-full h-32 overflow-hidden flex items-center mask-linear-fade">
      <motion.div
        className="flex gap-6 whitespace-nowrap absolute left-0"
        animate={{ x: xOffset }}
        transition={{ type: "spring", stiffness: 250, damping: 30, mass: 0.8 }}
      >
        {words.map((wordObj, i) => {
          const isActive = i === currentIndex;
          const typedChars = isActive ? currentInput.split('') : wordObj.typed.split('');
          const targetChars = wordObj.original.split('');
          const extraChars = typedChars.slice(targetChars.length);

          return (
            <div 
              key={i} 
              ref={(el) => { wordRefs.current[i] = el; }}
              // 🔥 დაემატა "relative" კლასი, რომ კურსორი არ გაფრინდეს გვერდზე
              className={`relative text-2xl md:text-4xl font-mono tracking-wide transition-opacity duration-300 ${
                isActive ? "opacity-100 scale-110 drop-shadow-lg" : "opacity-30"
              }`}
            >
              {targetChars.map((char, charIdx) => {
                const typedChar = typedChars[charIdx];
                let charClass = "text-slate-500"; 
                
                if (typedChar) {
                  charClass = typedChar === char 
                    ? "text-theme-accent drop-shadow-[0_0_8px_var(--accent)]" 
                    : "text-red-500 bg-red-500/20 rounded-sm";
                }

                return (
                  <span key={charIdx} className={`relative ${charClass}`}>
                    {/* Dynamic Cursor Injection */}
                    {isActive && typedChars.length === charIdx && (
                      <motion.span
                        layoutId="cursor"
                        className="absolute left-0 -bottom-1 w-full h-[3px] bg-theme-primary shadow-[0_0_8px_var(--primary)]"
                        animate={{ opacity: [1, 0] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                      />
                    )}
                    {char}
                  </span>
                );
              })}
              
              {/* Extra Chars (Red Block) */}
              {extraChars.map((char, eIdx) => (
                <span key={`extra-${eIdx}`} className="text-red-200 bg-red-600/50 rounded-sm px-1">
                  {char}
                </span>
              ))}

              {/* Cursor fallback for when you type extra characters */}
              {isActive && typedChars.length >= targetChars.length && (
                 <motion.span
                    layoutId="cursor"
                    className="absolute -bottom-1 right-0 w-3 h-[3px] bg-theme-primary shadow-[0_0_8px_var(--primary)]"
                    animate={{ opacity: [1, 0] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                  />
              )}
            </div>
          );
        })}
      </motion.div>
    </div>
  );
};