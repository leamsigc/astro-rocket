import React, { useRef, useState } from 'react';

export interface MobileControlInput {
  joyActive: boolean;
  joyAngle: number;
  joyPower: number; // 0..1
  shooting: boolean;
  shield?: boolean;
}

interface MobileControlsProps {
  inputRef: React.MutableRefObject<MobileControlInput>;
  showShieldButton?: boolean;
  onFirstInteract?: () => void;
}

const JOY_RADIUS = 46;
const KNOB_MAX = 32;

const MobileControls: React.FC<MobileControlsProps> = ({
  inputRef,
  showShieldButton = false,
  onFirstInteract,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const shootPointerIdRef = useRef<number | null>(null);
  const shieldPointerIdRef = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [isShooting, setIsShooting] = useState(false);
  const [isShielding, setIsShielding] = useState(false);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, KNOB_MAX);
    const angle = Math.atan2(dy, dx);

    const nx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ny = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: nx, y: ny });

    const power = Math.min(1, dist / KNOB_MAX);
    inputRef.current.joyActive = power > 0.14;
    inputRef.current.joyAngle = angle;
    inputRef.current.joyPower = power;
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.joyActive = false;
    inputRef.current.joyPower = 0;
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none flex items-end justify-between px-5 pb-6 sm:px-8 sm:pb-7 select-none">
      {/* Left-side Analog Steering & Thrust Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          joyPointerIdRef.current = e.pointerId;
          setJoyActive(true);
          onFirstInteract?.();
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (joyPointerIdRef.current !== e.pointerId) return;
          resetJoystick();
        }}
        onPointerCancel={(e) => {
          if (joyPointerIdRef.current !== e.pointerId) return;
          resetJoystick();
        }}
        onLostPointerCapture={(e) => {
          if (joyPointerIdRef.current !== e.pointerId) return;
          resetJoystick();
        }}
        style={{ width: JOY_RADIUS * 2 + 12, height: JOY_RADIUS * 2 + 12 }}
        className={`pointer-events-auto touch-none relative rounded-full border-2 flex items-center justify-center transition-colors backdrop-blur-sm ${
          joyActive
            ? 'bg-slate-900/75 border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.3)]'
            : 'bg-slate-900/45 border-slate-600/60'
        }`}
        aria-label="Flight Joystick"
      >
        {/* Crosshair ring guides */}
        <div className="absolute inset-3 rounded-full border border-dashed border-slate-500/30 pointer-events-none" />
        <div className="w-1.5 h-1.5 rounded-full bg-slate-500/50 pointer-events-none" />

        {/* Movable thumbstick knob */}
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className={`w-11 h-11 rounded-full border-2 pointer-events-none transition-transform duration-75 flex items-center justify-center ${
            joyActive
              ? 'bg-cyan-400/90 border-white shadow-[0_0_15px_rgba(34,211,238,0.8)]'
              : 'bg-slate-700/85 border-slate-400/80'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white/30" />
        </div>
      </div>

      {/* Right-side Little Shoot Button (+ Optional Shield) */}
      <div className="flex items-end gap-3 pointer-events-none">
        {showShieldButton && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              shieldPointerIdRef.current = e.pointerId;
              setIsShielding(true);
              inputRef.current.shield = true;
              onFirstInteract?.();
            }}
            onPointerUp={(e) => {
              if (shieldPointerIdRef.current !== e.pointerId) return;
              shieldPointerIdRef.current = null;
              setIsShielding(false);
              inputRef.current.shield = false;
            }}
            onPointerCancel={(e) => {
              if (shieldPointerIdRef.current !== e.pointerId) return;
              shieldPointerIdRef.current = null;
              setIsShielding(false);
              inputRef.current.shield = false;
            }}
            onLostPointerCapture={(e) => {
              if (shieldPointerIdRef.current !== e.pointerId) return;
              shieldPointerIdRef.current = null;
              setIsShielding(false);
              inputRef.current.shield = false;
            }}
            className={`pointer-events-auto touch-none w-12 h-12 rounded-full border-2 flex items-center justify-center text-xs font-orbitron font-bold uppercase transition-all ${
              isShielding
                ? 'bg-cyan-500/85 border-white text-slate-950 scale-95 shadow-[0_0_16px_rgba(34,211,238,0.7)]'
                : 'bg-slate-900/60 border-cyan-500/50 text-cyan-300'
            }`}
            aria-label="Activate Shield"
          >
            SHD
          </button>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            shootPointerIdRef.current = e.pointerId;
            setIsShooting(true);
            inputRef.current.shooting = true;
            onFirstInteract?.();
          }}
          onPointerUp={(e) => {
            if (shootPointerIdRef.current !== e.pointerId) return;
            shootPointerIdRef.current = null;
            setIsShooting(false);
            inputRef.current.shooting = false;
          }}
          onPointerCancel={(e) => {
            if (shootPointerIdRef.current !== e.pointerId) return;
            shootPointerIdRef.current = null;
            setIsShooting(false);
            inputRef.current.shooting = false;
          }}
          onLostPointerCapture={(e) => {
            if (shootPointerIdRef.current !== e.pointerId) return;
            shootPointerIdRef.current = null;
            setIsShooting(false);
            inputRef.current.shooting = false;
          }}
          className={`pointer-events-auto touch-none w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center font-orbitron font-bold transition-all backdrop-blur-sm ${
            isShooting
              ? 'bg-red-500/90 border-yellow-300 text-white scale-90 shadow-[0_0_24px_rgba(239,68,68,0.85)]'
              : 'bg-red-950/65 border-red-400/75 text-red-200 hover:bg-red-900/70'
          }`}
          aria-label="Shoot"
        >
          <span className="w-3.5 h-3.5 rounded-full border-2 border-current flex items-center justify-center mb-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
          </span>
          <span className="text-[9px] tracking-widest">FIRE</span>
        </button>
      </div>
    </div>
  );
};

export default MobileControls;
