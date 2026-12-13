import React, { useEffect, useRef } from 'react';
import { RocketSkin } from '../types';
import { drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';

interface RocketShowcaseCanvasProps {
  skin: RocketSkin;
  weaponId?: string | null;
  variant?: 'hero' | 'card';
  className?: string;
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
}

interface ExhaustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const RocketShowcaseCanvas: React.FC<RocketShowcaseCanvasProps> = ({
  skin,
  weaponId,
  variant = 'hero',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };

    resize();
    window.addEventListener('resize', resize);

    const starCount = variant === 'hero' ? 130 : 60;
    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      z: 0.4 + Math.random() * 1.8,
      size: 1.5 + Math.random() * 1.5,
      alpha: 0.25 + Math.random() * 0.75,
    }));

    const asteroids = Array.from({ length: variant === 'hero' ? 5 : 2 }, (_, idx) => ({
      x: ((idx * 237 + 90) % Math.max(400, width || 800)),
      y: ((idx * 149 + 40) % Math.max(240, height || 500)),
      size: 12 + (idx % 3) * 6,
      rot: idx * 0.8,
      rotSpeed: (idx % 2 === 0 ? 1 : -1) * 0.012,
      vy: 0.35 + (idx % 3) * 0.25,
      points: Array.from({ length: 8 }, () => (6 + (idx % 3) * 3) * (0.78 + Math.random() * 0.38)),
    }));

    const exhaust: ExhaustParticle[] = [];
    let frame = 0;

    const render = () => {
      frame += 1;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);

      // Deep space background gradient
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#020617');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Pixel Starfield motion
      const speedMult = prefersReducedMotion ? 0 : variant === 'hero' ? 2.2 : 1.05;
      for (const s of stars) {
        s.y += s.z * speedMult;
        if (s.y > height + 4) {
          s.y = -4;
          s.x = Math.random() * width;
        }
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
        const px = Math.round(s.x);
        const py = Math.round(s.y);
        const ps = Math.round(s.size);
        ctx.fillRect(px, py, ps, ps);
      }

      // Drifting Retro Pixel Asteroids in backdrop
      for (const ast of asteroids) {
        if (!prefersReducedMotion) {
          ast.y += ast.vy;
          ast.rot += ast.rotSpeed;
          if (ast.y > height + 40) {
            ast.y = -40;
            ast.x = Math.random() * width;
          }
        }
        drawRetroPixelAsteroid(ctx, ast.x, ast.y, ast.size, ast.rot, ast.points);
      }

      const cx = width / 2;
      const cy = variant === 'hero' ? height * 0.42 : height * 0.52;
      const hoverY = prefersReducedMotion ? 0 : Math.sin(frame * 0.04) * (variant === 'hero' ? 7 : 3);
      const tilt = prefersReducedMotion ? 0 : Math.sin(frame * 0.025) * 0.05;
      const scale = variant === 'hero' ? Math.min(7.5, Math.max(5.0, width / 140)) : 4.2;

      // Blocky pixel exhaust particles
      if (!prefersReducedMotion && frame % 2 === 0) {
        exhaust.push({
          x: cx + (Math.random() - 0.5) * (scale * 1.5),
          y: cy + hoverY + scale * 8,
          vx: (Math.random() - 0.5) * 0.5,
          vy: 2 + Math.random() * 2,
          life: 22,
          maxLife: 22,
          size: Math.max(3, Math.round(scale * 0.7)),
          color: Math.random() > 0.4 ? '#f59e0b' : '#38bdf8',
        });
      }

      for (let i = exhaust.length - 1; i >= 0; i--) {
        const p = exhaust[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        if (p.life <= 0) {
          exhaust.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = (p.life / p.maxLife) * 0.7;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Retro Pixelated Triangular Ship Model
      drawRetroPixelRocket(ctx, cx, cy + hoverY, tilt, skin.color, skin.frameColor, {
        scale,
        isMoving: true,
        weaponId,
        frame,
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [skin.color, skin.frameColor, weaponId, variant]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-label={`Astro Rocket showcase displaying ${skin.name}`}
    />
  );
};

export default RocketShowcaseCanvas;
