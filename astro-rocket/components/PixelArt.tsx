
import React from 'react';

interface PixelArtProps {
  pattern: number[][];
  color?: string;
  palette?: { [key: number]: string };
  size?: number;
}

export const PixelArt: React.FC<PixelArtProps> = ({ pattern, color = "#ffffff", palette, size = 12 }) => {
  const rows = pattern.length;
  const cols = pattern[0].length;
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, width: `${cols * size}px`, height: `${rows * size}px`, imageRendering: 'pixelated' }}>
      {pattern.flat().map((p, i) => (
        <div key={i} style={{ backgroundColor: (palette && p in palette) ? palette[p] : (p === 1 ? color : 'transparent'), width: `${size}px`, height: `${size}px` }} />
      ))}
    </div>
  );
};

export const RADIO_PATTERN = [
  [0,0,2,2,2,0,0], 
  [1,1,1,1,1,1,1], 
  [1,3,3,3,3,3,1], 
  [1,4,1,5,1,4,1], 
  [1,1,1,1,1,1,1], 
];

export const RadioIcon: React.FC<{ size?: number, active?: boolean, needlePos?: 'up' | 'mid' | 'down' }> = ({ size = 6, active = false, needlePos = 'up' }) => {
  const needleCol = needlePos === 'up' ? 2 : (needlePos === 'mid' ? 3 : 4);
  const currentPattern = RADIO_PATTERN.map((row, ri) => 
    row.map((val, ci) => (ri === 2 && ci === needleCol) ? 7 : val)
  );
  const palette = {
    1: '#f87171', 
    2: '#991b1b', 
    3: active ? '#1e293b' : '#020617', 
    4: '#450a0a', 
    5: '#ffffff', 
    7: active ? '#4ade80' : '#facc15', 
  };
  return <PixelArt pattern={currentPattern} palette={palette} size={size} />;
};

export const MUSIC_NOTE_PATTERN = [
  [0,0,1,1,1],
  [0,0,1,0,1],
  [0,0,1,0,1],
  [1,1,1,0,1],
  [1,1,1,0,0],
];

export const MusicNoteIcon: React.FC<{ size?: number, color?: string }> = ({ size = 4, color = "#22d3ee" }) => {
  return <PixelArt pattern={MUSIC_NOTE_PATTERN} color={color} size={size} />;
};

export const ASTRONAUT_PATTERN = [
  [0,0,0,0,1,1,1,1,1,0,0,0,0], // 0 Helmet top
  [0,0,0,8,1,1,1,1,1,8,0,0,0], // 1 Metal rim
  [0,0,1,1,5,5,5,5,5,1,1,0,0], // 2 Visor frame
  [0,0,1,5,2,2,2,2,2,5,1,0,0], // 3 Visor row 1
  [0,0,1,5,2,2,2,2,2,5,1,0,0], // 4 Visor row 2
  [0,0,1,1,5,5,5,5,5,1,1,0,0], // 5 Chin plate
  [0,9,9,8,1,1,1,1,1,8,0,0,0], // 6 Jetpack top + collar
  [9,10,10,9,1,6,6,6,6,6,1,4,0], // 7 Jetpack Air Tank + Torso
  [9,10,11,9,1,6,6,6,6,6,1,1,1], // 8 Jetpack Air Bubbles + Torso
  [9,10,10,9,1,6,6,6,6,6,1,1,5], // 9 Jetpack Air Tank + Torso
  [0,3,3,8,1,1,1,1,1,1,1,0,0], // 10 Jetpack Thruster Nozzle + Belt
  [0,0,11,0,1,1,1,0,1,1,1,0,0], // 11 Air jet + Legs
  [0,0,0,0,1,1,1,0,1,1,1,0,0], // 12 Legs
  [0,0,0,0,3,3,3,0,3,3,3,0,0], // 13 Metal Boots
];

const SUIT_PALETTES: Record<string, { primary: string; trim: string; accent: string; chest: string; shade: string }> = {
  metal: {
    primary: '#cbd5e1', // brushed alloy
    trim: '#38bdf8',    // cyan air seal
    accent: '#94a3b8',  // steel shoulder
    chest: '#64748b',   // chest armor plate
    shade: '#475569',   // riveted seam
  },
  classic: {
    primary: '#f8fafc',
    trim: '#2563eb',
    accent: '#ef4444',
    chest: '#e2e8f0',
    shade: '#94a3b8',
  },
  cobalt: {
    primary: '#60a5fa',
    trim: '#facc15',
    accent: '#1d4ed8',
    chest: '#3b82f6',
    shade: '#1e3a8a',
  },
  gold: {
    primary: '#fde047',
    trim: '#38bdf8',
    accent: '#d97706',
    chest: '#facc15',
    shade: '#92400e',
  },
  crimson: {
    primary: '#f87171',
    trim: '#e2e8f0',
    accent: '#b91c1c',
    chest: '#ef4444',
    shade: '#7f1d1d',
  },
};

