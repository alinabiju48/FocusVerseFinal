
import React, { useRef, useState, useEffect } from 'react';
import { AMBIANCE_OPTIONS, SOUND_OPTIONS } from '../constants';
import { AmbianceType, SoundType } from '../types';

interface AmbianceControlsProps {
  currentAmbiance: AmbianceType;
  onAmbianceChange: (type: AmbianceType) => void;
}

const AmbianceControls: React.FC<AmbianceControlsProps> = ({ currentAmbiance, onAmbianceChange }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentSound, setCurrentSound] = useState<SoundType>(SoundType.NONE);
  const [volume, setVolume] = useState(0.4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (currentSound === SoundType.NONE) {
      audio.pause();
      setIsPlaying(false);
      setHasError(false);
      return;
    }

    const config = SOUND_OPTIONS.find(s => s.type === currentSound);
    if (config?.audioUrl) {
      if (audio.src !== config.audioUrl) {
        setHasError(false);
        audio.src = config.audioUrl;
        audio.load();
      }

      if (isPlaying) {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            setIsPlaying(false);
          });
        }
      } else {
        audio.pause();
      }
    }
  }, [currentSound, isPlaying]);

  const handleSoundSelect = (type: SoundType) => {
    if (currentSound === type) {
      setCurrentSound(SoundType.NONE);
      setIsPlaying(false);
    } else {
      setCurrentSound(type);
      setIsPlaying(true);
      setHasError(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <audio ref={audioRef} loop preload="auto" onError={() => { setHasError(true); setIsPlaying(false); }} />
      
      {/* Background Section */}
      <div className="glass-white rounded-3xl p-6 shadow-xl border border-white/40">
        <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-[0.2em] mb-4 flex items-center gap-2">
          Visual Environment
        </h3>
        <div className="grid grid-cols-5 gap-3">
          {AMBIANCE_OPTIONS.map((option) => (
            <button
              key={option.type}
              onClick={() => onAmbianceChange(option.type)}
              className={`group relative rounded-xl overflow-hidden aspect-square border-2 transition-all ${
                currentAmbiance === option.type ? 'border-indigo-600 scale-105 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              title={option.label}
            >
              <img src={option.imageUrl} alt={option.label} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Audio Section */}
      <div className="glass-white rounded-3xl p-6 shadow-xl border border-white/40">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-[0.2em]">
            Zen Audio
          </h3>
          <div className="flex items-center gap-2">
            {hasError && <span className="text-[8px] text-red-500 font-bold uppercase animate-pulse">Error Loading</span>}
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={currentSound === SoundType.NONE}
              className={`p-2 rounded-xl transition-all ${isPlaying ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-100 text-slate-400 disabled:opacity-30'}`}
            >
              {isPlaying ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              ) : (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 mb-6">
          {SOUND_OPTIONS.map((sound) => (
            <button
              key={sound.type}
              onClick={() => handleSoundSelect(sound.type)}
              className={`flex items-center gap-4 p-3.5 rounded-2xl border transition-all text-left ${
                currentSound === sound.type 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-900 shadow-sm' 
                  : 'bg-slate-50 border-transparent text-slate-500 hover:bg-slate-100'
              }`}
            >
              <span className="text-xl">{sound.icon}</span>
              <span className="text-xs font-bold flex-1 tracking-wide">{sound.label}</span>
              {currentSound === sound.type && isPlaying && !hasError && (
                <div className="flex gap-0.5 items-end h-3">
                  <div className="w-0.5 bg-indigo-600 animate-[bounce_1s_infinite]" />
                  <div className="w-0.5 bg-indigo-600 animate-[bounce_1.2s_infinite]" />
                  <div className="w-0.5 bg-indigo-600 animate-[bounce_0.8s_infinite]" />
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-[10px] text-slate-400 uppercase font-bold tracking-widest">
            <span>Audio Level</span>
            <span>{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
      </div>
    </div>
  );
};

export default AmbianceControls;
