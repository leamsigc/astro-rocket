
import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onComplete?: () => void;
  message?: string;
  duration?: number;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete, message = "INITIALIZING SYSTEMS", duration = 2000 }) => {
  const [dots, setDots] = useState("");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    
    const dotInterval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? "" : prev + ".");
    }, 400);

    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - start;
      const p = Math.min(100, (elapsed / duration) * 100);
      setProgress(p);
      
      if (elapsed >= duration) {
        clearInterval(progressInterval);
        if (onComplete) onComplete();
      }
    }, 16);

    return () => {
      clearInterval(dotInterval);
      clearInterval(progressInterval);
    };
  }, [onComplete, duration]);

  return (
    <div className="fixed inset-0 z-[999] bg-[#020617] flex flex-col items-center justify-center overflow-hidden">
      {/* Hyperspace Tunnel Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 40 }).map((_, i) => (
          <div 
            key={i} 
            className="absolute bg-cyan-400 rounded-full"
            style={{
              width: `${Math.random() * 2 + 1}px`,
              height: `${Math.random() * 80 + 20}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              opacity: Math.random() * 0.5 + 0.2,
              animation: `warp ${Math.random() * 0.5 + 0.3}s linear infinite`,
              animationDelay: `${Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes warp {
          0% { transform: translateY(-100vh) scaleY(1); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(100vh) scaleY(2); opacity: 0; }
        }
      `}</style>

      {/* Center UI */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="w-24 h-24 mb-8 border-t-4 border-r-4 border-cyan-500 rounded-full animate-spin shadow-[0_0_30px_rgba(6,182,212,0.5)]" />
        
        <h2 className="text-2xl font-orbitron font-bold text-cyan-400 tracking-[0.3em] mb-2 drop-shadow-md">
          {message}{dots}
        </h2>
        
        <div className="w-64 h-1 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
          <div 
            className="h-full bg-cyan-500 transition-all duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="mt-4 text-[10px] text-slate-500 font-bold uppercase tracking-[0.5em]">
          Syncing Neural Link • {duration / 1000}s Loading Sequence
        </div>
      </div>

      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-600/10 blur-[150px] rounded-full" />
    </div>
  );
};

export default LoadingScreen;
