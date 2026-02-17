import { useEffect, useState } from "react";

type Theme = "dark" | "light" | "cyber";

export const ThemeSwitcher = () => {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem("theme") as Theme) || "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="flex gap-3 bg-theme-card p-2 rounded-full border border-slate-700/30 backdrop-blur-md shadow-lg transition-colors">
      <button 
        onClick={() => setTheme('dark')} 
        className={`w-6 h-6 rounded-full border-2 transition-transform ${theme === 'dark' ? 'scale-125 border-theme-primary' : 'border-slate-500 bg-slate-900'}`}
        aria-label="Dark Mode"
      />
      <button 
        onClick={() => setTheme('light')} 
        className={`w-6 h-6 rounded-full border-2 transition-transform ${theme === 'light' ? 'scale-125 border-theme-primary' : 'border-slate-400 bg-slate-100'}`}
        aria-label="Light Mode"
      />
      <button 
        onClick={() => setTheme('cyber')} 
        className={`w-6 h-6 rounded-full border-2 transition-transform ${theme === 'cyber' ? 'scale-125 border-theme-accent' : 'border-purple-800 bg-purple-950'}`}
        aria-label="Cyber Mode"
      />
    </div>
  );
};