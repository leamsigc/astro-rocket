
import React, { useEffect, useState } from 'react';
import { AstronautIcon } from './PixelArt';

interface StoreEntryProps {
  onComplete: () => void;
  isMission?: boolean;
}

const StoreEntry: React.FC<StoreEntryProps> = ({ onComplete, isMission }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = isMission ? 2500 : 4000;
    const start = Date.now();
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const p = Math.min(1, elapsed / duration);
      setProgress(p);
      
      if (p >= 1) {
        clearInterval(interval);
        onComplete();
      }
    }, 16);

    return () => clearInterval(interval);
  }, [onComplete, isMission]);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#020617] text-white z-[1000] select-none">
      
      {/* Background: Space with Nebula and Stars */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-[#020617] via-[#0f172a] to-[#1e1b4b] opacity-80" />
        <div className="absolute top-[10%] left-[15%] w-[40%] h-[30%] bg-blue-500/10 blur-[100px] rounded-full" />
        <div className="absolute bottom-[20%] right-[10%] w-[50%] h-[40%] bg-purple-500/5 blur-[120px] rounded-full" />
        
        {/* Shimmering Stars */}
        {Array.from({ length: 150 }).map((_, i) => (
          <div 
            key={`star-${i}`} 
            className="absolute bg-white rounded-full animate-pulse" 
            style={{ 
              left: `${(i * 17.3) % 100}%`, 
              top: `${(i * 23.9) % 100}%`, 
              width: Math.random() > 0.8 ? '2px' : '1px', 
              height: Math.random() > 0.8 ? '2px' : '1px',
              opacity: Math.random() * 0.7,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${2 + Math.random() * 3}s`
            }} 
          />
        ))}

        {/* Planet Earth */}
        <div className="absolute top-[15%] right-[15%] w-48 h-48 rounded-full overflow-hidden shadow-[0_0_60px_rgba(59,130,246,0.4)] border-2 border-white/10">
           {/* Simple Pixel-Art Earth Recreation */}
           <div className="absolute inset-0 bg-[#2563eb]" />
           {/* Clouds and Land placeholders */}
           <div className="absolute top-[10%] left-[20%] w-[30%] h-[20%] bg-[#166534] rounded-full rotate-45" />
           <div className="absolute bottom-[15%] right-[25%] w-[40%] h-[25%] bg-[#15803d] rounded-full -rotate-12" />
           <div className="absolute top-[30%] right-[10%] w-[20%] h-[15%] bg-[#f8fafc] opacity-40 rounded-full" />
           <div className="absolute bottom-[40%] left-[10%] w-[25%] h-[10%] bg-[#f8fafc] opacity-30 rounded-full" />
           {/* Atmosphere Glow */}
           <div className="absolute inset-0 shadow-[inset_-20px_-20px_40px_rgba(0,0,0,0.5)]" />
        </div>
      </div>

      {/* Mock HUD Top Bar */}
      <div className="relative z-50 w-full flex justify-between items-center px-12 pt-8 font-orbitron">
        <div className="flex flex-col">
          <span className="text-slate-400 text-[10px] font-bold tracking-[0.2em] mb-1">SCORE:</span>
          <span className="text-2xl text-green-400 font-bold tracking-tighter">2049</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-slate-400 text-[10px] font-bold tracking-[0.2em] mb-1">OXYGEN:</span>
          <div className="flex items-center space-x-2">
            <div className="w-32 h-2 bg-slate-900 border border-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 w-[85%]" />
            </div>
            <span className="text-sm text-green-400 font-bold">85%</span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-slate-400 text-[10px] font-bold tracking-[0.2em] mb-1">LIVES:</span>
          <span className="text-2xl text-white font-bold tracking-tighter">3</span>
        </div>
      </div>

      {/* Lunar Surface and Characters */}
      <div className="absolute bottom-0 w-full h-[60%] z-10">
        
        {/* Ground Surface */}
        <div className="absolute bottom-0 w-full h-[80%] bg-[#475569] border-t-4 border-[#64748b]">
           {/* Craters */}
           <div className="absolute top-[10%] left-[5%] w-40 h-16 bg-[#334155] rounded-full border-b-4 border-[#1e293b] opacity-60" />
           <div className="absolute top-[30%] left-[40%] w-24 h-8 bg-[#334155] rounded-full border-b-2 border-[#1e293b] opacity-40" />
           <div className="absolute top-[20%] right-[10%] w-32 h-12 bg-[#334155] rounded-full border-b-4 border-[#1e293b] opacity-50" />
           <div className="absolute bottom-[20%] right-[30%] w-56 h-20 bg-[#334155] rounded-full border-b-8 border-[#1e293b] opacity-60" />
           
           {/* Terrain Lines */}
           <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'linear-gradient(45deg, #000 25%, transparent 25%, transparent 75%, #000 75%, #000), linear-gradient(45deg, #000 25%, transparent 25%, transparent 75%, #000 75%, #000)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px' }} />
        </div>

        {/* Bench & Sitting Astronaut */}
        <div className="absolute bottom-[35%] left-1/2 -translate-x-1/2 w-[500px] flex justify-center">
            {/* Shadow */}
            <div className="absolute bottom-[-10px] left-[-20px] w-[200px] h-20 bg-black/40 blur-xl rounded-full" />
            
            {/* The Bench */}
            <div className="relative w-[380px] h-32 bg-[#cbd5e1] border-2 border-slate-400 rounded-3xl overflow-hidden shadow-2xl flex flex-col group">
               {/* Glowing Top Surface */}
               <div className="absolute top-0 w-full h-1/2 bg-cyan-400/20 border-b border-cyan-400/40" />
               <div className="absolute bottom-0 w-full h-1 bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.8)]" />
               {/* Side Neon Rails */}
               <div className="absolute left-2 top-2 bottom-2 w-1 bg-cyan-300 rounded-full" />
               <div className="absolute right-2 top-2 bottom-2 w-1 bg-cyan-300 rounded-full" />
            </div>

            {/* Astronaut Sitting */}
            <div className="absolute bottom-[10px] left-[180px] z-20">
               <AstronautIcon size={6} pose="sitting" />
            </div>
        </div>
      </div>

      {/* Footer: Shop Loading Bar */}
      <div className="relative z-[100] mt-auto mb-20 px-12 flex flex-col items-center">
        <div className="w-full max-w-2xl bg-slate-950/80 backdrop-blur-md border border-slate-800 p-8 rounded-[2rem] shadow-2xl">
           <div className="flex justify-between items-center mb-4">
              <span className="text-cyan-400 font-orbitron text-xs font-bold tracking-[0.4em] animate-pulse">
                 {isMission ? 'PREPARING DEPLOYMENT' : 'ESTABLISHING HANGAR LINK'}
              </span>
              <span className="text-white font-orbitron text-sm font-bold">
                 {Math.floor(progress * 100)}%
              </span>
           </div>
           
           <div className="relative h-2 bg-slate-900 rounded-full border border-slate-800 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cyan-600 via-cyan-400 to-white transition-all duration-300 ease-out"
                style={{ width: `${progress * 100}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-full animate-loading-shimmer" />
           </div>
           
           <div className="mt-4 flex justify-center space-x-6 text-[8px] text-slate-600 font-bold uppercase tracking-[0.6em]">
              <span>SECURE ACCESS</span>
              <span>•</span>
              <span>BIO-ID VERIFIED</span>
              <span>•</span>
              <span>UPLOADING GEAR</span>
           </div>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-loading-shimmer {
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  );
};

export default StoreEntry;
