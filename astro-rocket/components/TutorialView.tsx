
import React, { useEffect, useRef, useState } from 'react';
import { RocketSkin } from '../types';
import { drawRetroPixelAsteroid, drawRetroPixelRocket } from '../utils/retroModels';
import MobileControls, { MobileControlInput } from './MobileControls';

interface TutorialViewProps {
  skin: RocketSkin;
  onComplete: () => void;
  onQuit: () => void;
}

enum TutorialStep {
  TURN,
  FLY,
  SHOOT,
  COMPLETE
}

const TutorialView: React.FC<TutorialViewProps> = ({ skin, onComplete, onQuit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState<TutorialStep>(TutorialStep.TURN);
  const [speech, setSpeech] = useState("Turn with A / D or the Joystick");
  const mobileInputRef = useRef<MobileControlInput>({
    joyActive: false,
    joyAngle: -Math.PI / 2,
    joyPower: 0,
    shooting: false,
  });
  
  const stateRef = useRef({
    keys: { w: false, a: false, s: false, d: false, h: false },
    rotation: -Math.PI / 2,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    turnedCount: 0,
    flownCount: 0,
    shotStatic: false,
    lastShot: 0
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth / 3;
    canvas.height = window.innerHeight / 3;
    stateRef.current.x = canvas.width / 2;
    stateRef.current.y = canvas.height / 2;

    const createParticle = (x: number, y: number, color: string) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.5;
      particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 20 + Math.random() * 20, maxLife: 40, color
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
      const key = e.key.toLowerCase();
      if (key in stateRef.current.keys) (stateRef.current.keys as any)[key] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key in stateRef.current.keys) (stateRef.current.keys as any)[key] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const bullets: any[] = [];
    const asteroids: any[] = [];
    const particles: any[] = [];
    let frame = 0;
    let rafId = 0;

    const loop = () => {
      frame++;
      
      const mob = mobileInputRef.current;
      if (stateRef.current.keys.a) { stateRef.current.rotation -= 0.08; stateRef.current.turnedCount++; }
      if (stateRef.current.keys.d) { stateRef.current.rotation += 0.08; stateRef.current.turnedCount++; }

      if (mob.joyActive) {
        const diff = Math.atan2(
          Math.sin(mob.joyAngle - stateRef.current.rotation),
          Math.cos(mob.joyAngle - stateRef.current.rotation)
        );
        const turnStep = Math.min(Math.abs(diff), 0.12);
        stateRef.current.rotation += Math.sign(diff) * turnStep;
        stateRef.current.turnedCount += 2;
      }

      const isThrusting = !!(stateRef.current.keys.w || (mob.joyActive && mob.joyPower > 0.25));
      const forceMult = 0.05 * (mob.joyActive ? Math.max(0.55, mob.joyPower) : 1);
      if (isThrusting && step >= TutorialStep.FLY) {
        stateRef.current.vx += Math.cos(stateRef.current.rotation) * forceMult;
        stateRef.current.vy += Math.sin(stateRef.current.rotation) * forceMult;
        stateRef.current.flownCount++;
        
        if (Math.random() > 0.5) {
          const exX = stateRef.current.x - Math.cos(stateRef.current.rotation) * 6;
          const exY = stateRef.current.y - Math.sin(stateRef.current.rotation) * 6;
          createParticle(exX, exY, skin.color);
        }
      }
      if ((stateRef.current.keys.s || mob.shooting) && (frame - stateRef.current.lastShot > 15) && step >= TutorialStep.SHOOT) {
        bullets.push({
          x: stateRef.current.x,
          y: stateRef.current.y,
          vx: Math.cos(stateRef.current.rotation) * 5,
          vy: Math.sin(stateRef.current.rotation) * 5
        });
        stateRef.current.lastShot = frame;
      }

      stateRef.current.vx *= 0.98; stateRef.current.vy *= 0.98;
      stateRef.current.x += stateRef.current.vx; stateRef.current.y += stateRef.current.vy;

      if (stateRef.current.x < 0) stateRef.current.x = canvas.width;
      if (stateRef.current.x > canvas.width) stateRef.current.x = 0;
      if (stateRef.current.y < 0) stateRef.current.y = canvas.height;
      if (stateRef.current.y > canvas.height) stateRef.current.y = 0;

      bullets.forEach((b, i) => {
        b.x += b.vx; b.y += b.vy;
        if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) bullets.splice(i, 1);
      });

      particles.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0) particles.splice(i, 1);
      });

      if (step === TutorialStep.SHOOT && asteroids.length === 0 && !stateRef.current.shotStatic) {
        asteroids.push({ x: stateRef.current.x + Math.cos(stateRef.current.rotation) * 80, y: stateRef.current.y + Math.sin(stateRef.current.rotation) * 80, size: 12 });
      }

      asteroids.forEach((a, ai) => {
        bullets.forEach((b, bi) => {
          if (Math.sqrt((b.x-a.x)**2 + (b.y-a.y)**2) < a.size / 2 + 4) { asteroids.splice(ai, 1); bullets.splice(bi, 1); stateRef.current.shotStatic = true; }
        });
      });

      if (step === TutorialStep.TURN && stateRef.current.turnedCount > 100) {
        setStep(TutorialStep.FLY);
        setSpeech("Hold W or Push Joystick to Fly");
      } else if (step === TutorialStep.FLY && stateRef.current.flownCount > 100) {
        setStep(TutorialStep.SHOOT);
        setSpeech("Press S or Fire Button to Shoot");
      } else if (step === TutorialStep.SHOOT && stateRef.current.shotStatic) {
        setStep(TutorialStep.COMPLETE);
        setSpeech("Great work! You are ready.");
        setTimeout(onComplete, 2000);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = '#fde047';
      bullets.forEach(b => { ctx.fillRect(Math.round(b.x-1), Math.round(b.y-1), 2, 2); });
      
      asteroids.forEach(a => { drawRetroPixelAsteroid(ctx, a.x, a.y, a.size, 0); });

      particles.forEach(p => {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      });
      ctx.globalAlpha = 1;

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
          frame,
        }
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [skin, step, onComplete]);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full" style={{ imageRendering: 'pixelated' }} />
      <div className="absolute top-20 flex flex-col items-center">
        <div className="bg-white text-slate-900 px-8 py-5 rounded-3xl shadow-2xl relative border-4 border-slate-200">
           <p className="text-xl font-bold font-orbitron tracking-tighter">{speech}</p>
        </div>
      </div>
      <MobileControls inputRef={mobileInputRef} />
    </div>
  );
};

export default TutorialView;
