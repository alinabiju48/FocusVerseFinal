
import React, { useState, useEffect } from 'react';

interface PomodoroTimerProps {
  onSessionComplete?: () => void;
}

type TimerMode = 'work' | 'break' | 'custom';

const PomodoroTimer: React.FC<PomodoroTimerProps> = ({ onSessionComplete }) => {
  const WORK_TIME = 25 * 60;
  const BREAK_TIME = 5 * 60;
  
  const [mode, setMode] = useState<TimerMode>('work');
  const [customMinutes, setCustomMinutes] = useState(15);
  const [timeLeft, setTimeLeft] = useState(WORK_TIME);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play().catch(() => {});
      if (onSessionComplete) onSessionComplete();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, onSessionComplete]);

  const switchMode = (newMode: TimerMode) => {
    setIsActive(false);
    setMode(newMode);
    if (newMode === 'work') setTimeLeft(WORK_TIME);
    else if (newMode === 'break') setTimeLeft(BREAK_TIME);
    else setTimeLeft(customMinutes * 60);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value) || 1;
    setCustomMinutes(val);
    if (mode === 'custom') {
      setIsActive(false);
      setTimeLeft(val * 60);
    }
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    if (mode === 'work') setTimeLeft(WORK_TIME);
    else if (mode === 'break') setTimeLeft(BREAK_TIME);
    else setTimeLeft(customMinutes * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentMax = mode === 'work' ? WORK_TIME : mode === 'break' ? BREAK_TIME : customMinutes * 60;
  const progress = (currentMax - timeLeft) / currentMax * 100;

  const getThemeColor = () => {
    if (mode === 'work') return '#4f46e5'; // indigo-600
    if (mode === 'break') return '#059669'; // emerald-600
    return '#7c3aed'; // violet-600
  };

  return (
    <div className="glass-white rounded-[3rem] p-10 flex flex-col items-center justify-center w-full max-w-md shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white/50 transition-all">
      <div className="flex gap-2 mb-10 bg-slate-100/50 p-1.5 rounded-2xl w-full">
        {(['work', 'break', 'custom'] as TimerMode[]).map((m) => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`flex-1 py-2.5 text-[10px] uppercase tracking-[0.15em] font-bold rounded-xl transition-all ${
              mode === m 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === 'custom' && (
        <div className="mb-8 w-full flex items-center justify-between px-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <label className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Minutes</label>
          <input 
            type="number" 
            value={customMinutes} 
            onChange={handleCustomChange}
            min="1"
            max="120"
            className="bg-transparent text-slate-900 font-bold text-sm w-12 text-center focus:outline-none"
          />
        </div>
      )}

      <div className="relative w-72 h-72 flex items-center justify-center mb-10">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="144"
            cy="144"
            r="136"
            stroke="rgba(0,0,0,0.03)"
            strokeWidth="6"
            fill="transparent"
          />
          <circle
            cx="144"
            cy="144"
            r="136"
            stroke={getThemeColor()}
            strokeWidth="6"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 136}
            strokeDashoffset={2 * Math.PI * 136 * (1 - progress / 100)}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-7xl font-bold text-slate-900 tracking-tighter tabular-nums">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 mt-2">
            {isActive ? 'Session Active' : 'Paused'}
          </span>
        </div>
      </div>

      <div className="flex gap-4 w-full">
        <button
          onClick={toggleTimer}
          className={`flex-1 py-5 rounded-[2rem] font-bold transition-all shadow-xl active:scale-95 ${
            isActive 
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 shadow-slate-200/50' 
              : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-200'
          }`}
        >
          {isActive ? 'Pause Session' : 'Start Focus'}
        </button>
        <button
          onClick={resetTimer}
          className="p-5 rounded-[2rem] bg-white text-slate-400 border border-slate-100 hover:text-slate-900 hover:border-slate-200 shadow-lg active:scale-95 transition-all"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default PomodoroTimer;
