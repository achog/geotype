import { TypingEngine } from './components/TypingEngine';
import { ThemeSwitcher } from './components/ThemeSwitcher';

function App() {
  return (
    <main className="w-full min-h-screen p-8 flex flex-col items-center justify-center transition-colors duration-500">
      
      {/* Header Area */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-12">
        <div>
          <h1 className="text-4xl font-black tracking-tighter italic text-theme-primary">
            VELOCITY<span className="text-theme-text">//</span>INTEGRITY
          </h1>
          <p className="text-theme-text opacity-50 tracking-widest text-sm mt-1 uppercase font-bold">
            Kinetic Typing Engine
          </p>
        </div>
        
        <ThemeSwitcher />
      </div>
      
      <TypingEngine />
    </main>
  );
}

export default App;