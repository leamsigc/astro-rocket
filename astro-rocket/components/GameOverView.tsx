
import React, { useState, useEffect } from 'react';
import { Mission, GameMode } from '../types';
import { TrophyIcon } from './PixelArt';

interface GameOverViewProps {
  score: number;
  highScore: number;
  coins: number;
  mode: GameMode;
  quitted: boolean;
  mission: Mission | null;
  isSuccess: boolean;
  onRestart: () => void;
  onMenu: () => void;
  dailyRank?: number | null;
  isNewDailyBest?: boolean;
  isTop10?: boolean;
  onOpenLeaderboard?: () => void;
}

const GameOverView: React.FC<GameOverViewProps> = ({
  score,
  highScore,
  coins,
  mode,
  quitted,
  mission,
  isSuccess,
  onRestart,
  onMenu,
  dailyRank,
  isNewDailyBest,
  isTop10,
  onOpenLeaderboard
}) => {
  const [displayedScore, setDisplayedScore] = useState(0);
  const [countingFinished, setCountingFinished] = useState(false);
  
  let statusText = "MISSION COMPLETE";
  let statusSub = "Operational goals achieved";
  let statusColor = "text-green-500";

  if (quitted) {
    statusText = "MISSION TOO DANGEROUS";
    statusSub = "Tactical retreat initiated";
    statusColor = "text-yellow-500";
  } else if (mode === GameMode.STORY) {
    if (isSuccess) {
      statusText = "ASTRONAUTS FREED";
      statusSub = "Story sector rescued & cleared";
      statusColor = "text-cyan-400";
    } else {
      statusText = "STORY FAILED";
      statusSub = "Rescue vessel lost in sector";
      statusColor = "text-red-500";
    }
  } else if (mission && !isSuccess) {
    statusText = "MISSION FAILED";
    statusSub = "Structural integrity compromised";
    statusColor = "text-red-500";
  } else if (!mission) {
    statusText = "FLIGHT COMPLETED";
    statusSub = "Data collection finalized";
    statusColor = "text-blue-500";
  }

  // Tally logic
  useEffect(() => {
    let current = 0;
    const interval = setInterval(() => {
      if (current >= score) {
        setDisplayedScore(score);
        setCountingFinished(true);
        clearInterval(interval);
      } else {
        let step = 1;
        if (current >= 1000) step = 100;
        else if (current >= 100) step = 10;
        
        current = Math.min(score, current + step);
        setDisplayedScore(current);
      }
    }, 16);
    return () => clearInterval(interval);
  }, [score]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xl overflow-y-auto py-20 px-4 scrollbar-hide">
      <div className="flex flex-col items-center text-center max-w-xl mx-auto w-full p-10 bg-slate-900 border-2 border-slate-700 rounded-[3rem] shadow-2xl relative overflow-hidden mb-20">
        
        <div className={`text-6xl font-orbitron font-bold mb-3 tracking-tighter ${statusColor}`}>
          {statusText}
        </div>
        <p className="text-slate-500 text-xs uppercase tracking-[0.5em] mb-8 font-bold">
          {statusSub}
        </p>
        
        <div className="w-full space-y-6 mb-8">
          <div className="flex justify-between items-center px-6 py-5 bg-slate-950 rounded-3xl border border-slate-800">
            <span className="text-slate-500 uppercase tracking-widest text-[10px] font-bold">Flight Score</span>
            <div className={`text-5xl font-orbitron text-white leading-none ${countingFinished ? 'animate-stamp' : ''}`}>
              {displayedScore}
            </div>
          </div>

          {/* Daily Global Leaderboard Standing Result */}
          {dailyRank !== undefined && dailyRank !== null && (
            <div className="p-5 bg-gradient-to-r from-yellow-950/40 via-slate-950 to-indigo-950/40 rounded-3xl border-2 border-yellow-500/40 text-left relative overflow-hidden shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/20 border border-yellow-500/50 flex items-center justify-center">
                    <TrophyIcon size={2} color="#facc15" />
                  </div>
                  <div>
                    <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest block">
                      Daily Global Standing
                    </span>
                    <span className="text-2xl font-orbitron font-bold text-white">
                      Rank #{dailyRank}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  {isTop10 ? (
                    <span className="inline-block px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/50 text-yellow-300 text-[10px] font-orbitron font-bold uppercase tracking-wider animate-pulse">
                      🔥 Top 10 Sector Pilot
                    </span>
                  ) : isNewDailyBest ? (
                    <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 text-[10px] font-orbitron font-bold uppercase tracking-wider">
                      ⭐ New Daily Best
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs font-semibold">
                      Recorded Today
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 bg-slate-950/50 rounded-3xl border border-slate-800">
              <div className="text-slate-500 uppercase text-[8px] font-bold mb-1">Coins Earned</div>
              <div className={`text-2xl font-orbitron text-yellow-500 ${countingFinished ? 'animate-stamp' : ''}`}>
                +🪙 {Math.floor(score/100)}
              </div>
            </div>
            <div className="p-5 bg-slate-950/50 rounded-3xl border border-slate-800">
              <div className="text-slate-500 uppercase text-[8px] font-bold mb-1">Current Credits</div>
              <div className="text-2xl font-orbitron text-yellow-400">
                🪙 {coins}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col w-full space-y-3">
          {onOpenLeaderboard && (
            <button
              onClick={onOpenLeaderboard}
              className="w-full py-4 bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 rounded-2xl text-base font-orbitron font-bold transition-all shadow-lg transform hover:scale-[1.01] flex items-center justify-center space-x-2"
            >
              <span>🏆 VIEW DAILY LEADERBOARD</span>
            </button>
          )}

          <button onClick={onRestart} className="w-full py-4 bg-green-600 hover:bg-green-500 text-white rounded-2xl text-lg font-orbitron font-bold transition-all shadow-lg transform hover:scale-[1.01]">
            {isSuccess ? "CONTINUE EXPEDITION" : "RETRY MISSION"}
          </button>
          <button onClick={onMenu} className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-lg font-orbitron font-bold transition-all">
            COMMAND CENTER
          </button>
        </div>
      </div>

      <div className="max-w-xl mx-auto py-32 flex flex-col items-center">
        <div className="text-slate-700 text-xs font-bold uppercase tracking-[0.5em] mb-4 animate-pulse">Scroll Down to Abandon</div>
        <div className="w-1 h-20 bg-gradient-to-b from-slate-800 to-transparent mb-8" />
        <button 
          onClick={onMenu}
          className="group relative flex flex-col items-center space-y-4"
        >
          <div className="w-20 h-20 rounded-full border-4 border-dashed border-red-500/30 flex items-center justify-center group-hover:border-red-500/60 transition-all group-hover:scale-110">
            <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center text-white font-bold group-hover:bg-red-500 transition-all">
              ✕
            </div>
          </div>
          <span className="text-red-500 font-bold uppercase tracking-widest text-[10px]">Abandon Mission Control</span>
        </button>
      </div>
    </div>
  );
};

export default GameOverView;
