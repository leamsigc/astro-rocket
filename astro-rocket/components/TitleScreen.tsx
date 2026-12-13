import React from 'react';
import { AstroSuitStyle, RocketSkin } from '../types';
import TitleSceneCanvas from './TitleSceneCanvas';

interface TitleScreenProps {
  skin: RocketSkin;
  suitStyle?: AstroSuitStyle;
  visorPixels?: string[][];
  highScore: number;
  isRadioOn: boolean;
  onToggleRadio: () => void;
  onPlay: () => void;
  onReplayIntro: () => void;
}

const TitleScreen: React.FC<TitleScreenProps> = ({
  skin,
  suitStyle = 'metal',
  visorPixels,
  highScore,
  isRadioOn,
  onToggleRadio,
  onPlay,
  onReplayIntro,
}) => {
  return (
    <div className="fixed inset-0 z-[500] bg-slate-950 text-white select-none overflow-hidden">
      {/* Animated Planet + Astronaut Shooting Asteroids Background */}
      <div className="absolute inset-0">
        <TitleSceneCanvas skin={skin} suitStyle={suitStyle} visorPixels={visorPixels} />
      </div>

      {/* Contrast Scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/20 to-slate-950/85 pointer-events-none" />

      {/* Top Subtle Actions */}
      <div className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-6">
        <div className="text-xs font-orbitron font-bold uppercase tracking-[0.3em] text-slate-300">
          Best {highScore.toLocaleString()} pts
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleRadio}
            className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold transition-colors ${
              isRadioOn
                ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                : 'border-slate-700/80 bg-slate-950/75 text-slate-400 hover:text-white'
            }`}
          >
            Radio: {isRadioOn ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={onReplayIntro}
            className="min-h-[40px] px-5 py-2 rounded-xl border border-slate-700/80 bg-slate-950/75 hover:border-slate-500 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            Replay Intro
          </button>
        </div>
      </div>

      {/* Center Hero Title + PLAY Button */}
      <div className="relative z-10 h-[calc(100%-88px)] flex flex-col items-center justify-center text-center px-6 pb-12">
        <div className="max-w-3xl flex flex-col items-center">
          <p className="text-base sm:text-lg text-sky-400 tracking-[0.55em] uppercase font-bold mb-3 drop-shadow">
            Project: Star
          </p>
          <h1 className="text-6xl sm:text-8xl font-orbitron font-bold tracking-tighter text-white drop-shadow-[0_6px_30px_rgba(2,6,23,0.95)]">
            ASTRO ROCKET
          </h1>

          <button
            onClick={onPlay}
            className="mt-10 min-h-[60px] px-16 py-4 rounded-2xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 font-orbitron font-bold text-xl sm:text-2xl uppercase tracking-[0.25em] shadow-[0_0_35px_rgba(56,189,248,0.45)] transition-all"
          >
            PLAY
          </button>
        </div>
      </div>
    </div>
  );
};

export default TitleScreen;
