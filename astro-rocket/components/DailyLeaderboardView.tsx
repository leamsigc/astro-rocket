import React, { useState, useEffect, useMemo } from 'react';
import { Difficulty, DailyLeaderboardData, LeaderboardEntry } from '../types';
import { TrophyIcon, AstronautIcon } from './PixelArt';

interface DailyLeaderboardViewProps {
  userName: string;
  onUpdateUserName: (name: string) => void;
  onBack: () => void;
  onLaunchSortie: () => void;
  currentSkinId: string;
}

export const DailyLeaderboardView: React.FC<DailyLeaderboardViewProps> = ({
  userName,
  onUpdateUserName,
  onBack,
  onLaunchSortie,
  currentSkinId,
}) => {
  const [activeTab, setActiveTab] = useState<'today' | 'yesterday' | 'history'>('today');
  const [data, setData] = useState<DailyLeaderboardData | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);
  const [countdown, setCountdown] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch today's leaderboard
  const fetchLeaderboard = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leaderboard/daily?userName=${encodeURIComponent(userName)}`);
      if (!res.ok) throw new Error('Failed to retrieve telemetry data');
      const json: DailyLeaderboardData = await res.json();
      setData(json);
      setCountdown(json.resetCountdown);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Unable to load sector leaderboard');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Fetch history for past days
  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/leaderboard/history');
      if (res.ok) {
        const json = await res.json();
        setHistoryData(json.history || []);
      }
    } catch (err) {
      console.error('Failed to load history', err);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
    fetchHistory();
  }, [userName]);

  // Live countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  const formatCountdown = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchLeaderboard(true);
  };

  const handleSaveName = () => {
    const trimmed = tempName.trim().slice(0, 16);
    if (trimmed) {
      onUpdateUserName(trimmed);
      setIsEditingName(false);
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const skinColors: { [key: string]: string } = {
    red: '#ef4444',
    green: '#22c55e',
    pink: '#ec4899',
    blue: '#3b82f6',
    emerald: '#10b981',
    purple: '#a855f7',
    gold: '#fbbf24',
    silver: '#cbd5e1'
  };

  const filteredEntries = useMemo(() => {
    if (!data) return [];
    if (!searchQuery.trim()) return data.entries;
    const q = searchQuery.toLowerCase();
    return data.entries.filter(e => 
      e.userName.toLowerCase().includes(q) || 
      e.station.toLowerCase().includes(q) ||
      e.difficulty.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const top3 = useMemo(() => {
    if (!data || data.entries.length === 0) return [];
    return data.entries.slice(0, 3);
  }, [data]);

  const playerEntry = useMemo(() => {
    if (!data) return null;
    return data.entries.find(e => e.isPlayer) || null;
  }, [data]);

  const nextPilotAhead = useMemo(() => {
    if (!data || !playerEntry || !playerEntry.rank || playerEntry.rank <= 1) return null;
    return data.entries[playerEntry.rank - 2] || null;
  }, [data, playerEntry]);

  return (
    <div className="flex flex-col w-full h-full overflow-y-auto bg-slate-950 text-white font-rajdhani select-none scrollbar-hide">
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white transition-all text-xs font-bold uppercase tracking-widest"
          >
            <span>← Command Center</span>
          </button>
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <TrophyIcon size={2} color="#eab308" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-400">
              Daily Global Sector
            </span>
          </div>
        </div>

        {/* Cycle & Countdown */}
        <div className="flex items-center space-x-6">
          <div className="text-right">
            <div className="text-[9px] uppercase tracking-[0.25em] text-slate-500 font-bold">
              Cycle Reset (UTC)
            </div>
            <div className="text-sm font-orbitron font-bold text-cyan-400 tracking-wider flex items-center space-x-2 justify-end">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse inline-block" />
              <span>{formatCountdown(countdown)}</span>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`p-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-500 text-slate-400 hover:text-cyan-400 transition-all ${
              isRefreshing ? 'animate-spin text-cyan-400' : ''
            }`}
            title="Refresh Leaderboard"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8 flex-grow">
        {/* Hero Header */}
        <div className="text-center space-y-3 w-full">
          <div className="inline-flex items-center space-x-2 px-4 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold uppercase tracking-[0.3em]">
            <span>Sector Combat Records • Active Combat Cycle</span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-orbitron font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 drop-shadow-sm">
            DAILY GLOBAL LEADERBOARD
          </h1>
          <p className="text-slate-400 text-sm max-w-xl mx-auto font-medium">
            Pilots compete daily for galactic prestige and sector dominance. Leaderboards wipe at 00:00 UTC. Submit your highest score to claim the podium!
          </p>
        </div>

        {/* Player Daily Standing Banner */}
        <div className="w-full bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-2 border-indigo-500/40 rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
            <div className="flex items-center space-x-5">
              <div className="w-16 h-16 rounded-2xl bg-indigo-950/80 border-2 border-indigo-400/50 flex items-center justify-center p-2 shadow-inner">
                <AstronautIcon size={3} pose="flying" />
              </div>
              <div>
                <div className="flex items-center space-x-3">
                  {isEditingName ? (
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value.toUpperCase())}
                        maxLength={16}
                        className="bg-slate-950 border border-cyan-400 rounded-lg px-3 py-1 text-sm font-orbitron font-bold text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={handleSaveName}
                        className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-xs font-bold text-white uppercase"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setTempName(userName);
                          setIsEditingName(false);
                        }}
                        className="px-2 py-1 bg-slate-800 rounded-lg text-xs text-slate-400"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-2xl font-orbitron font-bold text-white flex items-center space-x-2">
                        <span>{userName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-bold uppercase tracking-wider">
                          YOUR CALLSIGN
                        </span>
                      </h2>
                      <button
                        onClick={() => {
                          setTempName(userName);
                          setIsEditingName(true);
                        }}
                        className="text-xs text-slate-400 hover:text-cyan-400 underline tracking-wider font-bold"
                      >
                        Edit
                      </button>
                    </>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1 flex items-center space-x-4">
                  <span>Ship Skin: <strong className="text-white capitalize">{currentSkinId}</strong></span>
                  <span>•</span>
                  <span>Total Daily Pilots: <strong className="text-cyan-400">{data?.totalPilotsToday || 0}</strong></span>
                </div>
              </div>
            </div>

            {/* Standing Metric Pills */}
            <div className="flex items-center space-x-6 sm:space-x-8">
              <div className="text-center sm:text-right">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                  Today's Rank
                </span>
                <div className="text-3xl font-orbitron font-bold text-yellow-400">
                  {playerEntry ? `#${playerEntry.rank}` : '--'}
                </div>
              </div>

              <div className="text-center sm:text-right">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                  Today's High
                </span>
                <div className="text-3xl font-orbitron font-bold text-cyan-400">
                  {playerEntry ? `${playerEntry.score.toLocaleString()} pts` : '0 pts'}
                </div>
              </div>

              <button
                onClick={onLaunchSortie}
                className="px-6 py-4 bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-orbitron font-bold rounded-2xl shadow-lg transform hover:scale-105 transition-all text-sm uppercase tracking-wider flex items-center space-x-2"
              >
                <span>🚀 Play Now</span>
              </button>
            </div>
          </div>

          {/* Next Target / Gap notice */}
          {nextPilotAhead && (
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center space-x-2">
                <span className="text-yellow-400">⚡ Overtake Target:</span>
                <span>
                  Beat <strong className="text-white">{nextPilotAhead.userName}</strong> (#{nextPilotAhead.rank}) at{' '}
                  <strong className="text-cyan-400">{nextPilotAhead.score.toLocaleString()} pts</strong>!
                </span>
              </span>
              <span className="text-amber-400 font-bold">
                Difference: +{(nextPilotAhead.score - (playerEntry?.score || 0)).toLocaleString()} pts needed
              </span>
            </div>
          )}
        </div>

        {/* View Selection Tabs */}
        <div className="flex items-center justify-between w-full border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setActiveTab('today')}
              className={`px-5 py-2.5 rounded-xl font-orbitron font-bold text-xs uppercase tracking-wider transition-all flex items-center space-x-2 ${
                activeTab === 'today'
                  ? 'bg-yellow-500 text-slate-950 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>Today's Standings</span>
              {data && (
                <span className={`px-2 py-0.5 rounded text-[10px] ${activeTab === 'today' ? 'bg-slate-950/20 text-slate-900' : 'bg-slate-800 text-slate-400'}`}>
                  {data.entries.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('yesterday')}
              className={`px-5 py-2.5 rounded-xl font-orbitron font-bold text-xs uppercase tracking-wider transition-all flex items-center space-x-2 ${
                activeTab === 'yesterday'
                  ? 'bg-yellow-500 text-slate-950 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>Yesterday's Champion</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`px-5 py-2.5 rounded-xl font-orbitron font-bold text-xs uppercase tracking-wider transition-all flex items-center space-x-2 ${
                activeTab === 'history'
                  ? 'bg-yellow-500 text-slate-950 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>Sector Archives</span>
            </button>
          </div>

          {/* Search Bar */}
          {activeTab === 'today' && (
            <div className="relative w-48 sm:w-64">
              <input
                type="text"
                placeholder="Search pilot or sector..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-1.5 pl-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-yellow-500"
              />
              <svg className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          )}
        </div>

        {/* Loading / Error States */}
        {isLoading && (
          <div className="w-full py-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin" />
            <span className="text-xs font-orbitron font-bold tracking-widest text-slate-400 uppercase">
              DOWNLOADING SECTOR TELEMETRY...
            </span>
          </div>
        )}

        {error && !isLoading && (
          <div className="w-full py-12 px-6 bg-red-950/30 border border-red-500/40 rounded-3xl text-center space-y-3">
            <div className="text-red-400 font-bold font-orbitron text-lg">SECTOR COMMUNICATIONS INTERRUPTED</div>
            <p className="text-xs text-slate-400">{error}</p>
            <button
              onClick={() => fetchLeaderboard()}
              className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Tab 1: Today's Standings */}
        {!isLoading && !error && activeTab === 'today' && (
          <div className="w-full space-y-10">
            {/* Top 3 Podium Cards */}
            {top3.length >= 3 && !searchQuery && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                {/* 2nd Place (Silver) */}
                <div className="order-2 md:order-1 bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-slate-400/30 rounded-3xl p-6 flex flex-col items-center text-center relative overflow-hidden shadow-lg mt-4 md:mt-6">
                  <div className="w-10 h-10 rounded-full bg-slate-300 text-slate-950 font-orbitron font-extrabold text-sm flex items-center justify-center mb-3 shadow-md">
                    #2
                  </div>
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center p-2 mb-3 border"
                    style={{ borderColor: skinColors[top3[1].skinId] || '#3b82f6', backgroundColor: '#0f172a' }}
                  >
                    <div
                      className="w-8 h-8 rounded-full"
                      style={{ backgroundColor: skinColors[top3[1].skinId] || '#3b82f6' }}
                    />
                  </div>
                  <h3 className="text-lg font-orbitron font-bold text-white tracking-tight">
                    {top3[1].userName}
                  </h3>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mt-1">
                    {top3[1].station}
                  </span>
                  <div className="mt-4 px-4 py-2 bg-slate-900 rounded-xl border border-slate-800 w-full">
                    <span className="text-[9px] text-slate-500 uppercase font-bold block">Score</span>
                    <span className="text-xl font-orbitron font-bold text-slate-200">
                      {top3[1].score.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 text-[9px] text-slate-500 font-bold uppercase">
                    Diff: {top3[1].difficulty} • {formatTimeAgo(top3[1].timestamp)}
                  </div>
                </div>

                {/* 1st Place (Gold Champion) */}
                <div className="order-1 md:order-2 bg-gradient-to-b from-yellow-950/40 via-slate-900 to-slate-950 border-2 border-yellow-500/70 rounded-3xl p-8 flex flex-col items-center text-center relative overflow-hidden shadow-[0_0_40px_rgba(234,179,8,0.2)] transform -translate-y-2">
                  <div className="absolute top-0 right-0 left-0 bg-gradient-to-r from-yellow-500/0 via-yellow-500/30 to-yellow-500/0 h-1" />
                  <div className="flex items-center space-x-1.5 px-3 py-1 bg-yellow-500/20 border border-yellow-500/50 rounded-full mb-3">
                    <TrophyIcon size={2} color="#facc15" />
                    <span className="text-[10px] font-orbitron font-extrabold text-yellow-300 uppercase tracking-widest">
                      SECTOR APEX CHAMPION
                    </span>
                  </div>

                  <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-yellow-500 to-amber-300 text-slate-950 font-orbitron font-black text-xl flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(234,179,8,0.5)]">
                    #1
                  </div>

                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center p-2 mb-3 border-2 shadow-lg"
                    style={{ borderColor: skinColors[top3[0].skinId] || '#eab308', backgroundColor: '#0f172a' }}
                  >
                    <div
                      className="w-10 h-10 rounded-full animate-pulse"
                      style={{ backgroundColor: skinColors[top3[0].skinId] || '#eab308' }}
                    />
                  </div>

                  <h3 className="text-2xl font-orbitron font-black text-yellow-400 tracking-tight">
                    {top3[0].userName}
                  </h3>
                  <span className="text-xs text-yellow-500/80 uppercase font-bold tracking-widest mt-1">
                    {top3[0].station}
                  </span>

                  <div className="mt-5 px-6 py-3 bg-slate-950/90 rounded-2xl border border-yellow-500/40 w-full shadow-inner">
                    <span className="text-[10px] text-yellow-500/70 uppercase font-bold tracking-widest block">
                      Sector High Record
                    </span>
                    <span className="text-3xl font-orbitron font-black text-white">
                      {top3[0].score.toLocaleString()} <span className="text-sm text-yellow-400">pts</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-center space-x-3 text-[10px] text-slate-400 font-bold uppercase">
                    <span className="px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-400">
                      {top3[0].difficulty}
                    </span>
                    <span>{formatTimeAgo(top3[0].timestamp)}</span>
                  </div>
                </div>

                {/* 3rd Place (Bronze) */}
                <div className="order-3 bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-amber-700/30 rounded-3xl p-6 flex flex-col items-center text-center relative overflow-hidden shadow-lg mt-4 md:mt-6">
                  <div className="w-10 h-10 rounded-full bg-amber-700 text-amber-100 font-orbitron font-extrabold text-sm flex items-center justify-center mb-3 shadow-md">
                    #3
                  </div>
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center p-2 mb-3 border"
                    style={{ borderColor: skinColors[top3[2].skinId] || '#f97316', backgroundColor: '#0f172a' }}
                  >
                    <div
                      className="w-8 h-8 rounded-full"
                      style={{ backgroundColor: skinColors[top3[2].skinId] || '#f97316' }}
                    />
                  </div>
                  <h3 className="text-lg font-orbitron font-bold text-white tracking-tight">
                    {top3[2].userName}
                  </h3>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mt-1">
                    {top3[2].station}
                  </span>
                  <div className="mt-4 px-4 py-2 bg-slate-900 rounded-xl border border-slate-800 w-full">
                    <span className="text-[9px] text-slate-500 uppercase font-bold block">Score</span>
                    <span className="text-xl font-orbitron font-bold text-amber-400">
                      {top3[2].score.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 text-[9px] text-slate-500 font-bold uppercase">
                    Diff: {top3[2].difficulty} • {formatTimeAgo(top3[2].timestamp)}
                  </div>
                </div>
              </div>
            )}

            {/* Complete Rankings Table */}
            <div className="w-full bg-slate-900/50 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
                <span className="text-xs font-orbitron font-bold text-slate-300 uppercase tracking-widest">
                  Daily Sector Rankings ({filteredEntries.length} Pilots)
                </span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  Updated Live • Reset in {formatCountdown(countdown)}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-950/40">
                      <th className="py-3 px-6 text-center w-20">Rank</th>
                      <th className="py-3 px-6">Pilot Callsign</th>
                      <th className="py-3 px-6">Sector Station</th>
                      <th className="py-3 px-6">Craft Loadout</th>
                      <th className="py-3 px-6">Difficulty</th>
                      <th className="py-3 px-6 text-right">Telemetry Score</th>
                      <th className="py-3 px-6 text-right">Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-sm">
                    {filteredEntries.map((entry) => {
                      const isMe = entry.isPlayer || entry.userName.toUpperCase() === userName.toUpperCase();
                      const isTop1 = entry.rank === 1;
                      const isTop2 = entry.rank === 2;
                      const isTop3 = entry.rank === 3;
                      const isTop10 = (entry.rank || 0) <= 10;

                      return (
                        <tr
                          key={entry.id}
                          className={`transition-colors ${
                            isMe
                              ? 'bg-cyan-950/40 border-l-4 border-l-cyan-400 font-medium'
                              : 'hover:bg-slate-800/30'
                          }`}
                        >
                          {/* Rank Column */}
                          <td className="py-4 px-6 text-center">
                            {isTop1 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-500 text-slate-950 font-orbitron font-black text-xs shadow-[0_0_10px_rgba(234,179,8,0.5)]">
                                1
                              </span>
                            ) : isTop2 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-slate-950 font-orbitron font-black text-xs">
                                2
                              </span>
                            ) : isTop3 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-amber-100 font-orbitron font-black text-xs">
                                3
                              </span>
                            ) : (
                              <span
                                className={`font-orbitron font-bold text-xs ${
                                  isTop10 ? 'text-cyan-400' : 'text-slate-500'
                                }`}
                              >
                                #{entry.rank}
                              </span>
                            )}
                          </td>

                          {/* Pilot Name */}
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`font-orbitron font-bold ${
                                  isMe
                                    ? 'text-cyan-400 text-base'
                                    : isTop1
                                    ? 'text-yellow-400'
                                    : 'text-white'
                                }`}
                              >
                                {entry.userName}
                              </span>
                              {isMe && (
                                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 text-[9px] font-bold uppercase tracking-wider">
                                  YOU
                                </span>
                              )}
                              {isTop1 && (
                                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 text-[9px] font-bold uppercase tracking-wider">
                                  CHAMP
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Station */}
                          <td className="py-4 px-6 text-xs text-slate-400 font-semibold tracking-wider uppercase">
                            {entry.station}
                          </td>

                          {/* Craft Loadout */}
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-3.5 h-3.5 rounded-full border border-white/20"
                                style={{ backgroundColor: skinColors[entry.skinId] || '#ef4444' }}
                                title={`Skin: ${entry.skinId}`}
                              />
                              <span className="text-xs text-slate-300 font-medium capitalize">
                                {entry.skinId}
                              </span>
                              {entry.weaponId && (
                                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 border border-slate-700 capitalize">
                                  {entry.weaponId}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Difficulty */}
                          <td className="py-4 px-6">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                entry.difficulty === Difficulty.HARD || entry.difficulty === 'HARD'
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                                  : entry.difficulty === Difficulty.NORMAL || entry.difficulty === 'NORMAL'
                                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                                  : 'bg-green-500/20 text-green-400 border border-green-500/40'
                              }`}
                            >
                              {entry.difficulty}
                            </span>
                          </td>

                          {/* Score */}
                          <td className="py-4 px-6 text-right">
                            <span
                              className={`text-lg font-orbitron font-extrabold ${
                                isMe
                                  ? 'text-cyan-300'
                                  : isTop1
                                  ? 'text-yellow-400'
                                  : 'text-white'
                              }`}
                            >
                              {entry.score.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-500 ml-1">pts</span>
                          </td>

                          {/* Logged timestamp */}
                          <td className="py-4 px-6 text-right text-xs text-slate-500 font-medium">
                            {formatTimeAgo(entry.timestamp)}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredEntries.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-500 text-sm">
                          No pilots matching "{searchQuery}" found in today's sector data.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Yesterday's Champion */}
        {!isLoading && !error && activeTab === 'yesterday' && data?.yesterdayChampion && (
          <div className="w-full max-w-2xl mx-auto bg-gradient-to-b from-indigo-950/60 via-slate-900 to-slate-950 border-2 border-indigo-500/40 rounded-3xl p-10 flex flex-col items-center text-center space-y-6 shadow-2xl">
            <div className="flex items-center space-x-2 px-4 py-1.5 bg-yellow-500/20 border border-yellow-500/40 rounded-full">
              <TrophyIcon size={3} color="#facc15" />
              <span className="text-xs font-orbitron font-bold text-yellow-300 uppercase tracking-widest">
                PREVIOUS CYCLE APEX PILOT
              </span>
            </div>

            <div className="w-24 h-24 rounded-3xl bg-slate-950 border-2 border-yellow-500 flex items-center justify-center p-3 shadow-[0_0_30px_rgba(234,179,8,0.3)]">
              <AstronautIcon size={4} pose="sitting" />
            </div>

            <div>
              <h2 className="text-4xl font-orbitron font-black text-white">
                {data.yesterdayChampion.userName}
              </h2>
              <p className="text-xs text-indigo-400 uppercase font-bold tracking-[0.3em] mt-1">
                Sector: {data.yesterdayChampion.station} • Date: {data.yesterdayChampion.date}
              </p>
            </div>

            <div className="w-full bg-slate-950/90 border border-slate-800 rounded-2xl p-6">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest block mb-1">
                Final Winning Score
              </span>
              <div className="text-4xl font-orbitron font-black text-yellow-400">
                {data.yesterdayChampion.score.toLocaleString()} <span className="text-base text-white">pts</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 max-w-md">
              Yesterday's cycle is archived. Today's sector competition is currently open — can you break this champion's benchmark?
            </p>

            <button
              onClick={onLaunchSortie}
              className="px-8 py-4 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-orbitron font-bold rounded-2xl shadow-lg transition-all uppercase tracking-wider text-sm"
            >
              Launch Today's Attempt
            </button>
          </div>
        )}

        {/* Tab 3: Historical Sector Archives */}
        {!isLoading && !error && activeTab === 'history' && (
          <div className="w-full space-y-6">
            <div className="text-left">
              <h3 className="text-xl font-orbitron font-bold text-white">Archived Sector Cycles</h3>
              <p className="text-xs text-slate-400">Historical records of apex daily champions across past combat rotations.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {historyData.map((cycle, i) => (
                <div
                  key={cycle.date || i}
                  className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                      Cycle: {cycle.date}
                    </span>
                    <h4 className="text-lg font-orbitron font-bold text-white">
                      {cycle.winner ? cycle.winner.userName : 'Unknown'}
                    </h4>
                    <span className="text-xs text-cyan-400 font-semibold">
                      Station: {cycle.winner?.station || 'Sector Hub'}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Winning Score</span>
                    <span className="text-2xl font-orbitron font-bold text-yellow-400">
                      {cycle.winner ? cycle.winner.score.toLocaleString() : 0}
                    </span>
                  </div>
                </div>
              ))}

              {historyData.length === 0 && (
                <div className="col-span-2 py-12 text-center text-slate-500 text-xs font-orbitron">
                  NO HISTORICAL ARCHIVES RECORDED YET. TODAY IS SECTOR DAY 1.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom Bar: Action prompt */}
      <div className="sticky bottom-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-400 flex items-center space-x-3">
          <span className="text-yellow-400 font-bold">PRO TIP:</span>
          <span>Playing on Hard difficulty yields a massive score multiplier, propelling you up the daily leaderboard faster!</span>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="px-6 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs uppercase tracking-wider"
          >
            Back to Menu
          </button>
          <button
            onClick={onLaunchSortie}
            className="px-8 py-2.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-orbitron font-bold text-xs uppercase tracking-wider shadow-lg transform hover:scale-105 transition-all"
          >
            Launch Flight Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyLeaderboardView;