export const AstronautIcon: React.FC<{ 
  size?: number, 
  visorPixels?: string[][], 
  buttons?: (string | null)[], 
  pose?: 'standing' | 'sitting' | 'flying',
  diagonal?: boolean,
  suitStyle?: string,
  standing?: boolean,
}> = ({ size = 4, visorPixels, buttons = [null, null, null], pose = 'standing', diagonal = false, suitStyle = 'metal' }) => {
  const s = SUIT_PALETTES[suitStyle] || SUIT_PALETTES.metal;
  const palette: Record<number, string> = {
    1: s.primary,
    3: '#1e293b',  // dark boots / nozzle
    4: s.accent,
    5: s.trim,
    6: s.chest,
    8: s.shade,
    9: '#475569',  // jetpack metal frame
    10: '#0ea5e9', // compressed air inside jetpack
    11: '#bae6fd', // bright oxygen/air glow & thrust
  };

  const activeButtonsCount = buttons.filter(b => b !== null).length;
  const buttonRow = activeButtonsCount === 1 ? 7 : 9;
  const cols = ASTRONAUT_PATTERN[0].length;

  return (
    <div 
      className={`grid relative ${diagonal ? 'rotate-[15deg]' : ''} ${pose === 'flying' ? 'animate-bounce' : ''}`} 
      style={{ 
        gridTemplateColumns: `repeat(${cols}, 1fr)`, 
        width: `${cols * size}px`, 
        height: `${ASTRONAUT_PATTERN.length * size}px`, 
        imageRendering: 'pixelated',
      }}
    >
      {ASTRONAUT_PATTERN.flat().map((p, i) => {
        const rowInPattern = Math.floor(i / cols);
        const colInPattern = i % cols;
        
        // Sitting logic: Modify rows 11, 12, 13
        if (pose === 'sitting' && rowInPattern >= 11) {
            const isLegColumn = colInPattern >= 4 && colInPattern <= 10;
            if (isLegColumn && rowInPattern === 11) return <div key={i} style={{ backgroundColor: palette[1], width: size, height: size }} />;
            if (isLegColumn && rowInPattern === 12) return <div key={i} style={{ backgroundColor: palette[1], width: size, height: size }} />;
            if (isLegColumn && rowInPattern === 13) return <div key={i} style={{ backgroundColor: palette[3], width: size, height: size }} />;
            return <div key={i} style={{ backgroundColor: 'transparent', width: size, height: size }} />;
        }

        const bg = palette[p] || 'transparent';
        
        if (p === 2) {
          const visorRow = rowInPattern - 3; 
          const visorCol = colInPattern - 4; 
          const visorVal = (visorPixels && visorPixels[visorRow]) ? visorPixels[visorRow][visorCol] : 'DEFAULT';
          if (visorVal === 'DEFAULT') return <div key={i} style={{ backgroundColor: '#0f172a', width: size, height: size }} />;
          return <div key={i} style={{ backgroundColor: visorVal, width: size, height: size }} />;
        }

        if (p === 6 && rowInPattern === buttonRow) {
           const btnIdx = colInPattern - 5;
           if (btnIdx >= 0 && btnIdx < 3) {
             const isEquipped = buttons[btnIdx] !== null;
             const btnColor = isEquipped ? (buttons[btnIdx] || '#22d3ee') : '#94a3b8';
             return <div key={i} style={{ backgroundColor: btnColor, width: size, height: size, border: '1px solid rgba(0,0,0,0.15)' }} />;
           }
        }
        
        return <div key={i} style={{ backgroundColor: bg, width: size, height: size }} />;
      })}
    </div>
  );
};

export const TreasureChestIcon: React.FC<{ size?: number, open?: boolean }> = ({ size = 6, open = false }) => {
  const pattern = open ? [
    [0,1,1,1,1,1,0],[1,0,0,0,0,0,1],[1,7,7,7,7,7,1],[1,3,3,3,3,3,1],[1,3,3,3,3,3,1],[1,1,1,1,1,1,1]
  ] : [
    [0,1,1,1,1,1,0],[1,3,3,3,3,3,1],[1,3,7,3,7,3,1],[1,3,3,3,3,3,1],[1,3,3,3,3,3,1],[1,1,1,1,1,1,1]
  ];
  return <PixelArt pattern={pattern} palette={{1: '#78350f', 3: '#451a03', 7: '#fbbf24'}} size={size} />;
};

export const TROPHY_PATTERN = [
  [0,1,1,1,1,1,1,1,0],
  [1,1,7,7,7,7,7,1,1],
  [1,0,1,7,7,7,1,0,1],
  [1,0,1,7,7,7,1,0,1],
  [0,1,1,7,7,7,1,1,0],
  [0,0,0,1,7,1,0,0,0],
  [0,0,0,0,1,0,0,0,0],
  [0,0,0,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,1,0]
];

export const TrophyIcon: React.FC<{ size?: number; color?: string }> = ({ size = 3, color = "#eab308" }) => {
  return (
    <PixelArt 
      pattern={TROPHY_PATTERN} 
      palette={{ 1: color, 7: '#fef08a' }} 
      size={size} 
    />
  );
};

