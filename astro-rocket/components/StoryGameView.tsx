import React, { useEffect, useRef, useState } from 'react';
import { AstroSuitStyle, GameMode, RocketSkin } from '../types';
import { STORY_CONFIG } from '../constants';
import { drawCanvasPixelAstronaut, drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';
import MobileControls, { MobileControlInput } from './MobileControls';

interface StoryGameViewProps {
  skin: RocketSkin;
  activeWeaponId: string | null;
  equippedEquipment: { slot: (string | null)[]; keybinds: string[] };
  suitStyle?: AstroSuitStyle;
  onGameOver: (score: number, rescued: number, success: boolean, mode: GameMode) => void;
  onQuit: (score: number) => void;
  onAddCoins: (amt: number) => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  type: 'normal' | 'laser';
}

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  type: 'large' | 'medium' | 'small';
  rot: number;
  rotSpeed: number;
  points: number[];
}

interface Cage {
  id: number;
  x: number;
  y: number;
  vy: number;
  hp: number;
  maxHp: number;
  freed: boolean;
  freedTimer: number;
  astroYOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const StoryGameView: React.FC<StoryGameViewProps> = ({
  skin,
  activeWeaponId,
  equippedEquipment,
  suitStyle = 'metal',
  onGameOver,
  onQuit,
  onAddCoins,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100);
  const [rescuedCount, setRescuedCount] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>('FOLLOW THE SCREEN RIGHT • SHOOT CAGES TO FREE ASTRONAUTS');
  const [leftEdgeWarning, setLeftEdgeWarning] = useState(false);
  const mobileInputRef = useRef<MobileControlInput>({
    joyActive: false,
    joyAngle: 0,
    joyPower: 0,
    shooting: false,
  });

  const stateRef = useRef({
    cameraX: 0,
    x: 110,
    y: 120,
    vx: 0,
    vy: 0,
    rotation: 0, // Pointing right initially!
    score: 0,
    health: 100,
    rescued: 0,
    gameOver: false,
    keys: {} as Record<string, boolean>,
    bullets: [] as Bullet[],
    asteroids: [] as Asteroid[],
    cages: [] as Cage[],
    particles: [] as Particle[],
    lastShot: 0,
    lastSpawnX: 0,
    invincibleUntil: Date.now() + 2500,
    hasSpeeder: equippedEquipment.slot.includes('speeder'),
    hasShield: equippedEquipment.slot.includes('shield'),
    shieldPool: 100,
  });

  useEffect(() => {
    const t = setTimeout(() => setBannerText(null), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pixelScale = window.innerWidth < 640 ? 2 : 3;
    canvas.width = Math.max(180, Math.floor(window.innerWidth / pixelScale));
    canvas.height = Math.max(180, Math.floor(window.innerHeight / pixelScale));
    stateRef.current.y = canvas.height / 2;
    stateRef.current.x = canvas.width * 0.28;

    const createAsteroid = (x: number, y: number, type: 'large' | 'medium' | 'small'): Asteroid => {
      const size = type === 'large' ? 16 : type === 'medium' ? 8 : 4;
      const angle = Math.PI + (Math.random() - 0.5) * 1.1; // Generally drifts toward player
      const spd = type === 'large' ? 0.35 : type === 'medium' ? 0.7 : 1.05;
      return {
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size,
        type,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.05,
        points: Array.from({ length: 8 }, () => (size / 2) * (0.76 + Math.random() * 0.42)),
      };
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 2.2;
        stateRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 24 + Math.random() * 16,
          maxLife: 40,
          color,
          size: 1 + Math.random() * 2,
        });
      }
    };

    // Place 6 caged astronauts spaced across the scrolling sector
    const cageSpacing = (STORY_CONFIG.SECTOR_LENGTH - 500) / STORY_CONFIG.TOTAL_CAGES;
    stateRef.current.cages = Array.from({ length: STORY_CONFIG.TOTAL_CAGES }, (_, i) => ({
      id: i + 1,
      x: 340 + i * cageSpacing,
      y: 44 + ((i * 71) % Math.max(40, canvas.height - 88)),
      vy: (i % 2 === 0 ? 1 : -1) * 0.18,
      hp: 3,
      maxHp: 3,
      freed: false,
      freedTimer: 0,
      astroYOffset: 0,
    }));

    // Initial asteroids ahead in world
    for (let i = 0; i < 7; i++) {
      stateRef.current.asteroids.push(
        createAsteroid(240 + i * 95, 25 + Math.random() * (canvas.height - 50), i % 2 === 0 ? 'large' : 'medium')
      );
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
      stateRef.current.keys[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let frame = 0;
    let rafId = 0;

    const loop = (time: number) => {
      frame += 1;
      const st = stateRef.current;
      if (st.gameOver) return;

      const keys = st.keys;
      const mob = mobileInputRef.current;

      // 1. Scroll screen to the right continuously
      st.cameraX += STORY_CONFIG.SCROLL_SPEED;

      // 2. Player Controls (Keyboard or Mobile Joystick)
      if (keys['a'] || keys['arrowleft']) st.rotation -= 0.09;
      if (keys['d'] || keys['arrowright']) st.rotation += 0.09;

      if (mob.joyActive) {
        const diff = Math.atan2(
          Math.sin(mob.joyAngle - st.rotation),
          Math.cos(mob.joyAngle - st.rotation)
        );
        const turnStep = Math.min(Math.abs(diff), 0.14);
        st.rotation += Math.sign(diff) * turnStep;
      }

      const thrust = 0.08 * (st.hasSpeeder ? 1.25 : 1) * (mob.joyActive ? Math.max(0.55, mob.joyPower) : 1);
      const isThrusting = !!(keys['w'] || keys['arrowup']) || (mob.joyActive && mob.joyPower > 0.25);
      if (isThrusting) {
        st.vx += Math.cos(st.rotation) * thrust;
        st.vy += Math.sin(st.rotation) * thrust;
        if (Math.random() > 0.45) {
          spawnParticles(
            st.x - Math.cos(st.rotation) * 6,
            st.y - Math.sin(st.rotation) * 6,
            skin.color,
            1
          );
        }
      }

      st.vx *= 0.98;
      st.vy *= 0.98;
      st.x += st.vx;
      st.y += st.vy;

      // Keep vertical bounds wrapped/clamped smoothly
      if (st.y < 14) { st.y = 14; st.vy = Math.abs(st.vy) * 0.4; }
      if (st.y > canvas.height - 14) { st.y = canvas.height - 14; st.vy = -Math.abs(st.vy) * 0.4; }

      // Follow-the-screen boundary check (must keep up with rightward scroll!)
      const leftBound = st.cameraX + 16;
      const rightBound = st.cameraX + canvas.width - 18;
      if (st.x < leftBound + 28) {
        setLeftEdgeWarning(true);
      } else {
        setLeftEdgeWarning(false);
      }
      if (st.x < leftBound) {
        st.x = leftBound;
        st.vx = Math.max(st.vx, STORY_CONFIG.SCROLL_SPEED + 0.3);
      }
      if (st.x > rightBound) {
        st.x = rightBound;
        st.vx = Math.min(st.vx, STORY_CONFIG.SCROLL_SPEED);
      }

      // 3. Shooting (S or Space or F or Mobile Shoot Button)
      const fireDelay = activeWeaponId === 'laser' ? 115 : activeWeaponId === 'spread' ? 320 : 210;
      if ((keys['s'] || keys[' '] || keys['f'] || mob.shooting) && time - st.lastShot > fireDelay) {
        if (activeWeaponId === 'laser') {
          st.bullets.push({
            x: st.x,
            y: st.y,
            vx: Math.cos(st.rotation) * 10 + STORY_CONFIG.SCROLL_SPEED,
            vy: Math.sin(st.rotation) * 10,
            life: 45,
            type: 'laser',
          });
        } else if (activeWeaponId === 'spread') {
          for (let i = -1; i <= 1; i++) {
            st.bullets.push({
              x: st.x,
              y: st.y,
              vx: Math.cos(st.rotation + i * 0.18) * 6.2 + STORY_CONFIG.SCROLL_SPEED,
              vy: Math.sin(st.rotation + i * 0.18) * 6.2,
              life: 75,
              type: 'normal',
            });
          }
        } else {
          st.bullets.push({
            x: st.x,
            y: st.y,
            vx: Math.cos(st.rotation) * 6.8 + STORY_CONFIG.SCROLL_SPEED,
            vy: Math.sin(st.rotation) * 6.8,
            life: 85,
            type: 'normal',
          });
        }
        st.lastShot = time;
      }

      // 4. Spawn fresh asteroids ahead as screen moves right
      if (st.cameraX - st.lastSpawnX > 72) {
        st.lastSpawnX = st.cameraX;
        const spawnX = st.cameraX + canvas.width + 26;
        const spawnY = 20 + Math.random() * (canvas.height - 40);
        st.asteroids.push(createAsteroid(spawnX, spawnY, Math.random() > 0.45 ? 'large' : 'medium'));
      }

      // 5. Update bullets & check collisions with asteroids and cages
      for (let bi = st.bullets.length - 1; bi >= 0; bi--) {
        const b = st.bullets[bi];
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1;

        let consumed = false;

        // Check Cage hits (Freeing astronauts!)
        for (const cage of st.cages) {
          if (cage.freed) continue;
          if (Math.hypot(cage.x - b.x, cage.y - b.y) < 18) {
            cage.hp -= 1;
            consumed = b.type !== 'laser';
            spawnParticles(b.x, b.y, '#38bdf8', 6);
            if (cage.hp <= 0) {
              cage.freed = true;
              st.rescued += 1;
              st.score += STORY_CONFIG.RESCUE_SCORE;
              setRescuedCount(st.rescued);
              setScore(st.score);
              onAddCoins(STORY_CONFIG.RESCUE_COINS);
              setBannerText(`ASTRONAUT RESCUED! (${st.rescued}/${STORY_CONFIG.TOTAL_CAGES}) +${STORY_CONFIG.RESCUE_COINS} COINS`);
              setTimeout(() => setBannerText(null), 2400);
              spawnParticles(cage.x, cage.y, '#94a3b8', 18);
              spawnParticles(cage.x, cage.y, '#22d3ee', 12);
            }
            break;
          }
        }

        // Check Asteroid hits
        if (!consumed) {
          for (let ai = st.asteroids.length - 1; ai >= 0; ai--) {
            const ast = st.asteroids[ai];
            if (Math.hypot(ast.x - b.x, ast.y - b.y) < ast.size / 2 + 3) {
              if (b.type !== 'laser') consumed = true;
              st.asteroids.splice(ai, 1);
              spawnParticles(ast.x, ast.y, '#64748b', ast.type === 'large' ? 12 : 7);
              if (ast.type === 'large') {
                st.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
                st.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
                st.score += 50;
              } else if (ast.type === 'medium') {
                st.asteroids.push(createAsteroid(ast.x, ast.y, 'small'));
                st.asteroids.push(createAsteroid(ast.x, ast.y, 'small'));
                st.score += 20;
              } else {
                st.score += 10;
              }
              setScore(st.score);
              break;
            }
          }
        }

        if (consumed || b.life <= 0) {
          st.bullets.splice(bi, 1);
        }
      }

      // 6. Update asteroids & player collisions
      const invuln = Date.now() < st.invincibleUntil;
      for (let ai = st.asteroids.length - 1; ai >= 0; ai--) {
        const ast = st.asteroids[ai];
        ast.x += ast.vx;
        ast.y += ast.vy;
        ast.rot += ast.rotSpeed;

        if (ast.y < 10 || ast.y > canvas.height - 10) ast.vy *= -1;

        if (ast.x < st.cameraX - 60) {
          st.asteroids.splice(ai, 1);
          continue;
        }

        if (Math.hypot(ast.x - st.x, ast.y - st.y) < ast.size / 2 + 4) {
          if (!invuln) {
            st.health -= 25;
            setHealth(Math.max(0, st.health));
            spawnParticles(st.x, st.y, '#ef4444', 18);
            st.invincibleUntil = Date.now() + 1400;
            if (st.health <= 0) {
              st.gameOver = true;
              onGameOver(st.score, st.rescued, false, GameMode.STORY);
              return;
            }
          }
        }
      }

      // 7. Update cages (bob gently; if rescued, astronaut floats happily away)
      for (const cage of st.cages) {
        if (!cage.freed) {
          cage.y += cage.vy;
          if (cage.y < 32 || cage.y > canvas.height - 32) cage.vy *= -1;
          // If a cage scrolled past the left edge, recycle it slightly ahead so the mission remains completable!
          if (cage.x < st.cameraX - 24) {
            cage.x = st.cameraX + canvas.width + 180;
          }
        } else {
          cage.freedTimer += 1;
          cage.astroYOffset -= 0.7;
        }
      }

      // Check Story Mode completion when all astronauts rescued or extraction gate reached
      if (st.rescued >= STORY_CONFIG.TOTAL_CAGES) {
        const allFreedSettled = st.cages.every((c) => !c.freed || c.freedTimer > 35);
        if (allFreedSettled) {
          st.gameOver = true;
          onAddCoins(STORY_CONFIG.COMPLETION_BONUS_COINS);
          onGameOver(st.score + 300, st.rescued, true, GameMode.STORY);
          return;
        }
      }

      // ---------------- RENDER ----------------
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Parallax background stars + distant planet
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 45; i++) {
        const sx = (((i * 173 - st.cameraX * 0.25) % canvas.width) + canvas.width) % canvas.width;
        const sy = (i * 211) % canvas.height;
        ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
      }

      // Distant background planet scrolling slowly
      const planetScreenX = ((canvas.width * 0.75 - st.cameraX * 0.08) % (canvas.width + 140));
      ctx.save();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.arc(Math.round(planetScreenX), Math.round(canvas.height * 0.28), 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(Math.round(planetScreenX - 14), Math.round(canvas.height * 0.28 - 8), 16, 10);
      ctx.restore();

      // World space camera transform
      ctx.save();
      ctx.translate(-Math.round(st.cameraX), 0);

      // Draw Cages & Trapped / Freed Astronauts
      for (const cage of st.cages) {
        if (cage.x < st.cameraX - 40 || cage.x > st.cameraX + canvas.width + 40) continue;

        if (!cage.freed) {
          // Trapped pixel astronaut inside cage
          drawCanvasPixelAstronaut(ctx, cage.x - 4, cage.y - 10, 1.5, {
            suitStyle: 'classic',
            facing: -1,
            walkPhase: frame * 0.15,
            jetpackFlame: false,
          });

          // Metal Cage frame & bars
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(cage.x - 14), Math.round(cage.y - 14), 28, 28);
          for (let bar = -8; bar <= 8; bar += 5) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(Math.round(cage.x + bar), Math.round(cage.y - 14), 1.5, 28);
          }
          // Lock pulse beacon
          ctx.fillStyle = frame % 20 < 10 ? '#ef4444' : '#fca5a5';
          ctx.fillRect(Math.round(cage.x - 2), Math.round(cage.y - 17), 4, 3);
        } else if (cage.freedTimer < 90) {
          // Freed astronaut jetpacking out!
          drawCanvasPixelAstronaut(ctx, cage.x - 4, cage.y - 10 + cage.astroYOffset, 1.5, {
            suitStyle: 'metal',
            facing: 1,
            jetpackFlame: true,
          });
        }
      }

      // Draw Retro Pixel Asteroids
      st.asteroids.forEach((ast) => {
        drawRetroPixelAsteroid(ctx, ast.x, ast.y, ast.size, ast.rot, ast.points);
      });

      // Draw Particles
      for (let pi = st.particles.length - 1; pi >= 0; pi--) {
        const p = st.particles[pi];
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        if (p.life <= 0) st.particles.splice(pi, 1);
      }
      ctx.globalAlpha = 1;

      // Draw Player Retro Pixel Rocket
      if (!invuln || Math.floor(time / 100) % 2 === 0) {
        drawRetroPixelRocket(
          ctx,
          st.x,
          st.y,
          st.rotation + Math.PI / 2,
          skin.color,
          skin.frameColor,
          {
            scale: 1,
            isMoving: isThrusting,
            weaponId: activeWeaponId,
            frame,
          }
        );
      }

      // Draw Bullets
      st.bullets.forEach((b) => {
        ctx.fillStyle = b.type === 'laser' ? '#22d3ee' : '#fde047';
        ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 1), b.type === 'laser' ? 4 : 2, 2);
      });

