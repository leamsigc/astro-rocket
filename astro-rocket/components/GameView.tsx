
import React, { useEffect, useRef, useState } from 'react';
import { GameMode, Mission, RocketSkin, Difficulty, Cosmetic, Equipment } from '../types';
import { TreasureChestIcon } from './PixelArt';
import { drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';
import MobileControls, { MobileControlInput } from './MobileControls';

interface GameViewProps {
  mode: GameMode;
  difficulty: Difficulty;
  activeMission: Mission | null;
  skin: RocketSkin;
  equippedEquipment: { slot: (string | null)[]; keybinds: string[] };
  coins: number;
  destroyerUses: number;
  setDestroyerUses: (u: number) => void;
  onGameOver: (score: number, kills: number, success: boolean, mode: GameMode) => void;
  onQuit: (score: number) => void;
  astronautGlassPixels: string[][];
  ownerId?: string;
  onAddCoins: (amt: number) => void;
  activeWeaponId: string | null;
  [key: string]: any;
}

interface Bullet { x: number; y: number; vx: number; vy: number; life: number; fromPlayer: boolean; type?: 'normal' | 'missile' | 'laser'; }
interface Asteroid { x: number; y: number; vx: number; vy: number; size: number; type: 'large' | 'medium' | 'small'; rotation: number; rotationSpeed: number; points: number[]; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number; }

const GameView: React.FC<GameViewProps> = ({ mode, difficulty, skin, equippedEquipment, destroyerUses, setDestroyerUses, onGameOver, onQuit, activeMission, astronautGlassPixels, ownedCosmeticIds, chestOpened, onOpenChest, onAddCoins, activeWeaponId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const humOscRef = useRef<OscillatorNode | null>(null);
  const humGainRef = useRef<GainNode | null>(null);
  
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100);
  const [shieldPercent, setShieldPercent] = useState(100);
  const [showChestDialog, setShowChestDialog] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [combo, setCombo] = useState(0);
  const showChestDialogRef = useRef(false);
  const chestOpenedRef = useRef(chestOpened);
  const gateOpenRef = useRef(false);

  useEffect(() => {
    showChestDialogRef.current = showChestDialog;
  }, [showChestDialog]);

  useEffect(() => {
    chestOpenedRef.current = chestOpened;
  }, [chestOpened]);

  useEffect(() => {
    gateOpenRef.current = gateOpen;
  }, [gateOpen]);

  const mobileInputRef = useRef<MobileControlInput>({
    joyActive: false,
    joyAngle: -Math.PI / 2,
    joyPower: 0,
    shooting: false,
    shield: false,
  });
  
  const stateRef = useRef({
    score: 0, health: 100, gameOver: false, keysPressed: {} as any, rotation: -Math.PI / 2, 
    x: 0, y: 0, vx: 0, vy: 0, bullets: [] as Bullet[], asteroids: [] as Asteroid[], particles: [] as Particle[],
    lastShot: 0, lastSpawn: 0, lastSecondaryShot: 0,
    counters: { small: 0, medium: 0, large: 0 },
    shieldActive: false, shieldPool: 100,
    shieldFlash: 0,
    invincibleUntil: Date.now() + 3000, 
    hasTshirt: equippedEquipment.slot.includes('tshirt'),
    hasSpeeder: equippedEquipment.slot.includes('speeder'),
    hasShield: equippedEquipment.slot.includes('shield'),
    difficultyMult: difficulty === Difficulty.EASY ? 0.6 : difficulty === Difficulty.HARD ? 1.5 : 1.0,
    shake: 0,
    combo: 0,
    lastKillTime: 0,
    chestPos: { x: 0, y: 0 },
    hasChest: false,
    chestSpawnedScore: 2000
  });

  const initAudio = () => {
    if (audioCtxRef.current) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = ctx;

      const hum = ctx.createOscillator();
      const hGain = ctx.createGain();
      hum.type = 'triangle';
      hum.frequency.setValueAtTime(45, ctx.currentTime);
      hGain.gain.setValueAtTime(0.04, ctx.currentTime);
      hum.connect(hGain);
      hGain.connect(ctx.destination);
      hum.start();
      humOscRef.current = hum;
      humGainRef.current = hGain;
    } catch {
      // ignore audio init restrictions
    }
  };

  const playExplosionSound = (isSmall: boolean) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isSmall ? 150 : 80, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(20, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pixelScale = window.innerWidth < 640 ? 2 : 3;
    canvas.width = Math.max(160, Math.floor(window.innerWidth / pixelScale));
    canvas.height = Math.max(160, Math.floor(window.innerHeight / pixelScale));
    stateRef.current.x = canvas.width / 2;
    stateRef.current.y = canvas.height / 2;

    const createParticle = (x: number, y: number, color: string) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2;
      stateRef.current.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 30 + Math.random() * 20, maxLife: 50, color, size: 1 + Math.random() * 2
      });
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) createParticle(x, y, color);
    };

    const createAsteroid = (x: number, y: number, type: 'large' | 'medium' | 'small'): Asteroid => {
      const size = type === 'large' ? 16 : type === 'medium' ? 8 : 4;
      const angle = Math.random() * Math.PI * 2;
      // Faster asteroids based on score
      const speedBoost = Math.min(1.5, stateRef.current.score / 5000);
      const speed = (type === 'large' ? 0.4 : type === 'medium' ? 0.8 : 1.2) * stateRef.current.difficultyMult * (1 + speedBoost);
      return {
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size, type,
        rotation: Math.random() * Math.PI * 2, rotationSpeed: (Math.random() - 0.5) * 0.05,
        points: Array.from({ length: 8 }).map(() => (size / 2) * (0.8 + Math.random() * 0.4))
      };
    };

    const splitAsteroid = (ast: Asteroid, idx: number) => {
      stateRef.current.asteroids.splice(idx, 1);
      playExplosionSound(ast.type === 'small');
      spawnParticles(ast.x, ast.y, '#64748b', ast.type === 'large' ? 15 : 8);
      stateRef.current.shake = Math.max(stateRef.current.shake, ast.type === 'large' ? 5 : 2);
      
      const now = Date.now();
      if (now - stateRef.current.lastKillTime < 2000) {
        stateRef.current.combo++;
      } else {
        stateRef.current.combo = 1;
      }
      stateRef.current.lastKillTime = now;
      setCombo(stateRef.current.combo);

      const comboMult = Math.min(5, 1 + (stateRef.current.combo - 1) * 0.1);

      if (ast.type === 'large') {
        stateRef.current.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
        stateRef.current.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
        stateRef.current.score += Math.floor(50 * comboMult);
      } else if (ast.type === 'medium') {
        for (let i = 0; i < 4; i++) stateRef.current.asteroids.push(createAsteroid(ast.x, ast.y, 'small'));
        stateRef.current.score += Math.floor(10 * comboMult);
      } else {
        stateRef.current.score += Math.floor(5 * comboMult);
      }
      setScore(stateRef.current.score);
    };

    // Initial asteroids
    for (let i = 0; i < 5; i++) {
      stateRef.current.asteroids.push(createAsteroid(Math.random() * canvas.width, Math.random() * canvas.height, 'large'));
    }

    let animationFrameId: number;
    const loop = (time: number) => {
      if (stateRef.current.gameOver) return;
      
      const keys = stateRef.current.keysPressed;
      const mob = mobileInputRef.current;
      if (keys['a']) stateRef.current.rotation -= 0.09;
      if (keys['d']) stateRef.current.rotation += 0.09;

      if (mob.joyActive) {
        const diff = Math.atan2(
          Math.sin(mob.joyAngle - stateRef.current.rotation),
          Math.cos(mob.joyAngle - stateRef.current.rotation)
        );
        const turnStep = Math.min(Math.abs(diff), 0.14);
        stateRef.current.rotation += Math.sign(diff) * turnStep;
      }

      const isThrusting = !!keys['w'] || (mob.joyActive && mob.joyPower > 0.25);
      let thrust = 0.07 * (stateRef.current.hasSpeeder ? 1.25 : 1) * (mob.joyActive ? Math.max(0.55, mob.joyPower) : 1);
      if (isThrusting) {
        stateRef.current.vx += Math.cos(stateRef.current.rotation) * thrust;
        stateRef.current.vy += Math.sin(stateRef.current.rotation) * thrust;
        // Small exhaust particles
        if (Math.random() > 0.5) {
           const exX = stateRef.current.x - Math.cos(stateRef.current.rotation) * 6;
           const exY = stateRef.current.y - Math.sin(stateRef.current.rotation) * 6;
           createParticle(exX, exY, skin.color);
        }
      }

      stateRef.current.vx *= 0.985; stateRef.current.vy *= 0.985;
      stateRef.current.x += stateRef.current.vx; stateRef.current.y += stateRef.current.vy;

      if (stateRef.current.x < -20) stateRef.current.x = canvas.width + 20;
      if (stateRef.current.x > canvas.width + 20) stateRef.current.x = -20;
      if (stateRef.current.y < -20) stateRef.current.y = canvas.height + 20;
      if (stateRef.current.y > canvas.height + 20) stateRef.current.y = -20;

      // Replenish Asteroids
      const maxAsteroids = 5 + Math.floor(stateRef.current.score / 2000);
      if (stateRef.current.asteroids.filter(a => a.type === 'large').length < maxAsteroids && time - stateRef.current.lastSpawn > 3000) {
          const side = Math.floor(Math.random() * 4);
          let sx, sy;
          if (side === 0) { sx = -30; sy = Math.random() * canvas.height; }
          else if (side === 1) { sx = canvas.width + 30; sy = Math.random() * canvas.height; }
          else if (side === 2) { sx = Math.random() * canvas.width; sy = -30; }
          else { sx = Math.random() * canvas.width; sy = canvas.height + 30; }
          stateRef.current.asteroids.push(createAsteroid(sx, sy, 'large'));
          stateRef.current.lastSpawn = time;
      }

      // Combo Decay
      if (Date.now() - stateRef.current.lastKillTime > 3000 && stateRef.current.combo > 0) {
        stateRef.current.combo = 0;
        setCombo(0);
      }

      // Spawning Chest/Gate
      if (stateRef.current.score >= stateRef.current.chestSpawnedScore && !stateRef.current.hasChest && !chestOpenedRef.current) {
        stateRef.current.hasChest = true;
        stateRef.current.chestPos = { x: canvas.width / 2, y: canvas.height / 2 };
      }

      // Interaction with chest
      if (stateRef.current.hasChest && !chestOpenedRef.current) {
        const actualDist = Math.sqrt((stateRef.current.x - stateRef.current.chestPos.x)**2 + (stateRef.current.y - stateRef.current.chestPos.y)**2);
        if (actualDist < 30 && !showChestDialogRef.current) {
          showChestDialogRef.current = true;
          setShowChestDialog(true);
        }
      }

      // Shield Logic
      const shieldIdx = equippedEquipment.slot.indexOf('shield');
      const shieldKey = shieldIdx !== -1 ? equippedEquipment.keybinds[shieldIdx] : null;
      stateRef.current.shieldActive = stateRef.current.hasShield && ((shieldKey !== null && !!keys[shieldKey]) || !!mob.shield) && stateRef.current.shieldPool > 0;
      if (stateRef.current.shieldActive) {
        stateRef.current.shieldPool -= 0.2;
        setShieldPercent(stateRef.current.shieldPool);
      } else if (stateRef.current.shieldPool < 100) {
        stateRef.current.shieldPool += 0.05;
        setShieldPercent(stateRef.current.shieldPool);
      }

      if ((keys['s'] || mob.shooting) && time - stateRef.current.lastShot > 250) {
        stateRef.current.bullets.push({ 
          x: stateRef.current.x, y: stateRef.current.y, 
          vx: Math.cos(stateRef.current.rotation) * 6.5, 
          vy: Math.sin(stateRef.current.rotation) * 6.5, 
          life: 110, fromPlayer: true 
        });
        stateRef.current.lastShot = time;
        initAudio(); 
      }

      if ((keys[' '] || keys['f'] || mob.shooting) && activeWeaponId && time - stateRef.current.lastSecondaryShot > (activeWeaponId === 'laser' ? 100 : 800)) {
        if (activeWeaponId === 'laser') {
          stateRef.current.bullets.push({ 
            x: stateRef.current.x, y: stateRef.current.y, 
            vx: Math.cos(stateRef.current.rotation) * 12, 
            vy: Math.sin(stateRef.current.rotation) * 12, 
            life: 30, fromPlayer: true, type: 'laser'
          });
        } else if (activeWeaponId === 'spread') {
          for (let i = -1; i <= 1; i++) {
            stateRef.current.bullets.push({ 
              x: stateRef.current.x, y: stateRef.current.y, 
              vx: Math.cos(stateRef.current.rotation + i * 0.2) * 6, 
              vy: Math.sin(stateRef.current.rotation + i * 0.2) * 6, 
              life: 80, fromPlayer: true, type: 'normal'
            });
          }
        }
        stateRef.current.lastSecondaryShot = time;
        initAudio();
      }

      for (let bi = stateRef.current.bullets.length - 1; bi >= 0; bi--) {
        const b = stateRef.current.bullets[bi];
        b.x += b.vx; b.y += b.vy; b.life--;
        let removeBullet = b.life <= 0;
        for (let ai = stateRef.current.asteroids.length - 1; ai >= 0; ai--) {
          const ast = stateRef.current.asteroids[ai];
          if (Math.sqrt((ast.x - b.x)**2 + (ast.y - b.y)**2) < ast.size/2 + 2) {
            if (b.type !== 'laser') removeBullet = true;
            splitAsteroid(ast, ai);
            if (removeBullet) break;
          }
        }
        if (removeBullet) {
          stateRef.current.bullets.splice(bi, 1);
        }
      }

      const invuln = Date.now() < stateRef.current.invincibleUntil;
      stateRef.current.asteroids.forEach((ast, ai) => {
        const dist = Math.sqrt((ast.x - stateRef.current.x)**2 + (ast.y - stateRef.current.y)**2);
        if (dist < ast.size / 2 + 4) {
          if (stateRef.current.shieldActive) {
            stateRef.current.shieldFlash = 15;
            stateRef.current.shieldPool -= 20;
            splitAsteroid(ast, ai);
          } else if (!invuln) {
            stateRef.current.health -= 25;
            setHealth(stateRef.current.health);
            playExplosionSound(false);
            spawnParticles(stateRef.current.x, stateRef.current.y, '#ef4444', 20);
            stateRef.current.shake = 10;
            stateRef.current.invincibleUntil = Date.now() + 1500;
            if (stateRef.current.health <= 0) {
              stateRef.current.gameOver = true;
              onGameOver(stateRef.current.score, 0, false, mode);
            }
          }
        }
      });

      // Clear & Pre-draw
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Apply Shake
      ctx.save();
      if (stateRef.current.shake > 0) {
        const sx = (Math.random() - 0.5) * stateRef.current.shake;
        const sy = (Math.random() - 0.5) * stateRef.current.shake;
        ctx.translate(sx, sy);
        stateRef.current.shake *= 0.9;
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for(let i=0; i<30; i++) ctx.fillRect((i*157)%canvas.width, (i*241)%canvas.height, 1, 1);

      // Gate / Treasure Chest rendering
      if (stateRef.current.hasChest) {
        ctx.save();
        ctx.translate(stateRef.current.chestPos.x, stateRef.current.chestPos.y);
        if (!gateOpenRef.current) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-40, -100); ctx.lineTo(-40, 100);
          ctx.moveTo(40, -100); ctx.lineTo(40, 100);
          ctx.stroke();
          ctx.globalAlpha = 0.1 + Math.sin(time/200)*0.1;
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-40, -100, 80, 200);
          ctx.globalAlpha = 1.0;
        }
        ctx.restore();
      }

      stateRef.current.asteroids.forEach(ast => {
        drawRetroPixelAsteroid(ctx, ast.x, ast.y, ast.size, ast.rotation, ast.points);
        ast.x += ast.vx; ast.y += ast.vy; ast.rotation += ast.rotationSpeed;
        if (ast.x < -40) ast.x = canvas.width + 40; if (ast.x > canvas.width + 40) ast.x = -40;
        if (ast.y < -40) ast.y = canvas.height + 40; if (ast.y > canvas.height + 40) ast.y = -40;
      });

      // Particles
      stateRef.current.particles.forEach((p, pi) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0) stateRef.current.particles.splice(pi, 1);
      });
      ctx.globalAlpha = 1.0;

      if (!invuln || Math.floor(time/100)%2 === 0) {
        drawRetroPixelRocket(
          ctx,
          stateRef.current.x,
          stateRef.current.y,
          stateRef.current.rotation + Math.PI / 2,
          skin.color,
          skin.frameColor,
          {
            scale: 1,
            isMoving: isThrusting,
            shieldActive: stateRef.current.shieldActive,
            weaponId: activeWeaponId,
            frame: Math.floor(time / 16),
          }
        );
      }

      ctx.fillStyle = '#fde047';
      stateRef.current.bullets.forEach(b => {
        if (b.type === 'laser') {
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 1), 3, 3);
        } else {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 1), 2, 2);
        }
      });

      ctx.restore(); // End Shake

      animationFrameId = requestAnimationFrame(loop);
    };
    animationFrameId = requestAnimationFrame(loop);

    const handleKey = (e: KeyboardEvent, isDown: boolean) => {
      if (e.code === 'Space' || e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
      stateRef.current.keysPressed[e.key.toLowerCase()] = isDown;
      if (isDown) initAudio();
    };
    const onKeyDown = (e: KeyboardEvent) => handleKey(e, true);
    const onKeyUp = (e: KeyboardEvent) => handleKey(e, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (humOscRef.current) {
        try { humOscRef.current.stop(); } catch {}
      }
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch {}
        audioCtxRef.current = null;
      }
    };
  }, [mode, difficulty, skin.color, equippedEquipment]);

  const hasRedKey = ownedCosmeticIds.includes('key_red');

  const handleOpenChest = () => {
    if (hasRedKey) {
      onOpenChest();
      onAddCoins(100);
      setGateOpen(true);
      setShowChestDialog(false);
    }
  };

  return (
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: 'pixelated' }} />
      
      {stateRef.current.hasChest && !chestOpened && (
        <div 
          className="absolute" 
          style={{ 
            left: `${stateRef.current.chestPos.x * 3}px`, 
            top: `${stateRef.current.chestPos.y * 3}px`, 
            transform: 'translate(-50%, -50%)' 
          }}
        >
          <TreasureChestIcon size={8} open={chestOpened} />
          {!showChestDialog && <div className="mt-4 text-[10px] font-bold text-center bg-black/60 px-2 rounded-full text-white animate-bounce">SECTOR GATE BLOCKED</div>}
        </div>
      )}

      {showChestDialog && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[200]">
          <div className="p-12 bg-slate-900 border-4 border-slate-700 rounded-[3rem] text-center max-w-lg w-full shadow-2xl">
            <h2 className="text-3xl font-orbitron font-bold text-yellow-500 mb-6 uppercase">Treasure Detected</h2>
            <div className="flex justify-center mb-8">
               <TreasureChestIcon size={12} open={false} />
            </div>
            <p className="text-slate-300 mb-8 uppercase text-sm font-bold tracking-widest">
              A locked treasure chest is blocking the sector gate. 
              Open it to proceed to the next area.
            </p>
            {!hasRedKey && <p className="text-red-500 mb-8 font-bold uppercase text-[10px]">⚠️ REQUIRE RED KEY FROM THE STORE</p>}
            
            <div className="flex flex-col space-y-4">
              <button 
                disabled={!hasRedKey}
                onClick={handleOpenChest}
                className={`py-4 rounded-2xl font-bold uppercase tracking-widest transition-all ${hasRedKey ? 'bg-green-600 hover:bg-green-500 shadow-lg' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
              >
                Use Red Key
              </button>
              <button 
                onClick={() => setShowChestDialog(false)}
                className="py-4 bg-slate-800 text-slate-400 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-700"
              >
                Continue Search
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combo Multiplier UI */}
      {combo > 1 && (
        <div className="absolute top-1/2 right-12 -translate-y-1/2 flex flex-col items-center">
           <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1">Combo</div>
           <div className="text-6xl font-orbitron font-bold text-white drop-shadow-[0_0_10px_rgba(34,211,238,0.5)] animate-bounce">
             x{combo}
           </div>
        </div>
      )}

      <div className="absolute top-4 left-4 right-4 sm:top-8 sm:left-8 sm:right-8 flex justify-between items-start pointer-events-none">
        <div className="space-y-2 sm:space-y-4">
          <div className="relative">
            <div className="text-3xl sm:text-6xl font-orbitron font-bold text-white drop-shadow-lg tabular-nums">{score}</div>
            <div className="text-[9px] sm:text-[10px] text-slate-500 uppercase font-bold tracking-[0.3em] sm:tracking-[0.4em] ml-0.5">Telemetry Units</div>
          </div>
          
          <div className="space-y-2 sm:space-y-3 p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm border border-slate-800 rounded-2xl">
            <div className="flex flex-col space-y-1">
              <div className="flex justify-between items-center text-[8px] font-bold text-red-500 uppercase tracking-widest">
                <span>Hull Integrity</span>
                <span>{health}%</span>
              </div>
              <div className="w-28 sm:w-48 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                 <div className="h-full bg-red-500 transition-all duration-300" style={{ width: `${health}%` }} />
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              <div className="flex justify-between items-center text-[8px] font-bold text-cyan-400 uppercase tracking-widest">
                <span>Shield Capacitor</span>
                <span>{Math.floor(shieldPercent)}%</span>
              </div>
              <div className="w-28 sm:w-48 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                 <div className="h-full bg-cyan-500 transition-all" style={{ width: `${shieldPercent}%` }} />
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col items-end space-y-3 sm:space-y-4 pointer-events-auto">
          <button onClick={() => onQuit(score)} className="px-4 py-2 sm:px-6 bg-red-950/40 border border-red-500/30 text-red-500 font-bold uppercase text-[10px] tracking-widest rounded-xl hover:bg-red-500/20 transition-all">Abort Sortie</button>
          
          <div className="flex space-x-2">
            {equippedEquipment.slot.map((s, i) => s && (
              <div key={i} className="w-10 h-10 bg-slate-900/80 border border-slate-700 rounded-lg flex flex-col items-center justify-center relative">
                <span className="absolute -top-1 -right-1 bg-cyan-600 text-[8px] px-1 rounded-sm uppercase font-bold">{equippedEquipment.keybinds[i]}</span>
                <div className="text-xs">
                  {s === 'shield' ? '🛡️' : s === 'speeder' ? '⚡' : '⚙️'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <MobileControls
        inputRef={mobileInputRef}
        showShieldButton={equippedEquipment.slot.includes('shield')}
        onFirstInteract={initAudio}
      />
    </div>
  );
};

export default GameView;
