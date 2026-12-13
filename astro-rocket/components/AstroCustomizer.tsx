import React, { useState } from 'react';
import { ASTRO_COLORS, ASTRO_SUIT_STYLES } from '../constants';
import { AstroSuitStyle } from '../types';
import { AstronautIcon } from './PixelArt';

interface AstroCustomizerProps {
  pixels: string[][];
  unlockedColors: string[];
  suitStyle?: AstroSuitStyle;
  coins: number;
  onSave: (pixels: string[][], suitStyle: AstroSuitStyle) => void;
  onCancel: () => void;
  onBuyColor: (colorId: string, price: number) => void;
}

const AstroCustomizer: React.FC<AstroCustomizerProps> = ({ pixels, unlockedColors, suitStyle = 'metal', coins, onSave, onCancel, onBuyColor }) => {
  const [currentPixels, setCurrentPixels] = useState(pixels);
  const [currentSuit, setCurrentSuit] = useState<AstroSuitStyle>(suitStyle);
  const [selectedColor, setSelectedColor] = useState('#ef4444'); 

  const handlePixelClick = (r: number, c: number) => {
    const newPixels = currentPixels.map((row, ri) => 
      ri === r ? row.map((pixel, ci) => ci === c ? selectedColor : pixel) : row
    );
    setCurrentPixels(newPixels);
  };

  const renderCell = (pixel: string, r: number, c: number) => {
    const isDefault = pixel === 'DEFAULT';
    
    return (
      <div 
        key={`${r}-${c}`}
        onClick={(e) => {
          e.stopPropagation();
          handlePixelClick(r, c);
        }}
        className="w-16 h-16 sm:w-20 sm:h-20 cursor-pointer relative border border-slate-700 hover:border-white hover:z-10 bg-slate-900 shadow-inner"
      >
        {isDefault ? (
          <div className="absolute inset-0 bg-[#0f172a]" />
        ) : (
          <div className="absolute inset-0" style={{ backgroundColor: pixel }} />
        )}
        <div className="absolute inset-0 opacity-0 hover:opacity-100 bg-white/20 transition-opacity flex items-center justify-center">
           <div className="w-4 h-4 rounded-full bg-white animate-pulse" />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col items-center justify-start p-8 sm:p-10 overflow-y-auto scrollbar-hide">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-orbitron font-bold text-white tracking-tighter uppercase">ASTRO UNIT CALIBRATION</h2>
        <p className="text-slate-500 uppercase text-[10px] font-bold tracking-[0.4em] mt-2">Metal Armor • Air Jetpack • Visor Array</p>
      </div>
      
      <div className="flex flex-col lg:flex-row space-y-10 lg:space-y-0 lg:space-x-16 items-center w-full max-w-6xl justify-center">
        {/* Preview Panel */}
        <div className="flex flex-col items-center p-8 bg-slate-900/50 rounded-[3rem] border-2 border-slate-800 shadow-2xl">
           <div className="mb-4 p-4">
             <AstronautIcon size={14} visorPixels={currentPixels} suitStyle={currentSuit} />
           </div>
           <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mt-2">
             Air Jetpack Active · {ASTRO_SUIT_STYLES.find(s => s.id === currentSuit)?.name}
           </span>
           {/* Suit Kind Selector */}
           <div className="mt-5 grid grid-cols-5 gap-2">
             {ASTRO_SUIT_STYLES.map((styleOpt) => (
               <button
                 key={styleOpt.id}
                 onClick={() => setCurrentSuit(styleOpt.id)}
                 title={styleOpt.name}
                 className={`px-2.5 py-2 rounded-xl border-2 text-[9px] font-orbitron font-bold uppercase transition-all ${
                   currentSuit === styleOpt.id
                     ? 'border-cyan-400 bg-cyan-500/20 text-white'
                     : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600'
                 }`}
               >
                 <div className="w-5 h-5 mx-auto mb-1 rounded" style={{ backgroundColor: styleOpt.primary, border: `2px solid ${styleOpt.shade}` }} />
                 {styleOpt.id}
               </button>
             ))}
           </div>
        </div>

        {/* Editor Grid */}
        <div className="flex flex-col items-center">
          <div className="bg-slate-950 p-6 sm:p-8 rounded-[2.5rem] border-4 border-slate-800 shadow-2xl relative">
            <div className="grid grid-cols-5 gap-0 bg-slate-800 border-2 border-slate-700 overflow-hidden rounded-xl">
              {currentPixels.map((row, r) => row.map((pixel, c) => renderCell(pixel, r, c)))}
            </div>
          </div>
          <div className="mt-6 px-8 py-3 bg-slate-900 border border-slate-800 rounded-full flex items-center space-x-4 shadow-xl">
             <div className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: selectedColor }} />
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Pigment</span>
          </div>
        </div>

        {/* Color Palette */}
        <div className="flex flex-col space-y-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 text-center">Unlocked Pigments</span>
          <div className="grid grid-cols-2 gap-4">
            {ASTRO_COLORS.map(c => {
              const isUnlocked = unlockedColors.includes(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => isUnlocked ? setSelectedColor(c.color) : (coins >= c.price ? onBuyColor(c.id, c.price) : undefined)}
                  className={`relative w-16 h-16 rounded-2xl border-4 transition-all flex items-center justify-center hover:scale-110 active:scale-95 ${selectedColor === c.color ? 'border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]' : 'border-slate-800'}`}
                  style={{ backgroundColor: c.color }}
                >
                  {!isUnlocked && (
                    <div className="absolute inset-0 bg-black/70 rounded-xl flex items-center justify-center flex-col">
                       <span className="text-[11px] font-bold text-yellow-400">🪙 {c.price}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-12 flex space-x-10 pb-8">
        <button 
          onClick={onCancel} 
          className="px-10 py-4 bg-slate-800 text-slate-400 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-700 hover:text-white transition-all shadow-lg"
        >
          Cancel
        </button>
        <button 
          onClick={() => onSave(currentPixels, currentSuit)} 
          className="px-14 py-4 bg-cyan-600 text-white rounded-2xl font-bold uppercase tracking-widest shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:bg-cyan-500 transition-all transform hover:scale-105 active:scale-95"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
};

export default AstroCustomizer;
