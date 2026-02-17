import { motion, type Variants } from "framer-motion";

interface HeatmapProps {
  missedKeys?: Record<string, number>;
}

const geoLayout = [
  ["ჭ", "ღ", "თ", "ჟ", "შ", "ჩ", "ძ"],
  ["ქ", "წ", "ე", "რ", "ტ", "ყ", "უ", "ი", "ო", "პ"],
  ["ა", "ს", "დ", "ფ", "გ", "ჰ", "ჯ", "კ", "ლ"],
  ["ზ", "ხ", "ც", "ვ", "ბ", "ნ", "მ"]
];

const container: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { staggerChildren: 0.01 } }
};

const item: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1 }
};

export const KeyboardHeatmap = ({ missedKeys = {} }: HeatmapProps) => {
  // Debug: შეამოწმე ბრაუზერის კონსოლში (F12) აჩვენებს თუ არა მონაცემებს
  console.log("Heatmap data:", missedKeys);

  const missValues = Object.values(missedKeys);
  const maxMisses = missValues.length > 0 ? Math.max(...missValues) : 1;

  return (
    <div className="w-full flex flex-col items-center justify-center my-6">
      <p className="text-theme-text opacity-30 text-[10px] uppercase tracking-[0.3em] mb-4 font-black">
        Analytics // Accuracy Heatmap
      </p>
      
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-1.5 bg-black/40 p-5 rounded-[2rem] border border-white/5 shadow-2xl backdrop-blur-md"
      >
        {geoLayout.map((row, rowIdx) => (
          <div key={rowIdx} className="flex justify-center gap-1.5">
            {row.map((key) => {
              const misses = missedKeys[key] || 0;
              const intensity = misses / maxMisses;
              
              let bgColor = "bg-slate-800/30";
              let textColor = "text-slate-500";
              let borderColor = "border-white/5";

              if (misses > 0) {
                textColor = "text-white";
                if (intensity > 0.7) { bgColor = "bg-red-500"; borderColor = "border-red-400"; }
                else if (intensity > 0.3) { bgColor = "bg-orange-500"; borderColor = "border-orange-400"; }
                else { bgColor = "bg-yellow-500/80"; borderColor = "border-yellow-400"; }
              }

              return (
                <motion.div
                  variants={item}
                  key={key}
                  className={`relative w-10 h-10 flex items-center justify-center rounded-xl font-bold border transition-all duration-500 ${bgColor} ${textColor} ${borderColor}`}
                >
                  <span className="text-sm">{key}</span>
                  {misses > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] text-black font-black shadow-lg">
                      {misses}
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>
        ))}
      </motion.div>
    </div>
  );
};