
import React from 'react';
import { Mission } from '../types';
import { MISSIONS } from '../constants';

interface MissionSelectViewProps {
  onStartMission: (mission: Mission) => void;
  onLeave: () => void;
  onOpenStore: () => void;
}

const MissionSelectView: React.FC<MissionSelectViewProps> = ({ onStartMission, onLeave, onOpenStore }) => {
  return (
    <div className="relative flex flex-col items-center w-full px-6 py-8 space-y-12 h-full overflow-y-auto bg-[#020617] scroll-smooth">
      
      {/* Space Background Layer */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Stars */}
        {Array.from({ length: 100 }).map((_, i) => (
          <div 
            key={`star-${i}`}
            className="absolute bg-white rounded-full animate-pulse"
            style={{
              width: Math.random() * 2 + 'px',
              height: Math.random() * 2 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              opacity: Math.random(),
              animationDelay: Math.random() * 5 + 's'
            }}
          />
        ))}
        {/* Drifting Asteroids */}
        {Array.from({ length: 6 }).map((_, i) => (
          <div 
            key={`ast-drift-${i}`}
            className="absolute asteroid-drift opacity-20"
            style={{
              top: Math.random() * 100 + '%',
              left: Math.random() * -20 + '%',
              animationDuration: (20 + Math.random() * 20) + 's',
              animationDelay: (i * -4) + 's'
            }}
          >
            <div className="w-16 h-16 bg-slate-700 rounded-lg transform rotate-45 border border-slate-600 shadow-2xl" />
          </div>
        ))}
      </div>

      <div className="text-center mt-12 relative z-10">
        <h1 className="text-6xl font-orbitron font-bold tracking-tighter text-green-400">MISSION LOG</h1>
        <p className="text-slate-500 tracking-[0.4em] uppercase font-bold mt-2">Operational Directives</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl px-4 relative z-10">
        {MISSIONS.map((mission) => (
          <button
            key={mission.id}
            onClick={() => onStartMission(mission)}
            className="group relative flex flex-col p-8 bg-slate-900/80 border-2 border-slate-800 hover:border-green-400 rounded-[2.5rem] text-left transition-all hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-sm"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 blur-3xl rounded-full -mr-10 -mt-10 group-hover:bg-green-500/10 transition-all" />
            <div className="flex justify-between items-start mb-4 relative">
              <span className="font-orbitron font-bold text-2xl text-slate-100 group-hover:text-green-400 transition-colors uppercase tracking-tight">
                {mission.name}
              </span>
              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-green-500">
                 →
              </div>
            </div>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed relative line-clamp-2">
              {mission.description}
            </p>
            <div className="mt-auto flex items-center justify-between relative pt-4 border-t border-slate-800">
              <span className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest">REWARD: 🪙 {mission.rewardCoins}</span>
              <span className="text-[10px] text-slate-600 font-bold uppercase">FILE: {mission.id}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center py-20 relative z-10 w-full">
        <div className="text-slate-700 text-[10px] font-bold uppercase tracking-[0.5em] mb-8 animate-pulse">End of Missions Log — Scroll Up to Browse</div>
        <div className="flex space-x-6">
          <button onClick={onLeave} className="px-12 py-5 bg-red-950/20 border-2 border-red-500/40 text-red-500 rounded-[2rem] font-bold uppercase tracking-widest hover:bg-red-500/20 transition-all shadow-lg hover:shadow-red-500/10">Abort Command</button>
          <button onClick={onOpenStore} className="px-12 py-5 bg-blue-950/20 border-2 border-blue-500/40 text-blue-500 rounded-[2rem] font-bold uppercase tracking-widest hover:bg-blue-500/20 transition-all shadow-lg hover:shadow-blue-500/10">Arsenal Store</button>
        </div>
        <div className="mt-12 text-slate-500 text-[8px] uppercase tracking-widest">Pilot Authorization Required to Leave Area</div>
      </div>
    </div>
  );
};

export default MissionSelectView;
