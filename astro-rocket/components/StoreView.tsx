
import React, { useState } from 'react';
import { RocketSkin, Equipment, Cosmetic, GameMode } from '../types';
import { PixelArt, AstronautIcon } from './PixelArt';
import { EQUIPMENT, COSMETICS, SCORE_TO_COIN_RATIO } from '../constants';

interface StoreViewProps {
  skins: RocketSkin[];
  ownedEquipmentIds: string[];
  equippedEquipment: { slot: (string | null)[]; keybinds: string[] };
  ownedCosmeticIds: string[];
  activeSkinId: string | null;
  activeWeaponId: string | null;
  coins: number;
  userName: string;
  astroButtons: (string | null)[];
  astronautGlassPixels: string[][];
  astroSuitStyle?: string;
  onUpdateName: (name: string) => void;
  onBuySkin: (id: string) => void;
  onBuyEquipment: (id: string) => void;
  onEquipEquipment: (id: string, slot: number) => void;
  onSelectWeapon: (id: string | null) => void;
  onBuyCosmetic: (id: string) => void;
  onEquipButton: (id: string, slot: number) => void;
  onSelectSkin: (id: string) => void;
  onClose: () => void;
  onCollectCoins: () => void;
  onEnterAstroCustomizer: () => void;
  customSuitUnlocked: boolean;
  isProfileOpen: boolean;
  onToggleProfile: () => void;
}

