import React, { useEffect, useRef, useState } from 'react';
import { MultiplayerRoom, RocketSkin } from '../types';
import { INITIAL_SKINS } from '../constants';
import { drawRetroPixelRocket } from '../utils/retroModels';
import MobileControls, { MobileControlInput } from './MobileControls';

interface MultiplayerGameViewProps {
  room: MultiplayerRoom;
  playerId: string;
  ws: WebSocket;
  skin: RocketSkin;
  onGameOver: (winnerId: string, prize: number) => void;
  astronautGlassPixels: string[][];
}

interface PlayerState {
  x: number; y: number; rot: number; hp: number; shield: number;
}

interface Bullet {
  x: number; y: number; vx: number; vy: number; life: number; id: string;
}

const ARENA_RADIUS = 1500;

const MultiplayerGameView: React.FC<MultiplayerGameViewProps> = ({ room, playerId, ws, skin, onGameOver, astronautGlassPixels }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [health, setHealth] = useState(100);
  const [otherHealth, setOtherHealth] = useState(100);
  const mobileInputRef = useRef<MobileControlInput>({
    joyActive: false,
    joyAngle: 0,
    joyPower: 0,
    shooting: false,
  });
  const stateRef = useRef({
    me: { x: -800, y: 0, rot: 0, vx: 0, vy: 0, hp: 100, lastShot: 0, lastSync: 0 },
    other: { x: 800, y: 0, rot: Math.PI, hp: 100 },
    bullets: [] as Bullet[],
    otherBullets: [] as Bullet[],
    keys: {} as Record<string, boolean>
  });

  const isP1 = room.p1.id === playerId;
  const prizePool = (room.p1.bet + (room.p2?.bet || 0));

  useEffect(() => {
    // Initial position based on player index
    if (!isP1) {
      stateRef.current.me.x = 800;
      stateRef.current.me.rot = Math.PI;
      stateRef.current.other.x = -800;
      stateRef.current.other.rot = 0;
    }

    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'sync') {
        const s = data.state;
        stateRef.current.other.x = s.x;
        stateRef.current.other.y = s.y;
        stateRef.current.other.rot = s.rot;
        stateRef.current.other.hp = s.hp;
        setOtherHealth(s.hp);
        
        if (data.type === 'sync' && s.newBullets) {
          s.newBullets.forEach((b: any) => {
            stateRef.current.otherBullets.push(b);
          });
        }
      } else if (data.type === 'player_disconnected') {
        onGameOver(playerId, prizePool);
      }
    };

    ws.addEventListener('message', handleMessage);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
      stateRef.current.keys[e.key.toLowerCase()] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => stateRef.current.keys[e.key.toLowerCase()] = false;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let frame = 0;

    const loop = () => {
      frame++;
      const me = stateRef.current.me;
      const keys = stateRef.current.keys;
      const mob = mobileInputRef.current;

      // Movement
      const isThrusting = !!(keys['w'] || keys['arrowup']) || (mob.joyActive && mob.joyPower > 0.25);
      if (isThrusting) {
        const power = mob.joyActive ? Math.max(0.55, mob.joyPower) : 1;
        me.vx += Math.cos(me.rot) * 0.15 * power;
        me.vy += Math.sin(me.rot) * 0.15 * power;
      }
      if (keys['a'] || keys['arrowleft']) me.rot -= 0.08;
      if (keys['d'] || keys['arrowright']) me.rot += 0.08;
      if (mob.joyActive) {
        const diff = Math.atan2(Math.sin(mob.joyAngle - me.rot), Math.cos(mob.joyAngle - me.rot));
        me.rot += Math.sign(diff) * Math.min(Math.abs(diff), 0.13);
      }

      me.x += me.vx;
      me.y += me.vy;
      me.vx *= 0.98;
      me.vy *= 0.98;

      // Arena boundary (clamping to circle)
      const dist = Math.sqrt(me.x * me.x + me.y * me.y);
      if (dist > ARENA_RADIUS) {
        const angle = Math.atan2(me.y, me.x);
        me.x = Math.cos(angle) * ARENA_RADIUS;
        me.y = Math.sin(angle) * ARENA_RADIUS;
        me.vx *= -0.5; me.vy *= -0.5; // Bounce
      }

      const newBullets: Bullet[] = [];
      // Shooting
      if ((keys[' '] || keys['s'] || mob.shooting) && frame - me.lastShot > 15) {
        const b = {
          x: me.x + Math.cos(me.rot) * 10,
          y: me.y + Math.sin(me.rot) * 10,
          vx: Math.cos(me.rot) * 10 + me.vx,
          vy: Math.sin(me.rot) * 10 + me.vy,
          life: 100,
          id: Math.random().toString(36).substring(7)
        };
        stateRef.current.bullets.push(b);
        newBullets.push(b);
        me.lastShot = frame;
      }

      // Update bullets
      stateRef.current.bullets.forEach((b, i) => {
        b.x += b.vx; b.y += b.vy; b.life--;
        if (b.life <= 0) stateRef.current.bullets.splice(i, 1);
        
        // Collision with other
        const distToOther = Math.sqrt((b.x - stateRef.current.other.x)**2 + (b.y - stateRef.current.other.y)**2);
        if (distToOther < 20) {
          stateRef.current.bullets.splice(i, 1);
          // Only sender calculates hit? No, server is simple. 
          // Client confirms when THEY are hit.
        }
      });

      stateRef.current.otherBullets.forEach((b, i) => {
        b.x += b.vx; b.y += b.vy; b.life--;
        if (b.life <= 0) stateRef.current.otherBullets.splice(i, 1);
        
        const distToMe = Math.sqrt((b.x - me.x)**2 + (b.y - me.y)**2);
        if (distToMe < 20) {
          stateRef.current.otherBullets.splice(i, 1);
          me.hp -= 5;
          setHealth(me.hp);
          if (me.hp <= 0) onGameOver(isP1 ? (room.p2?.id || '') : room.p1.id, prizePool);
        }
      });

      // Sync
      if (frame - me.lastSync > 3) {
        ws.send(JSON.stringify({
          type: 'sync',
          state: { x: me.x, y: me.y, rot: me.rot, hp: me.hp, newBullets }
        }));
        me.lastSync = frame;
      }

      // Draw
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(canvas.width/2, canvas.height/2);
      ctx.scale(canvas.width / (ARENA_RADIUS * 2.5), canvas.height / (ARENA_RADIUS * 2.5));

      // Arena Circle
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, ARENA_RADIUS, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.fill();

      // Grid
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1;
      for(let i = -ARENA_RADIUS; i <= ARENA_RADIUS; i += 200) {
        ctx.beginPath(); ctx.moveTo(i, -ARENA_RADIUS); ctx.lineTo(i, ARENA_RADIUS); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-ARENA_RADIUS, i); ctx.lineTo(ARENA_RADIUS, i); ctx.stroke();
      }

      const drawShip = (x: number, y: number, rot: number, color: string, frameColor: string, isMoving: boolean) => {
        drawRetroPixelRocket(ctx, x, y, rot + Math.PI / 2, color, frameColor, {
          scale: 2.0,
          isMoving,
          frame,
        });
      };

      // Draw Me
      drawShip(me.x, me.y, me.rot, skin.color, skin.frameColor, isThrusting);

      // Draw Other
      const other = stateRef.current.other;
      const otherSkin = INITIAL_SKINS.find(s => s.id === (isP1 ? room.p2?.skinId : room.p1.skinId)) || INITIAL_SKINS[0];
      drawShip(other.x, other.y, other.rot, otherSkin.color, otherSkin.frameColor, false);

      // Bullets
      ctx.fillStyle = '#fde047';
      stateRef.current.bullets.forEach(b => ctx.fillRect(b.x-2, b.y-2, 4, 4));
      ctx.fillStyle = '#f43f5e';
      stateRef.current.otherBullets.forEach(b => ctx.fillRect(b.x-2, b.y-2, 4, 4));

      ctx.restore();

      if (me.hp > 0 && other.hp > 0) requestAnimationFrame(loop);
    };

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ws.removeEventListener('message', handleMessage);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
    };
  }, [playerId, isP1, room, ws, skin, onGameOver, prizePool]);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden">
      <canvas ref={canvasRef} className="block" />
      
      {/* UI Overlay */}
      <div className="absolute top-10 left-10 right-10 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col space-y-2">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">You (Pilot 1)</div>
          <div className="w-64 h-3 bg-slate-900 rounded-full border border-slate-800 overflow-hidden shadow-lg">
            <div className="h-full bg-cyan-500 transition-all duration-300" style={{ width: `${health}%` }} />
          </div>
          <div className="font-orbitron font-bold text-cyan-400">{health}% HP</div>
        </div>

        <div className="flex flex-col items-center">
          <div className="px-6 py-2 bg-slate-900/80 border-2 border-slate-800 rounded-full text-yellow-500 font-orbitron font-bold shadow-2xl">
            PRIZE: {prizePool} COINS
          </div>
        </div>

        <div className="flex flex-col items-end space-y-2 text-right">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Rival (Pilot 2)</div>
          <div className="w-64 h-3 bg-slate-900 rounded-full border border-slate-800 overflow-hidden shadow-lg">
            <div className="h-full bg-red-500 transition-all duration-300" style={{ width: `${otherHealth}%` }} />
          </div>
          <div className="font-orbitron font-bold text-red-400">{Math.floor(otherHealth)}% HP</div>
        </div>
      </div>

      <div className="absolute bottom-10 inset-x-0 flex justify-center pointer-events-none">
        <div className="text-[10px] text-slate-700 font-bold uppercase tracking-[1em] animate-pulse">Engage Target — Neutralize All Threats</div>
      </div>

      <MobileControls inputRef={mobileInputRef} />
    </div>
  );
};

export default MultiplayerGameView;
