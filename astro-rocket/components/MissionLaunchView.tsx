import React, { useEffect, useRef, useState } from 'react';
import { AstroSuitStyle, RocketSkin } from '../types';
import { drawCanvasPixelAstronaut, drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';

interface MissionLaunchViewProps {
  skin: RocketSkin;
  suitStyle?: AstroSuitStyle;
  visorPixels?: string[][];
  weaponId?: string | null;
  modeLabel?: string;
  onComplete: () => void;
}

const TOTAL_DURATION_MS = 5800;

const MissionLaunchView: React.FC<MissionLaunchViewProps> = ({
  skin,
  suitStyle = 'metal',
  visorPixels,
  weaponId,
  modeLabel = 'MISSION DEPLOYMENT',
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phaseLabel, setPhaseLabel] = useState('WALKING TO LAUNCHPAD');
  const completedRef = useRef(false);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 197 + 31) % 1000) / 1000,
      y: ((i * 313 + 79) % 1000) / 1000,
      size: i % 5 === 0 ? 3 : 2,
    }));

    const debris: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string }[] = [];
    const laserBolts: { x: number; y: number; vy: number }[] = [];

    const startTime = performance.now();
    let asteroidDestroyed = false;
    let shotFired = false;
    let rafId = 0;

    const asteroidPoints = [19, 23, 17, 25, 20, 22, 16, 24];

    const sceneryAsteroids = [
      { xFrac: 0.22, yOffset: -height * 1.18, size: 16, rot: 0.4, speed: 0.01 },
      { xFrac: 0.78, yOffset: -height * 1.28, size: 14, rot: 1.2, speed: -0.012 },
      { xFrac: 0.34, yOffset: -height * 1.44, size: 10, rot: 2.1, speed: 0.015 },
      { xFrac: 0.68, yOffset: -height * 1.05, size: 12, rot: 0.8, speed: -0.008 },
    ];

    const render = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / TOTAL_DURATION_MS);

      ctx.imageSmoothingEnabled = false;
      const groundY = height * 0.74;
      const rocketBaseX = width * 0.56;
      const rocketRestingY = groundY - 64;
      const spaceTargetScreenY = height * 0.48;
      const climbDist = height * 1.35;
      const targetCameraOffset = climbDist - (rocketRestingY - spaceTargetScreenY);

      // Smooth camera upward scroll during liftoff (0.54 -> 0.84) settling in deep space scenery
      const climbT = p > 0.54 ? Math.min(1, (p - 0.54) / 0.30) : 0;
      const easedClimb = 1 - Math.pow(1 - climbT, 2);
      const cameraOffsetY = easedClimb * targetCameraOffset;

      // Update UI phase subtitle
      if (p < 0.22) setPhaseLabel('WALKING TO LAUNCHPAD');
      else if (p < 0.38) setPhaseLabel('DEPLOYING BOARDING STAIRS');
      else if (p < 0.54) setPhaseLabel('ASCENDING INTO COCKPIT');
      else if (p < 0.82) setPhaseLabel('LUNAR IGNITION · ENTERING SPACE');
      else setPhaseLabel('SCANNING SECTOR · READY FOR LAUNCH');

      // Deep space sky
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, width, height);

      // Parallax stars
      stars.forEach((s, idx) => {
        const sx = s.x * width;
        const sy = ((s.y * height + cameraOffsetY * (0.25 + (idx % 3) * 0.15)) % height);
        ctx.fillStyle = idx % 4 === 0 ? '#bae6fd' : '#e2e8f0';
        ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
      });

      // Distant Earth pixel planet
      const earthX = width * 0.22;
      const earthY = height * 0.24 + cameraOffsetY * 0.35;
      if (earthY < height + 120) {
        ctx.save();
        ctx.translate(Math.round(earthX), Math.round(earthY));
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(-30, -24, 28, 18);
        ctx.fillRect(4, 6, 26, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-36, -6, 32, 8);
        ctx.fillRect(8, -28, 22, 8);
        ctx.restore();
      }

      // World layer shifted by cameraOffsetY
      ctx.save();
      ctx.translate(0, cameraOffsetY);

      // Lunar ground & craters
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, groundY, width, height * 0.6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, groundY, width, 6);

      // Lunar craters
      const craters = [
        { x: width * 0.14, y: groundY + 34, w: 92, h: 24 },
        { x: width * 0.38, y: groundY + 62, w: 68, h: 18 },
        { x: width * 0.76, y: groundY + 40, w: 112, h: 28 },
      ];
      craters.forEach((c) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.w, c.h);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(Math.round(c.x + 6), Math.round(c.y + c.h - 6), c.w - 12, 6);
      });

      // Steel Launchpad Platform under rocket
      ctx.fillStyle = '#334155';
      ctx.fillRect(Math.round(rocketBaseX - 64), Math.round(groundY - 12), 128, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(Math.round(rocketBaseX - 64), Math.round(groundY - 14), 128, 3);
      // Gantry tower beside rocket
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(Math.round(rocketBaseX + 44), Math.round(groundY - 150), 14, 138);
      ctx.fillStyle = '#475569';
      for (let gy = 0; gy < 120; gy += 22) {
        ctx.fillRect(Math.round(rocketBaseX + 42), Math.round(groundY - 142 + gy), 18, 4);
      }

      // Compute Rocket Y position & turn/look rotation in world coordinates
      let rocketWorldY = rocketRestingY;
      let rocketWorldX = rocketBaseX;
      let rocketRotation = 0;

      if (p > 0.54) {
        rocketWorldY = rocketRestingY - easedClimb * climbDist;
        rocketWorldX = rocketBaseX + (width * 0.5 - rocketBaseX) * easedClimb;
      }

      // After entering scenery (p >= 0.82), rocket turns around & looks around the space scene before starting directly
      if (p >= 0.82) {
        const lookT = Math.min(1, (p - 0.82) / 0.16);
        const endFacing = modeLabel.includes('STORY') ? Math.PI / 2 : 0;
        if (lookT < 0.32) {
          const t = lookT / 0.32;
          rocketRotation = -Math.PI * 0.7 * Math.sin((t * Math.PI) / 2);
        } else if (lookT < 0.72) {
          const t = (lookT - 0.32) / 0.40;
          rocketRotation = -Math.PI * 0.7 + Math.PI * 1.45 * (0.5 - 0.5 * Math.cos(t * Math.PI));
        } else {
          const t = (lookT - 0.72) / 0.28;
          rocketRotation = Math.PI * 0.75 + (endFacing - Math.PI * 0.75) * (0.5 - 0.5 * Math.cos(t * Math.PI));
        }
      }

      // Compute high-quality descending/retracting boarding stairs
      let stairsExtend = 0;
      if (p >= 0.22 && p < 0.38) {
        stairsExtend = (p - 0.22) / 0.16;
      } else if (p >= 0.38 && p < 0.52) {
        stairsExtend = 1;
      } else if (p >= 0.52 && p < 0.58) {
        stairsExtend = Math.max(0, 1 - (p - 0.52) / 0.06);
      }

      const stairTopX = rocketBaseX - 24;
      const stairTopY = rocketRestingY + 4;
      const stairBottomX = rocketBaseX - 88;
      const stairBottomY = groundY - 12;

      if (stairsExtend > 0.02) {
        const curBottomX = stairTopX + (stairBottomX - stairTopX) * stairsExtend;
        const curBottomY = stairTopY + (stairBottomY - stairTopY) * stairsExtend;

        ctx.save();
        // Shadow on lunar pad
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.fillRect(
          Math.round(curBottomX - 6),
          Math.round(groundY - 12),
          Math.round((stairTopX - curBottomX) + 12),
          5
        );

        // Hydraulic telescopic support struts
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(stairTopX - 2, stairTopY + 18);
        ctx.lineTo(curBottomX + 12, curBottomY);
        ctx.stroke();

        // Main twin metallic side rails (high-quality look)
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(stairTopX, stairTopY);
        ctx.lineTo(curBottomX, curBottomY);
        ctx.stroke();

        // Handrail above steps
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(stairTopX - 4, stairTopY - 16);
        ctx.lineTo(curBottomX - 4, curBottomY - 16);
        ctx.stroke();

        // Vertical handrail stanchions & glowing precision stair treads
        const stepCount = 7;
        for (let s = 1; s <= stepCount; s++) {
          const st = s / stepCount;
          if (st > stairsExtend) continue;
          const sx = stairTopX + (stairBottomX - stairTopX) * st;
          const sy = stairTopY + (stairBottomY - stairTopY) * st;

          // Tread plate
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(Math.round(sx - 12), Math.round(sy - 2), 18, 4);
          // Glowing cyan step indicator edge
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(Math.round(sx - 12), Math.round(sy + 2), 18, 2);
          // Stanchion post
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(Math.round(sx - 4), Math.round(sy - 16), 2, 14);
        }
        ctx.restore();
      }

      // Draw Rocket (Retro Pixelated Ship Model)
      const isLiftoff = p >= 0.54 && p < 0.85;
      if (isLiftoff && Math.random() > 0.25) {
        debris.push({
          x: rocketWorldX + (Math.random() - 0.5) * 24,
          y: rocketWorldY + 44,
          vx: (Math.random() - 0.5) * 3.5,
          vy: 2 + Math.random() * 4,
          life: 24,
          maxLife: 24,
          size: 5,
          color: Math.random() > 0.4 ? '#f97316' : '#fde047',
        });
      }

      // Draw upper space scenery asteroids around the arrival area
      sceneryAsteroids.forEach((sa) => {
        drawRetroPixelAsteroid(
          ctx,
          width * sa.xFrac,
          rocketRestingY + sa.yOffset,
          sa.size,
          sa.rot + elapsed * 0.001 * sa.speed * 40,
          asteroidPoints,
          '#64748b'
        );
      });

      // Launch rumble micro-shake during ignition
      const rumbleX = isLiftoff && p < 0.68 ? (Math.random() - 0.5) * 4 : 0;
      drawRetroPixelRocket(
        ctx,
        rocketWorldX + rumbleX,
        rocketWorldY,
        rocketRotation,
        skin.color,
        skin.frameColor,
        {
          scale: 4.0,
          isMoving: isLiftoff,
          weaponId,
          frame: Math.floor(elapsed / 16),
        }
      );

      // Draw Astronaut walking to rocket, standing in front, then climbing stairs into rocket
      const astroSize = 3.2;
      const astroFootOffset = 14 * astroSize;
      const startWalkX = width * 0.22;
      const waitX = stairBottomX - 18;

      if (p < 0.54) {
        let ax = waitX;
        let ay = groundY - 12 - astroFootOffset;
        let walkPhase = 0;

        if (p < 0.22) {
          const wt = p / 0.22;
          ax = startWalkX + (waitX - startWalkX) * wt;
          ay = groundY - 12 - astroFootOffset;
          walkPhase = elapsed * 0.015;
        } else if (p < 0.38) {
          // Standing in front waiting for stairs to descend
          ax = waitX;
          ay = groundY - 12 - astroFootOffset;
          walkPhase = 0;
        } else {
          // Climbing the stairs smoothly into rocket hatch
          const bt = Math.min(1, (p - 0.38) / 0.14);
          ax = waitX + (stairTopX + 4 - waitX) * bt;
          ay = (groundY - 12 - astroFootOffset) + ((stairTopY - astroFootOffset + 6) - (groundY - 12 - astroFootOffset)) * bt;
          walkPhase = elapsed * 0.02;
        }

        if (p < 0.52) {
          drawCanvasPixelAstronaut(ctx, ax, ay, astroSize, {
            suitStyle,
            facing: 1,
            walkPhase,
            jetpackFlame: false,
            visorPixels,
          });
        }
      }

      // Asteroid in Upper Space Scene that gets destroyed when rocket flies up into scene
      const astWorldX = rocketBaseX;
      const astWorldY = rocketRestingY - height * 0.78;

      if (!asteroidDestroyed) {
        drawRetroPixelAsteroid(ctx, astWorldX, astWorldY, 32, elapsed * 0.001, asteroidPoints, '#64748b');
      }

      // Fire laser from rocket toward asteroid at p >= 0.70
      if (p >= 0.70 && !shotFired) {
        shotFired = true;
        laserBolts.push({ x: rocketWorldX, y: rocketWorldY - 40, vy: -22 });
      }

      for (let i = laserBolts.length - 1; i >= 0; i--) {
        const b = laserBolts[i];
        b.y += b.vy;
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 12), 6, 22);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 10), 2, 18);

        if (!asteroidDestroyed && b.y <= astWorldY + 26) {
          asteroidDestroyed = true;
          laserBolts.splice(i, 1);
          for (let k = 0; k < 28; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.8 + Math.random() * 5.2;
            debris.push({
              x: astWorldX,
              y: astWorldY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 32,
              maxLife: 32,
              size: 4 + Math.floor(Math.random() * 5),
              color: k % 3 === 0 ? '#f59e0b' : k % 2 === 0 ? '#94a3b8' : '#fde047',
            });
          }
        }
      }

      // Particles / Exhaust / Asteroid Debris
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.x += d.vx;
        d.y += d.vy;
        d.life -= 1;
        if (d.life <= 0) {
          debris.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = d.life / d.maxLife;
        ctx.fillStyle = d.color;
        ctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      if (p >= 1) {
        finish();
        return;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [skin.color, skin.frameColor, suitStyle, visorPixels, weaponId]);

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950 text-white select-none overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" style={{ imageRendering: 'pixelated' }} />

      {/* Top HUD */}
      <div className="absolute top-6 inset-x-8 flex items-center justify-between z-10 pointer-events-none">
        <div>
          <span className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.4em] block">
            {modeLabel}
          </span>
          <h2 className="text-xl sm:text-2xl font-orbitron font-bold text-white tracking-tight">
            {phaseLabel}
          </h2>
        </div>

        <button
          onClick={finish}
          className="pointer-events-auto min-h-[40px] px-5 py-2 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 hover:border-slate-500 text-xs font-semibold text-slate-200 transition-colors"
        >
          Skip Launch
        </button>
      </div>
    </div>
  );
};

export default MissionLaunchView;
