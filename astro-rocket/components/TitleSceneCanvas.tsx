import React, { useEffect, useRef } from 'react';
import { AstroSuitStyle, RocketSkin } from '../types';
import { drawCanvasPixelAstronaut, drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';

interface TitleSceneCanvasProps {
  suitStyle?: AstroSuitStyle;
  visorPixels?: string[][];
  skin: RocketSkin;
}

interface BGStar {
  x: number;
  y: number;
  size: number;
  twinkleOffset: number;
}

interface FloatingAsteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  rotSpeed: number;
  points: number[];
}

interface LaserBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const TitleSceneCanvas: React.FC<TitleSceneCanvasProps> = ({
  suitStyle = 'metal',
  visorPixels,
  skin,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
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

    const stars: BGStar[] = Array.from({ length: 140 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() > 0.78 ? 3 : 2,
      twinkleOffset: Math.random() * Math.PI * 2,
    }));

    const spawnAsteroid = (rightEdge = false): FloatingAsteroid => {
      const size = 14 + Math.floor(Math.random() * 14);
      return {
        x: rightEdge ? width + 40 : width * (0.45 + Math.random() * 0.55),
        y: height * (0.12 + Math.random() * 0.7),
        vx: -(0.7 + Math.random() * 1.1),
        vy: (Math.random() - 0.5) * 0.45,
        size,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.03,
        points: Array.from({ length: 8 }, () => (size / 2) * (0.76 + Math.random() * 0.42)),
      };
    };

    const asteroids: FloatingAsteroid[] = Array.from({ length: 8 }, () => spawnAsteroid(false));
    const bolts: LaserBolt[] = [];
    const sparks: Spark[] = [];

    let frame = 0;
    let lastShotFrame = 0;

    const drawPixelPlanet = (px: number, py: number, radius: number) => {
      ctx.save();
      ctx.translate(Math.round(px), Math.round(py));

      const block = Math.max(8, Math.round(radius / 13));
      const gridR = Math.ceil(radius / block);

      // Step through integer pixel cells so the entire planet edge & surface is pure chunky old-school pixels
      for (let gy = -gridR; gy <= gridR; gy++) {
        for (let gx = -gridR; gx <= gridR; gx++) {
          const distSq = gx * gx + gy * gy;
          if (distSq > gridR * gridR) continue;

          // Terminator night shadow on bottom-right
          const isDarkSide = gx + gy > gridR * 0.55;
          // Simple deterministic pixel biome islands
          const isLand =
            (gx >= -6 && gx <= -1 && gy >= -5 && gy <= 1) ||
            (gx >= 1 && gx <= 6 && gy >= -2 && gy <= 4) ||
            (gx >= -5 && gx <= 0 && gy >= 4 && gy <= 7);
          const isCloud =
            (gy === -4 && gx >= -2 && gx <= 4) ||
            (gy === 2 && gx >= -6 && gx <= -1);

          if (isDarkSide) {
            ctx.fillStyle = isLand ? '#064e3b' : '#172554';
          } else if (isCloud) {
            ctx.fillStyle = '#e2e8f0';
          } else if (isLand) {
            ctx.fillStyle = (gx + gy) % 4 === 0 ? '#14b8a6' : '#0f766e';
          } else {
            ctx.fillStyle = distSq > (gridR - 1) * (gridR - 1) ? '#38bdf8' : '#1d4ed8';
          }

          ctx.fillRect(gx * block, gy * block, block, block);
        }
      }

      // Stepped pixel ring crossing the planet
      for (let rx = -gridR - 5; rx <= gridR + 5; rx++) {
        const ry = Math.round(rx * -0.22);
        const insideDisc = rx * rx + ry * ry <= gridR * gridR;
        if (insideDisc && rx < 0) continue; // front half passes over, back half passes behind
        ctx.fillStyle = rx % 2 === 0 ? '#94a3b8' : '#cbd5e1';
        ctx.fillRect(rx * block, (ry + 1) * block, block, Math.max(4, Math.floor(block * 0.6)));
      }

      ctx.restore();
    };

    const render = () => {
      frame += 1;
      ctx.imageSmoothingEnabled = false;

      // Background
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, width, height);

      // Stars
      for (const s of stars) {
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.03 + s.twinkleOffset));
        ctx.fillStyle = `rgba(248, 250, 252, ${a.toFixed(2)})`;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }

      // Planet on the left side
      const planetR = Math.min(230, Math.max(125, Math.min(width, height) * 0.24));
      const planetX = width * 0.2;
      const planetY = height * 0.58;
      drawPixelPlanet(planetX, planetY, planetR);

      // Distant patrolling Astro Rocket
      const rocketX = width * 0.78 + Math.sin(frame * 0.012) * 35;
      const rocketY = height * 0.22 + Math.cos(frame * 0.018) * 14;
      drawRetroPixelRocket(ctx, rocketX, rocketY, -0.35 + Math.sin(frame * 0.02) * 0.08, skin.color, skin.frameColor, {
        scale: 2.0,
        isMoving: true,
        frame,
      });

      // Astronaut position hovering right in front of the planet, facing right
      const astroX = width * 0.26;
      const astroY = height * 0.42 + Math.sin(frame * 0.045) * 10;
      const astroPixelSize = Math.max(4, Math.min(6, Math.round(width / 230)));

      // Find nearest asteroid ahead of the astronaut to target
      let targetAst: FloatingAsteroid | null = null;
      let bestDist = Infinity;
      for (const ast of asteroids) {
        if (ast.x > astroX + 30) {
          const d = Math.hypot(ast.x - astroX, ast.y - astroY);
          if (d < bestDist) {
            bestDist = d;
            targetAst = ast;
          }
        }
      }

      const aimAngle = targetAst
        ? Math.atan2(targetAst.y - (astroY + 8 * astroPixelSize), targetAst.x - (astroX + 3 * astroPixelSize))
        : -0.08;

      // Fire blaster shots automatically toward the target asteroid
      if (targetAst && frame - lastShotFrame >= 28) {
        lastShotFrame = frame;
        const gunOriginX = astroX + 4 * astroPixelSize;
        const gunOriginY = astroY + 8 * astroPixelSize;
        const speed = 10.5;
        bolts.push({
          x: gunOriginX + Math.cos(aimAngle) * 18,
          y: gunOriginY + Math.sin(aimAngle) * 18,
          vx: Math.cos(aimAngle) * speed,
          vy: Math.sin(aimAngle) * speed,
          life: 110,
        });
        // Muzzle flash sparks
        for (let k = 0; k < 5; k++) {
          sparks.push({
            x: gunOriginX + Math.cos(aimAngle) * 20,
            y: gunOriginY + Math.sin(aimAngle) * 20,
            vx: Math.cos(aimAngle + (Math.random() - 0.5) * 0.7) * (2 + Math.random() * 2),
            vy: Math.sin(aimAngle + (Math.random() - 0.5) * 0.7) * (2 + Math.random() * 2),
            life: 14,
            maxLife: 14,
            size: 3,
            color: '#22d3ee',
          });
        }
      }

      // Draw Metal Pixel Astronaut with Air Jetpack
      drawCanvasPixelAstronaut(ctx, astroX, astroY, astroPixelSize, {
        suitStyle,
        facing: 1,
        jetpackFlame: frame % 6 < 4,
        hasGun: true,
        aimAngle,
        visorPixels,
      });

      // Update & draw laser bolts
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1;

        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(Math.round(b.x - 4), Math.round(b.y - 2), 10, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 1), 6, 2);

        let hit = false;
        for (let ai = asteroids.length - 1; ai >= 0; ai--) {
          const ast = asteroids[ai];
          if (Math.hypot(ast.x - b.x, ast.y - b.y) < ast.size * 0.65) {
            hit = true;
            // Shatter asteroid into retro pixel sparks
            for (let s = 0; s < 14; s++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 1 + Math.random() * 3.5;
              sparks.push({
                x: ast.x,
                y: ast.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 26 + Math.floor(Math.random() * 14),
                maxLife: 40,
                size: 3 + Math.floor(Math.random() * 3),
                color: s % 3 === 0 ? '#f59e0b' : '#94a3b8',
              });
            }
            asteroids.splice(ai, 1);
            asteroids.push(spawnAsteroid(true));
            break;
          }
        }

        if (hit || b.life <= 0 || b.x > width + 30 || b.y < -30 || b.y > height + 30) {
          bolts.splice(i, 1);
        }
      }

      // Update & draw asteroids
      for (let i = asteroids.length - 1; i >= 0; i--) {
        const ast = asteroids[i];
        ast.x += ast.vx;
        ast.y += ast.vy;
        ast.rot += ast.rotSpeed;

        drawRetroPixelAsteroid(ctx, ast.x, ast.y, ast.size, ast.rot, ast.points);

        if (ast.x < -50 || ast.y < -60 || ast.y > height + 60) {
          asteroids[i] = spawnAsteroid(true);
        }
      }

      // Update & draw pixel explosion sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [suitStyle, visorPixels, skin.color, skin.frameColor]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
      style={{ imageRendering: 'pixelated' }}
      aria-label="Animated space scene showing a planet and astronaut shooting asteroids"
    />
  );
};

export default TitleSceneCanvas;
