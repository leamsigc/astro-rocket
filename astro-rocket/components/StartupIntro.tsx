import React, { useEffect, useRef, useState } from 'react';

interface StartupIntroProps {
  onComplete: () => void;
}

const INTRO_VIDEO_SRC = '/assets/aistudio/WhatsApp_Video_2026-11-28_at_13.28.32_a9f432b0.mp4';

const StartupIntro: React.FC<StartupIntroProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);
  const [needsManualPlay, setNeedsManualPlay] = useState(false);
  const [showPresents, setShowPresents] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    setTimeout(() => onComplete(), 320);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        setNeedsManualPlay(true);
      });
    }
  }, []);

  const handleManualPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    setNeedsManualPlay(false);
    video.play().catch(() => finishIntro());
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime >= 1.0 && !showPresents) {
      setShowPresents(true);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[1000] bg-black text-white select-none transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
        {/* Exact 800x720 aspect wrapper so "PRESENTS" sits directly below the Star frame */}
        <div className="relative w-full max-w-[min(92vw,74vh)] aspect-[10/9] flex items-center justify-center">
          <video
            ref={videoRef}
            src={INTRO_VIDEO_SRC}
            autoPlay
            playsInline
            muted
            onTimeUpdate={handleTimeUpdate}
            onEnded={finishIntro}
            onError={finishIntro}
            className="w-full h-full object-contain"
          />

          {/* Appears under the Star logo as the star flies in */}
          <div
            className={`absolute bottom-[3.5%] inset-x-0 flex justify-center pointer-events-none transition-all duration-500 ${
              showPresents ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            <span className="font-orbitron font-bold text-sm sm:text-base md:text-lg tracking-[0.55em] text-white/95 uppercase drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)]">
              Presents
            </span>
          </div>
        </div>

        {needsManualPlay && (
          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-4 z-20">
            <button
              onClick={handleManualPlay}
              className="min-h-[44px] px-7 py-3 rounded-xl bg-white text-slate-950 font-orbitron font-bold text-xs uppercase tracking-wider hover:bg-slate-200 transition-colors"
            >
              Play Video
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default StartupIntro;
