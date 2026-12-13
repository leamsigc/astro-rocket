import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MultiplayerRoom, GameMode } from '../types';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { INITIAL_SKINS, EQUIPMENT } from '../constants';
import MultiplayerTransition from './MultiplayerTransition';

interface MultiplayerLobbyProps {
  onBack: () => void;
  gameState: any;
  userName: string;
  onStartGame: (room: MultiplayerRoom, playerId: string, ws: WebSocket) => void;
}

const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({ onBack, gameState, userName, onStartGame }) => {
  const [view, setView] = useState<'selection' | 'lobby'>('selection');
  const [roomCode, setRoomCode] = useState('');
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTransition, setShowTransition] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    
    if (isScanning) {
      scanner = new Html5QrcodeScanner(
        "reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );

      scanner.render(
        (decodedText: string) => {
          setRoomCode(decodedText.toUpperCase());
          setIsScanning(false);
        },
        (err: any) => {
          // Silent during scan
        }
      );

      scannerRef.current = scanner;
    }

    return () => {
      if (scanner) {
        // Attempt to stop and clear scanner
        scanner.clear().catch(e => {
          // This error is expected if the element is removed from DOM before clear completes
          console.warn("Scanner cleanup warning:", e);
        });
        scannerRef.current = null;
      }
    };
  }, [isScanning]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/multiplayer`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'room_created' || data.type === 'room_joined') {
        setRoom(data.room);
        setPlayerId(data.playerId);
        setView('lobby');
      } else if (data.type === 'room_updated') {
        setRoom(data.room);
        if (data.room.gameState === 'playing') {
          setShowTransition(true);
          setTimeout(() => {
            onStartGame(data.room, playerId!, wsRef.current!);
          }, 4500); // Wait for transition animation
        }
      } else if (data.type === 'room_destroyed') {
        setRoom(null);
        setView('selection');
        setError(data.message);
      } else if (data.type === 'error') {
        setError(data.message);
      }
    };

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, [playerId, onStartGame]);

  useEffect(() => {
    if (view === 'selection' && roomCode.length === 4) {
      joinRoom();
    }
  }, [roomCode, view]);

  const createRoom = () => {
    wsRef.current?.send(JSON.stringify({ 
      type: 'create_room', 
      name: userName, 
      coins: gameState.coins,
      skinId: gameState.activeSkinId, 
      weaponId: gameState.activeWeaponId 
    }));
  };

  const destroyRoom = () => {
    wsRef.current?.send(JSON.stringify({ type: 'destroy_room' }));
  };

  const joinRoom = () => {
    if (!roomCode) return;
    wsRef.current?.send(JSON.stringify({ 
      type: 'join_room', 
      roomId: roomCode.toUpperCase(), 
      name: userName, 
      coins: gameState.coins,
      skinId: gameState.activeSkinId, 
      weaponId: gameState.activeWeaponId 
    }));
  };

  const toggleReady = () => {
    if (!room || !playerId) return;
    const p = room.p1.id === playerId ? room.p1 : room.p2;
    if (!p) return;
    wsRef.current?.send(JSON.stringify({ 
      type: 'update_player', 
      ready: !p.ready 
    }));
  };

  const setBet = (amount: number) => {
    if (!room || !playerId) return;
    wsRef.current?.send(JSON.stringify({ 
      type: 'update_player', 
      bet: amount 
    }));
  };

  if (view === 'selection') {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-8 font-rajdhani text-white">
        <div className="w-full max-w-md bg-slate-900 border-2 border-slate-800 rounded-[3rem] p-12 shadow-2xl">
          <h1 className="text-3xl font-orbitron font-bold text-center mb-10 tracking-tighter uppercase underline decoration-cyan-500 underline-offset-8">Multiplayer Hub</h1>
          
          <div className="space-y-6">
            <button 
              onClick={createRoom}
              className="w-full py-6 bg-cyan-600 hover:bg-cyan-500 rounded-2xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-cyan-500/20"
            >
              Construct Room
            </button>
            
            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="px-4 text-slate-600 font-bold uppercase text-[10px]">OR JOIN BY CODE</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <div className={`space-y-4 ${isScanning ? 'invisible' : ''}`}>
              <input 
                type="text" 
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ENTER 4-CHAR CODE"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl p-4 text-center font-orbitron tracking-widest focus:border-cyan-500 outline-none"
              />
              <div className="flex space-x-2">
                <button 
                  onClick={joinRoom}
                  className="flex-grow py-4 bg-slate-800 hover:bg-slate-700 rounded-2xl font-bold uppercase tracking-widest transition-all"
                >
                  Sync
                </button>
                <button 
                  onClick={() => setIsScanning(true)}
                  className="px-6 py-4 bg-cyan-900/30 border border-cyan-500/50 hover:bg-cyan-500/20 rounded-2xl transition-all flex items-center justify-center"
                >
                  <svg className="w-5 h-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="3"/><rect x="14" y="7" width="3" height="3"/><rect x="7" y="14" width="3" height="3"/><path d="M14 14h3v3h-3z"/></svg>
                </button>
              </div>
            </div>

            {isScanning && (
              <div className="fixed inset-0 z-[110] bg-black/90 flex flex-col items-center justify-center p-6">
                 <div className="relative w-full max-w-sm">
                   <div id="reader" className="w-full bg-slate-900 rounded-3xl overflow-hidden border-2 border-cyan-500 shadow-[0_0_50px_rgba(6,182,212,0.3)]"></div>
                   <button 
                     onClick={() => setIsScanning(false)}
                     className="absolute -bottom-20 left-1/2 -translate-x-1/2 px-10 py-4 bg-red-600 rounded-full font-bold uppercase tracking-widest text-xs z-[120]"
                   >
                     Cancel Scan
                   </button>
                 </div>
              </div>
            )}

            {error && <p className="text-red-500 text-xs font-bold text-center uppercase tracking-tighter">{error}</p>}
          </div>

          <button onClick={onBack} className="mt-12 w-full py-4 text-slate-500 hover:text-white font-bold uppercase tracking-widest text-xs transition-colors">Abort Multiplayer</button>
        </div>
      </div>
    );
  }

  const isP1 = room?.p1.id === playerId;
  const me = isP1 ? room?.p1 : room?.p2;
  const other = isP1 ? room?.p2 : room?.p1;

  return (
    <>
      {showTransition && <MultiplayerTransition />}
      <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-8 font-rajdhani text-white">
        <div className="w-full max-w-4xl bg-slate-900 border-2 border-slate-800 rounded-[3rem] p-10 shadow-2xl flex space-x-10">
        
        {/* Left Side: Room Info */}
        <div className="w-1/3 flex flex-col items-center border-r-2 border-slate-800 pr-10">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">Transmission ID</h2>
          <div className="text-4xl font-orbitron font-bold text-cyan-400 mb-8 tracking-wider">{room?.id}</div>
          
          <div className="p-4 bg-white rounded-3xl mb-10 shadow-[0_0_30px_rgba(255,255,255,0.1)]">
            <QRCodeSVG value={room?.id || ''} size={150} />
          </div>
          
          {isP1 && (
            <button 
              onClick={destroyRoom}
              className="w-full py-4 bg-red-900/20 border border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl font-bold uppercase tracking-widest text-[10px] transition-all shadow-lg"
            >
              Destroy Room
            </button>
          )}

          <div className="mt-auto pt-6 border-t border-slate-800 w-full">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-widest block mb-4 text-center">Protocol Limits</label>
            <div className="flex justify-center space-x-2">
              {[2, 3, 4].map(n => (
                <button 
                  key={n} 
                  className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold border-2 transition-all ${n === 2 ? 'border-cyan-500 bg-cyan-500/20 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]' : 'border-slate-800 text-slate-700 hover:border-slate-700'}`}
                >
                  {n}P
                </button>
              ))}
            </div>
            <p className="text-[8px] text-slate-700 font-bold uppercase text-center mt-4 tracking-widest opacity-50 italic">Experimental Net Code</p>
          </div>
        </div>

        {/* Right Side: Players and Bet */}
        <div className="flex-grow">
          <div className="grid grid-cols-2 gap-8 mb-10">
            {/* Me */}
            <div className={`p-6 rounded-3xl border-2 transition-all ${me?.ready ? 'bg-cyan-500/10 border-cyan-500' : 'bg-slate-950 border-slate-800'}`}>
               <span className="text-[10px] font-bold text-slate-500 uppercase block mb-4">You (Pilot {isP1 ? '1' : '2'})</span>
               <div className="flex items-center space-x-4 mb-6">
                  <div className="w-12 h-12 rounded-lg" style={{ backgroundColor: INITIAL_SKINS.find(s => s.id === me?.skinId)?.color || '#ef4444' }} />
                  <div>
                    <h3 className="font-orbitron font-bold text-lg leading-none">{me?.name}</h3>
                    <p className="text-[10px] text-slate-500 uppercase font-bold mt-1">{me?.ready ? 'Ready for Sortie' : 'Standby'}</p>
                  </div>
               </div>
               
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Staked Coins</label>
                    <span className="text-[10px] font-bold text-cyan-500 uppercase">Balance: {gameState.coins}</span>
                  </div>
                  <div className="flex space-x-2">
                    {[0, 3, 5, 10].map(amt => (
                      <button 
                        key={amt}
                        onClick={() => setBet(amt)}
                        disabled={amt > gameState.coins}
                        className={`flex-grow py-2 rounded-xl border-2 font-bold transition-all ${amt > gameState.coins ? 'opacity-30 cursor-not-allowed border-slate-900 text-slate-800' : me?.bet === amt ? 'bg-cyan-500 border-cyan-400 text-white shadow-lg' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                      >
                        {amt === 0 ? 'FREE' : amt}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <input 
                      type="number"
                      placeholder=";custom coins"
                      value={me?.bet || ''}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value) || 0);
                        if (val <= gameState.coins) {
                          setBet(val);
                        }
                      }}
                      className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl p-3 text-center font-orbitron text-sm focus:border-cyan-500 outline-none transition-all placeholder:text-slate-800"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[8px] font-bold text-slate-600 uppercase">Coins</div>
                  </div>
                </div>
            </div>

            {/* Other */}
            <div className={`p-6 rounded-3xl border-2 transition-all ${other?.ready ? 'bg-cyan-500/10 border-cyan-500' : 'bg-slate-950 border-slate-800'}`}>
               <span className="text-[10px] font-bold text-slate-500 uppercase block mb-4">Rival (Pilot {isP1 ? '2' : '1'})</span>
               {other ? (
                 <>
                   <div className="flex items-center space-x-4 mb-6">
                      <div className="w-12 h-12 rounded-lg" style={{ backgroundColor: INITIAL_SKINS.find(s => s.id === other.skinId)?.color || '#3b82f6' }} />
                      <div>
                        <h3 className="font-orbitron font-bold text-lg leading-none">{other.name}</h3>
                        <p className="text-[10px] text-slate-500 uppercase font-bold mt-1">{other.ready ? 'Ready for Sortie' : 'In Hangar'}</p>
                      </div>
                   </div>
                   <div className="pt-4 border-t border-slate-800 space-y-2">
                     <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Balance:</span>
                        <span className="font-orbitron font-bold text-slate-300 text-xs">{other.coins} Coins</span>
                     </div>
                     <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Current Stake:</span>
                        <span className="font-orbitron font-bold text-cyan-400 text-xs">{other.bet || 0} Coins</span>
                     </div>
                   </div>
                 </>
               ) : (
                 <div className="flex flex-col items-center justify-center h-24 text-slate-700 animate-pulse">
                   <p className="text-xs font-bold uppercase tracking-widest">Waiting for Rival...</p>
                 </div>
               )}
            </div>
          </div>

          <div className="flex items-center justify-between space-x-6">
             <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">
               Both pilots must stake the same amount and ready up to engage.
             </div>
             <button 
               onClick={toggleReady}
               disabled={!other || (me?.bet !== other?.bet) || (me?.bet > gameState.coins)}
               className={`px-12 py-6 rounded-2xl font-orbitron font-bold text-xl tracking-widest transition-all ${me?.ready ? 'bg-green-600 shadow-lg shadow-green-500/20' : 'bg-slate-800 text-slate-500 hover:bg-slate-700 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed'}`}
             >
               {me?.ready ? 'LOCKED' : 'READY TO PLAY'}
             </button>
          </div>
          {error && <p className="text-red-500 text-xs font-bold text-center uppercase tracking-tighter mt-4">{error}</p>}
        </div>
      </div>
    </div>
  </>
  );
};

export default MultiplayerLobby;