const StoreView: React.FC<StoreViewProps> = ({ 
  skins, ownedEquipmentIds, equippedEquipment, ownedCosmeticIds, activeSkinId, activeWeaponId, coins, astroButtons, astronautGlassPixels, astroSuitStyle, userName, onUpdateName, onBuySkin, onBuyEquipment, onEquipEquipment, onSelectWeapon, onBuyCosmetic, onEquipButton, onSelectSkin, onClose, onCollectCoins, onEnterAstroCustomizer, customSuitUnlocked, isProfileOpen, onToggleProfile 
}) => {
  const [section, setSection] = useState<'rocket' | 'astro'>('rocket');
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);
  const [equippingItem, setEquippingItem] = useState<{ id: string, type: 'equip' | 'button' } | null>(null);
  const [pendingSlot, setPendingSlot] = useState<number | null>(null);

  const handleSaveMapping = () => {
    if (equippingItem && pendingSlot !== null) {
      if (equippingItem.type === 'equip') {
        onEquipEquipment(equippingItem.id, pendingSlot);
      } else {
        onEquipButton(equippingItem.id, pendingSlot);
      }
    }
    setEquippingItem(null);
    setPendingSlot(null);
  };

  const handleCancelMapping = () => {
    setEquippingItem(null);
    setPendingSlot(null);
  };

  const renderItem = (item: any, type: 'skin' | 'equipment' | 'cosmetic') => {
    const isOwned = type === 'skin' ? item.unlocked : (type === 'equipment' ? ownedEquipmentIds.includes(item.id) : ownedCosmeticIds.includes(item.id));
    const canAfford = coins >= item.price;
    const isActive = (type === 'skin' && activeSkinId === item.id) || (type === 'equipment' && item.type === 'weapon' && activeWeaponId === item.id);

    return (
      <div key={item.id} className="p-6 bg-slate-900/60 border-2 border-slate-800 rounded-3xl flex flex-col items-center transition-all hover:border-slate-600 hover:bg-slate-900/80">
        <div className="mb-4">
          {type === 'skin' ? <div className="w-12 h-12 rounded-xl shadow-lg" style={{ backgroundColor: item.color, border: `3px solid ${item.frameColor}` }} /> : <PixelArt pattern={item.icon} color={item.type === 'weapon' ? '#f43f5e' : "#22d3ee"} size={8} />}
        </div>
        <h3 className="text-xs font-orbitron font-bold text-slate-200 mb-2 uppercase tracking-tighter">{item.name}</h3>
        <button 
          disabled={!isOwned && !canAfford}
          onClick={() => {
            if (isOwned) {
              if (type === 'skin') onSelectSkin(item.id);
              else if (type === 'equipment' && item.type === 'weapon') onSelectWeapon(isActive ? null : item.id);
              else setEquippingItem({ id: item.id, type: type === 'equipment' ? 'equip' : 'button' });
            } else {
              if (type === 'skin') onBuySkin(item.id);
              else if (type === 'equipment') onBuyEquipment(item.id);
              else onBuyCosmetic(item.id);
            }
          }}
          className={`w-full py-2.5 rounded-xl text-[9px] font-bold uppercase transition-all transform active:scale-95 ${isActive ? 'bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.4)]' : (isOwned ? 'bg-slate-700 hover:bg-slate-600' : (canAfford ? 'bg-green-600 hover:bg-green-500' : 'bg-red-900/40 opacity-50'))}`}
        >
          {isActive ? 'Selected' : (isOwned ? 'Equip' : `🪙 ${item.price}`)}
        </button>
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-[#020617] flex flex-col p-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/5 blur-[100px] rounded-full -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-600/5 blur-[100px] rounded-full -ml-48 -mb-48" />

      <button 
        onClick={onToggleProfile}
        className={`fixed left-0 top-1/2 -translate-y-1/2 w-10 h-24 bg-slate-900 border-y border-r border-slate-700 rounded-r-3xl z-50 flex items-center justify-center transition-all hover:bg-slate-800 hover:w-14 group ${isProfileOpen ? 'translate-x-96 opacity-0' : 'translate-x-0'}`}
      >
        <span className="text-2xl text-cyan-500 font-bold group-hover:scale-125 transition-transform">❯</span>
      </button>

      <div className="flex justify-between items-center mb-16 relative z-10">
        <div className="flex items-center space-x-12">
          <div className="flex space-x-2">
            <button onClick={() => setSection('rocket')} className={`px-8 py-3 rounded-2xl font-orbitron font-bold uppercase transition-all tracking-widest text-sm ${section === 'rocket' ? 'bg-cyan-600 text-white shadow-[0_0_20px_rgba(8,145,178,0.3)]' : 'text-slate-600 hover:text-slate-400'}`}>Rocketry</button>
            <button onClick={() => setSection('astro')} className={`px-8 py-3 rounded-2xl font-orbitron font-bold uppercase transition-all tracking-widest text-sm ${section === 'astro' ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' : 'text-slate-600 hover:text-slate-400'}`}>Astro-Kit</button>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="bg-slate-900 px-6 py-3 rounded-2xl flex items-center space-x-4 border border-slate-800 shadow-xl">
             <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-[10px]">🪙</div>
             <div className="flex flex-col">
               <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Balance</span>
               <span className="font-orbitron font-bold text-yellow-500 text-lg leading-tight">{coins}</span>
             </div>
          </div>
          <button onClick={onClose} className="px-8 py-4 bg-red-950/20 border border-red-500/30 text-red-500 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs hover:bg-red-500/10 transition-all">Exit</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-4 lg:grid-cols-5 gap-6 pr-4 scrollbar-hide relative z-10 pb-32">
        {section === 'rocket' ? (
          <>
             {skins.map(s => renderItem(s, 'skin'))}
             {EQUIPMENT.map(e => renderItem(e, 'equipment'))}
          </>
        ) : (
          <>
             {COSMETICS.map(c => renderItem(c, 'cosmetic'))}
             {customSuitUnlocked && (
               <button 
                onClick={onToggleProfile} 
                className="p-8 bg-cyan-950/20 border-2 border-cyan-500/40 rounded-[2.5rem] group relative flex flex-col items-center justify-center transition-all hover:bg-cyan-500/10 hover:border-cyan-400"
               >
                 <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">👤</div>
                 <span className="font-orbitron font-bold text-cyan-400 uppercase tracking-widest text-sm">Access Profile</span>
               </button>
             )}
          </>
        )}
      </div>

      {equippingItem && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[200]">
          <div className="p-12 bg-slate-900 rounded-[4rem] border-4 border-slate-700 text-center shadow-2xl max-w-lg w-full">
            <h2 className="text-2xl font-orbitron font-bold mb-4 uppercase tracking-widest text-white">Interface Mapping</h2>
            <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-8">Select a mapping slot</p>
            
            <div className="flex space-x-4 justify-center mb-12">
              {(equippingItem.type === 'equip' ? [0,1,2,3] : [0,1,2]).map(i => (
                <button 
                  key={i} 
                  onClick={() => setPendingSlot(i)} 
                  className={`w-20 h-20 border-2 rounded-3xl font-orbitron text-3xl font-bold transition-all transform active:scale-90 shadow-lg ${pendingSlot === i ? 'bg-cyan-600 border-cyan-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                >
                  {equippingItem.type === 'equip' ? equippedEquipment.keybinds[i] : i + 1}
                </button>
              ))}
            </div>

            <div className="flex flex-col space-y-4">
              <button 
                disabled={pendingSlot === null}
                onClick={handleSaveMapping} 
                className={`w-full py-4 rounded-2xl font-bold uppercase tracking-widest transition-all ${pendingSlot !== null ? 'bg-green-600 text-white shadow-lg' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
              >
                Save
              </button>
              <button 
                onClick={handleCancelMapping} 
                className="w-full py-4 bg-slate-800 text-slate-400 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-700 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-10 right-12 flex items-center space-x-8 p-6 bg-slate-900/80 rounded-[2.5rem] border border-slate-800 backdrop-blur-md shadow-2xl z-10">
        <div className="transform scale-75">
          <AstronautIcon size={6} buttons={astroButtons} visorPixels={astronautGlassPixels} standing={true} suitStyle={astroSuitStyle || 'metal'} />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center space-x-2">
            <span className="text-[8px] text-slate-500 font-bold uppercase tracking-[0.4em]">Pilot</span>
            {!editingName ? (
              <button onClick={() => setEditingName(true)} className="text-[8px] text-cyan-500 hover:text-cyan-400 font-bold uppercase tracking-widest">Edit</button>
            ) : (
              <button 
                onClick={() => {
                  onUpdateName(tempName.toUpperCase());
                  setEditingName(false);
                }} 
                className="text-[8px] text-green-500 hover:text-green-400 font-bold uppercase tracking-widest"
              >
                Save
              </button>
            )}
          </div>
          {editingName ? (
            <input 
              autoFocus
              className="bg-transparent border-b border-cyan-500 text-cyan-400 font-orbitron text-xs font-bold uppercase outline-none w-32"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (onUpdateName(tempName.toUpperCase()), setEditingName(false))}
            />
          ) : (
            <span className="text-slate-300 font-orbitron text-xs font-bold uppercase">{userName}</span>
          )}
          <span className="text-[8px] text-slate-600 font-bold uppercase tracking-[0.2em] mt-1">Ready for Deployment</span>
        </div>
      </div>
    </div>
  );
};

export default StoreView;
