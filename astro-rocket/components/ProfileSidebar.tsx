
import React, { useState } from 'react';
import { GameState } from '../types';
import { AstronautIcon, PixelArt } from './PixelArt';
import { EQUIPMENT, COSMETICS, INITIAL_SKINS } from '../constants';

interface ProfileSidebarProps {
  gameState: GameState;
  isOpen: boolean;
  onClose: () => void;
  onCustomize: () => void;
}

const ProfileSidebar: React.FC<ProfileSidebarProps> = ({ gameState, isOpen, onClose, onCustomize }) => {
  // Local state to handle "Save/Cancel" if we were editing things in the sidebar
  // For now, it acts as a confirmation for the current session view.
  const [hasChanges, setHasChanges] = useState(false);

  const ownedSkins = gameState.skins.filter(s => s.unlocked);
  const ownedEquip = EQUIPMENT.filter(e => gameState.ownedEquipmentIds.includes(e.id));
  const ownedCosm = COSMETICS.filter(c => gameState.ownedCosmeticIds.includes(c.id));

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/80 backdrop-blur-md z-[101] transition-opacity duration-500 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div className={`fixed top-0 left-0 h-full w-[28rem] bg-slate-950 border-r border-slate-800 z-[102] transition-transform duration-500 shadow-[20px_0_50px_rgba(0,0,0,0.5)] flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Header - Fixed */}
        <div className="p-8 border-b border-slate-800 bg-slate-900/50 relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600" />
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-orbitron font-bold text-white tracking-tighter">PILOT DOSSIER</h2>
              <p className="text-[10px] text-slate-500 uppercase tracking-[0.4em] font-bold mt-1">Classification: Alpha Vanguard</p>
            </div>
            <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all">✕</button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-10 scrollbar-hide pb-32">
          
          {/* Quick Action: Customize */}
          <button 
            onClick={onCustomize}
            className="w-full p-6 bg-gradient-to-br from-cyan-600 to-indigo-700 rounded-[2rem] border border-white/20 shadow-xl hover:shadow-cyan-500/30 transition-all transform hover:-translate-y-1 active:scale-95 group"
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <span className="block text-sm font-orbitron font-bold text-white uppercase tracking-widest">Recalibrate Unit</span>
                <span className="text-[10px] text-cyan-200 font-bold uppercase tracking-widest opacity-70">Visor & Hardware Config</span>
              </div>
              <div className="text-right">
                <span className="block text-xs font-bold text-white">🪙 5</span>
                <span className="text-[8px] text-cyan-100 uppercase opacity-60">Credits</span>
              </div>
            </div>
          </button>

          {/* Character Preview */}
          <div className="flex flex-col items-center p-10 bg-slate-900/40 rounded-[3rem] border border-slate-800 shadow-inner relative group">
             <div className="transform scale-150 transition-transform group-hover:scale-[1.6] duration-700">
               <AstronautIcon size={12} buttons={gameState.astroButtons} visorPixels={gameState.astronautGlassPixels} diagonal={true} suitStyle={gameState.astroSuitStyle || 'metal'} />
             </div>
             <div className="mt-12 grid grid-cols-3 gap-3">
               {gameState.astroButtons.map((b, i) => (
                  <div key={i} className="w-8 h-8 rounded-xl border-2 border-slate-800 flex items-center justify-center shadow-inner overflow-hidden" style={{ backgroundColor: b || 'transparent' }}>
                    {!b && <div className="w-full h-full bg-slate-900/50" />}
                  </div>
               ))}
             </div>
             <div className="mt-6 text-[9px] text-slate-600 font-bold uppercase tracking-[0.3em]">Unit Status: Optimal</div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-2 gap-4">
             <div className="flex flex-col p-6 bg-slate-900/60 rounded-3xl border border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 font-bold mb-1 tracking-widest">Personal Best</span>
                <span className="text-3xl font-orbitron text-blue-400">{gameState.highScore}</span>
             </div>
             <div className="flex flex-col p-6 bg-slate-900/60 rounded-3xl border border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 font-bold mb-1 tracking-widest">Net Worth</span>
                <span className="text-3xl font-orbitron text-yellow-500">🪙 {gameState.coins}</span>
             </div>
          </div>

          {/* Inventory Breakdown */}
          <div className="space-y-6">
             <h3 className="text-xs font-orbitron font-bold text-slate-400 uppercase tracking-[0.3em] pl-2 border-l-2 border-cyan-500">Hangar Inventory</h3>
             
             {/* Skins */}
             <div className="space-y-3">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest px-2">Hull Plating ({ownedSkins.length})</span>
                <div className="grid grid-cols-5 gap-2">
                  {ownedSkins.map(s => (
                    <div key={s.id} title={s.name} className="aspect-square rounded-lg border border-slate-700 p-1 flex items-center justify-center bg-slate-900 shadow-sm" style={{ borderColor: s.frameColor }}>
                       <div className="w-full h-full rounded-sm" style={{ backgroundColor: s.color }} />
                    </div>
                  ))}
                </div>
             </div>

             {/* Equipment */}
             <div className="space-y-3">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest px-2">Tactical Gear ({ownedEquip.length})</span>
                <div className="grid grid-cols-5 gap-2">
                  {ownedEquip.map(e => (
                    <div key={e.id} title={e.name} className="aspect-square rounded-lg border border-slate-800 p-1 flex items-center justify-center bg-slate-900">
                       <PixelArt pattern={e.icon} size={4} color="#22d3ee" />
                    </div>
                  ))}
                </div>
             </div>

             {/* Cosmetics */}
             <div className="space-y-3">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest px-2">Astro Accents ({ownedCosm.length})</span>
                <div className="grid grid-cols-5 gap-2">
                  {ownedCosm.map(c => (
                    <div key={c.id} title={c.name} className="aspect-square rounded-lg border border-slate-800 p-1 flex items-center justify-center bg-slate-900">
                       <PixelArt pattern={c.icon} size={4} color={c.color || "#ffffff"} />
                    </div>
                  ))}
                </div>
             </div>
          </div>
        </div>

        {/* Footer Actions - Fixed */}
        <div className="p-8 border-t border-slate-800 bg-slate-900/90 backdrop-blur-md flex flex-col space-y-3">
          <div className="flex space-x-3">
            <button 
              onClick={onClose}
              className="flex-1 py-4 bg-slate-800 text-slate-400 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-slate-700 transition-all"
            >
              Discard
            </button>
            <button 
              onClick={onClose}
              className="flex-[2] py-4 bg-cyan-600 text-white rounded-2xl font-bold uppercase tracking-widest text-xs shadow-lg shadow-cyan-900/20 hover:bg-cyan-500 transition-all"
            >
              Save & Exit
            </button>
          </div>
          <p className="text-[8px] text-slate-600 text-center font-bold uppercase tracking-widest">Authorized by Stellar Command</p>
        </div>
      </div>
    </>
  );
};

export default ProfileSidebar;
