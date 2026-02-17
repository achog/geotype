// src/components/Sparkline.tsx

interface SparklineProps {
  data: number[]; // Array of WPM integers recorded every second
  width?: number;
  height?: number;
}

export const Sparkline = ({ data, width = 400, height = 100 }: SparklineProps) => {
  if (data.length <= 1) return null; // Need at least 2 points to draw a line

  const padding = 10;
  const maxWpm = Math.max(...data, 1); 
  const minWpm = Math.min(...data, 0);

  // Map data points to SVG coordinates
  const points = data.map((wpm, index) => {
    const x = (index / (data.length - 1)) * (width - padding * 2) + padding;
    const y = height - padding - ((wpm - minWpm) / (maxWpm - minWpm)) * (height - padding * 2);
    return `${x},${y}`;
  }).join(" ");

  // Create a polygon for the under-chart gradient
  const fillPoints = `${padding},${height} ${points} ${width - padding},${height}`;

  return (
    <div className="relative w-full flex flex-col items-center mt-8">
      <h3 className="text-slate-500 text-xs uppercase tracking-widest mb-4 font-bold">Performance History</h3>
      
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-lg drop-shadow-xl overflow-visible">
        <defs>
          <linearGradient id="lineGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(59,130,246,0.5)" /> {/* Blue-500 */}
            <stop offset="100%" stopColor="rgba(59,130,246,0)" />
          </linearGradient>
        </defs>

        {/* Subtle gradient fill */}
        <polygon points={fillPoints} fill="url(#lineGradient)" opacity="0.4" />
        
        {/* The hard WPM line */}
        <polyline
          points={points}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]"
        />
      </svg>
    </div>
  );
};