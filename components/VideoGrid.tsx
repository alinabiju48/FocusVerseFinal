
import React from 'react';
import { User } from '../types';

interface VideoGridProps {
  participants: User[];
}

const VideoGrid: React.FC<VideoGridProps> = ({ participants }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 overflow-y-auto max-h-full">
      {participants.map((p, idx) => (
        <div key={p.id} className="relative aspect-video rounded-2xl overflow-hidden glass group ring-1 ring-white/10 hover:ring-indigo-500/50 transition-all shadow-xl">
          {/* Simulated Video Feed */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 to-black/60" />
          <img 
            src={`https://picsum.photos/seed/${p.id}/400/225`} 
            alt={p.name} 
            className="w-full h-full object-cover opacity-80"
          />
          
          <div className="absolute bottom-3 left-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-white text-xs font-medium drop-shadow-md">{p.name} {idx === 0 && '(You)'}</span>
          </div>

          <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white backdrop-blur-sm">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
          </div>
        </div>
      ))}
      
      {participants.length === 1 && (
        <div className="aspect-video rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-white/30 p-6 text-center">
          <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 01-9-3.5M15 7a3 3 0 11-5.197-3.036M19.5 12a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
          </svg>
          <span className="text-xs">Waiting for others to join...</span>
          <button className="mt-4 px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-[10px] uppercase font-bold tracking-wider transition-colors">
            Invite Friends
          </button>
        </div>
      )}
    </div>
  );
};

export default VideoGrid;