      ctx.restore();

      // Subtle left-scroll warning bar if player falls behind
      if (st.x < leftBound + 28) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(0, 0, 8, canvas.height);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [skin.color, skin.frameColor, activeWeaponId, suitStyle, onAddCoins, onGameOver]);

  return (
    <div className="absolute inset-0 bg-slate-950 select-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: 'pixelated' }} />

      {/* Top HUD */}
      <div className="absolute top-4 left-4 right-4 sm:top-6 sm:left-8 sm:right-8 flex justify-between items-start pointer-events-none">
        <div className="space-y-2 sm:space-y-3">
          <div>
            <div className="text-[9px] sm:text-[10px] text-cyan-400 uppercase font-bold tracking-[0.35em] sm:tracking-[0.4em]">STORY MODE</div>
            <div className="text-3xl sm:text-5xl font-orbitron font-bold text-white tabular-nums">{score}</div>
          </div>

          <div className="flex items-center space-x-3 sm:space-x-4 p-2.5 sm:p-3.5 bg-slate-900/70 backdrop-blur-sm border border-slate-800 rounded-2xl">
            <div className="flex flex-col space-y-1">
              <div className="flex justify-between text-[8px] sm:text-[9px] font-bold text-red-400 uppercase tracking-widest">
                <span>Hull</span>
                <span className="ml-2 sm:ml-4">{health}%</span>
              </div>
              <div className="w-20 sm:w-36 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-red-500 transition-all" style={{ width: `${health}%` }} />
              </div>
            </div>

            <div className="h-8 w-px bg-slate-800" />

            <div className="flex flex-col">
              <span className="text-[8px] sm:text-[9px] font-bold text-cyan-400 uppercase tracking-widest">Freed</span>
              <span className="text-base sm:text-xl font-orbitron font-bold text-white">
                {rescuedCount} / {STORY_CONFIG.TOTAL_CAGES}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => onQuit(score)}
          className="pointer-events-auto px-4 py-2 sm:px-6 sm:py-2.5 bg-red-950/60 border border-red-500/40 text-red-400 font-bold uppercase text-[10px] sm:text-xs tracking-widest rounded-xl hover:bg-red-500/20 transition-all"
        >
          Abort Story
        </button>
      </div>

      {/* Left-side keep-up alert */}
      {leftEdgeWarning && (
        <div className="absolute left-6 top-1/2 -translate-y-1/2 px-4 py-2 bg-red-600/80 border border-red-300 rounded-xl font-orbitron font-bold text-xs uppercase tracking-widest animate-pulse pointer-events-none">
          → FLY RIGHT! FOLLOW SCREEN →
        </div>
      )}

      {/* Rescue / Intro Banner */}
      {bannerText && (
        <div className="absolute bottom-28 sm:bottom-12 inset-x-0 flex justify-center pointer-events-none px-4">
          <div className="px-6 py-3 bg-slate-900/90 border-2 border-cyan-400/60 rounded-2xl font-orbitron font-bold text-xs sm:text-sm text-cyan-300 uppercase tracking-widest shadow-2xl">
            {bannerText}
          </div>
        </div>
      )}

      <MobileControls inputRef={mobileInputRef} />
    </div>
  );
};

export default StoryGameView;
