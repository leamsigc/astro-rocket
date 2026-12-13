import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Difficulty, RocketSkin, TourStage } from '../types';
import { RadioIcon, TrophyIcon } from './PixelArt';
import RocketShowcaseCanvas from './RocketShowcaseCanvas';

const AD_IMAGE_URL = '/assets/aistudio/WhatsApp_Image_2026-12-12_at_8.18.40_PM_1b26e491.jpeg';
const AD_TARGET_URL = 'https://happy.giessen.dev';
const TRAILER_ONE_URL = '/assets/aistudio/WhatsApp_Video_2026-12-12_at_8.24.24_PM_170b4a1e.mp4';
const TRAILER_TWO_URL = '/assets/aistudio/WhatsApp_Video_2026-12-12_at_8.40.06_PM_7efe577a.mp4';

type TourStepId =
  | 'craft'
  | 'story'
  | 'missions'
  | 'freeplay'
  | 'rankings'
  | 'shop'
  | 'multiplayer'
  | 'training';

interface TourStepConfig {
  id: TourStepId;
  label: string;
  text: string;
}

interface MainMenuProps {
  onStartScore: (d: Difficulty) => void;
  onEnterMissionMode: () => void;
  onStartStoryMode: () => void;
  onOpenStore: () => void;
  onStartTutorial: () => void;
  onOpenMultiplayer: () => void;
  onOpenLeaderboard: () => void;
  onReplayIntro: () => void;
  onBackToTitle: () => void;
  isRadioOn: boolean;
  onToggleRadio: () => void;
  onTrailerOpenChange?: (isOpen: boolean) => void;
  tourStage: TourStage;
  onTourStageChange: (stage: TourStage) => void;
  activeSkin: RocketSkin;
  activeWeaponId: string | null;
  highScore: number;
}

const MainMenu: React.FC<MainMenuProps> = ({
  onStartScore,
  onEnterMissionMode,
  onStartStoryMode,
  onOpenStore,
  onStartTutorial,
  onOpenMultiplayer,
  onOpenLeaderboard,
  onReplayIntro,
  onBackToTitle,
  isRadioOn,
  onToggleRadio,
  onTrailerOpenChange,
  tourStage,
  onTourStageChange,
  activeSkin,
  activeWeaponId,
  highScore
}) => {
  const [navIndex, setNavIndex] = useState(0);
  const [dailyLeader, setDailyLeader] = useState<{ userName: string; score: number } | null>(null);
  const [isViewingAd, setIsViewingAd] = useState(false);
  const [isAdExpanded, setIsAdExpanded] = useState(false);
  const [trailerModalOpen, setTrailerModalOpen] = useState(false);
  const [selectedTrailer, setSelectedTrailer] = useState<1 | 2 | null>(null);
  const [isGeneralInfoOpen, setIsGeneralInfoOpen] = useState(false);
  const [multiplayerNoticeOpen, setMultiplayerNoticeOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState<number>(() =>
    tourStage === 'awaiting_training_return' ? 7 : 0
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const adSectionRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledRef = useRef(false);
  const isSyncingScrollRef = useRef(false);

  const craftRef = useRef<HTMLDivElement | null>(null);
  const storyRef = useRef<HTMLButtonElement | null>(null);
  const missionsRef = useRef<HTMLButtonElement | null>(null);
  const freePlayRef = useRef<HTMLButtonElement | null>(null);
  const rankingsRef = useRef<HTMLButtonElement | null>(null);
  const shopRef = useRef<HTMLButtonElement | null>(null);
  const multiplayerRef = useRef<HTMLDivElement | null>(null);
  const trainingRef = useRef<HTMLButtonElement | null>(null);

  const tourSteps: TourStepConfig[] = [
    {
      id: 'craft',
      label: activeSkin.name,
      text: `${activeSkin.name} — your sleek active starfighter! Launch directly from here or customize your ship's hull and weapons.`,
    },
    {
      id: 'story',
      label: 'Story Mode',
      text: 'Story Mode — cruise through scrolling space sectors, shatter barrier gates, and rescue caged astronauts!',
    },
    {
      id: 'missions',
      label: 'Missions',
      text: 'Missions — take on structured sector objectives and boss fights for big bonus coin rewards.',
    },
    {
      id: 'freeplay',
      label: 'Free Play',
      text: 'Free Play — endless arcade survival! Dodge incoming asteroids and push your personal best score.',
    },
    {
      id: 'rankings',
      label: 'Daily Rankings',
      text: 'Daily Rankings — battle pilots worldwide on the daily scoreboard and claim today’s #1 podium spot!',
    },
    {
      id: 'shop',
      label: 'Shop',
      text: 'Shop — spend earned coins on new starships, Spread & Laser cannons, suit styles, and custom visors.',
    },
    {
      id: 'multiplayer',
      label: 'Multiplayer',
      text: 'Multiplayer — PvP arena duels (stays gray for now while this mode is not activated yet).',
    },
    {
      id: 'training',
      label: 'Training',
      text: 'Training — go into Training now and finish the flight drills to master turning, flying, and shooting!',
    },
  ];

  const isTourActive = tourStage === 'tour' || tourStage === 'awaiting_training_return';
  const activeTourStep = isTourActive ? tourSteps[tourStepIndex] : null;

  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    const adEl = adSectionRef.current;
    if (!container || !adEl) return;

    const syncToMenuTop = () => {
      if (!hasScrolledRef.current && scrollContainerRef.current && adSectionRef.current) {
        isSyncingScrollRef.current = true;
        scrollContainerRef.current.scrollTop = adSectionRef.current.offsetHeight;
        requestAnimationFrame(() => {
          isSyncingScrollRef.current = false;
        });
      }
    };

    syncToMenuTop();

    const observer = new ResizeObserver(() => {
      syncToMenuTop();
    });
    observer.observe(adEl);
    return () => observer.disconnect();
  }, []);

  const handleContainerScroll = () => {
    if (isSyncingScrollRef.current) return;
    const container = scrollContainerRef.current;
    const adEl = adSectionRef.current;
    if (!container || !adEl) return;
    hasScrolledRef.current = true;
    const viewing = container.scrollTop < Math.max(24, adEl.offsetHeight - 24);
    setIsViewingAd(viewing);
    if (!viewing && isAdExpanded) {
      setIsAdExpanded(false);
    }
  };

  const handleScrollToAd = () => {
    hasScrolledRef.current = true;
    setIsAdExpanded(true);
    setIsViewingAd(true);
    if (tourStage === 'post_training_ad') {
      onTourStageChange('rest_at_ad');
    }
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollToMenu = () => {
    hasScrolledRef.current = true;
    setIsAdExpanded(false);
    const target = adSectionRef.current?.offsetHeight ?? 0;
    scrollContainerRef.current?.scrollTo({ top: target, behavior: 'smooth' });
  };

  const handleEnterTrainingFromTour = () => {
    if (isTourActive) {
      onTourStageChange('awaiting_training_return');
    }
    onStartTutorial();
  };

  const handleNextTourStep = () => {
    if (tourStepIndex >= tourSteps.length - 1) {
      handleEnterTrainingFromTour();
    } else {
      setTourStepIndex(prev => prev + 1);
    }
  };

  const handlePrevTourStep = () => {
    setTourStepIndex(prev => Math.max(0, prev - 1));
  };

  const handleSkipTour = () => {
    onTourStageChange('rest_at_ad');
  };

  const handleMultiplayerClick = () => {
    setMultiplayerNoticeOpen(prev => !prev);
  };

  useEffect(() => {
    if (tourStage === 'awaiting_training_return') {
      setTourStepIndex(tourSteps.length - 1);
    }
  }, [tourStage, tourSteps.length]);

  useEffect(() => {
    if (!isTourActive) return;
    const stepId = tourSteps[tourStepIndex]?.id;
    const refMap: Record<TourStepId, React.RefObject<HTMLElement | null>> = {
      craft: craftRef,
      story: storyRef,
      missions: missionsRef,
      freeplay: freePlayRef,
      rankings: rankingsRef,
      shop: shopRef,
      multiplayer: multiplayerRef,
      training: trainingRef,
    };
    const timer = window.setTimeout(() => {
      const container = scrollContainerRef.current;
      const adEl = adSectionRef.current;
      const target = stepId ? refMap[stepId]?.current : null;
      if (!container || !target) return;
      const minTop = adEl?.offsetHeight ?? 0;
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const targetTopInContainer = targetRect.top - containerRect.top + container.scrollTop;
      const desiredTop = Math.max(minTop, targetTopInContainer - container.clientHeight * 0.32);
      container.scrollTo({ top: desiredTop, behavior: 'smooth' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isTourActive, tourStepIndex]);

  useEffect(() => {
    if (tourStage !== 'post_training_ad') return;
    const timer = window.setTimeout(() => {
      const container = scrollContainerRef.current;
      const adEl = adSectionRef.current;
      if (!container || !adEl) return;
      container.scrollTo({ top: adEl.offsetHeight, behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [tourStage]);

  const openTrailerChooser = () => {
    setSelectedTrailer(null);
    setTrailerModalOpen(true);
    onTrailerOpenChange?.(true);
  };

  const closeTrailerModal = () => {
    setTrailerModalOpen(false);
    setSelectedTrailer(null);
    onTrailerOpenChange?.(false);
  };

  useEffect(() => {
    fetch('/api/leaderboard/daily')
      .then(res => res.json())
      .then(data => {
        if (data?.entries?.length > 0) {
          setDailyLeader({
            userName: data.entries[0].userName,
            score: data.entries[0].score
          });
        }
      })
      .catch(() => {});
  }, []);
  
  // Navigation Queue logic via Space Bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (trailerModalOpen) return;
      if (e.code === 'Escape' && (isGeneralInfoOpen || multiplayerNoticeOpen)) {
        setIsGeneralInfoOpen(false);
        setMultiplayerNoticeOpen(false);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setNavIndex(prev => (prev + 1) % 8);
      }
      if (e.code === 'Enter') {
        const actions = [
          onEnterMissionMode,
          () => onStartScore(Difficulty.NORMAL),
          onOpenStore,
          onStartTutorial,
          handleMultiplayerClick,
          onOpenLeaderboard,
          onToggleRadio,
          onStartStoryMode,
        ];
        if (actions[navIndex]) {
          actions[navIndex]();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [trailerModalOpen, isGeneralInfoOpen, multiplayerNoticeOpen, navIndex, onStartScore, onEnterMissionMode, onStartStoryMode, onOpenStore, onStartTutorial, onToggleRadio, onOpenLeaderboard]);

  const renderTourArrow = (stepId: TourStepId) => {
    if (!activeTourStep || activeTourStep.id !== stepId) return null;
    const isLast = tourStepIndex === tourSteps.length - 1;

    const positionClasses =
      stepId === 'shop'
        ? 'left-0 sm:left-1/2 sm:-translate-x-1/2 w-[min(82vw,20rem)]'
        : stepId === 'training'
          ? 'right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 w-[min(82vw,20rem)]'
          : 'left-1/2 -translate-x-1/2 w-[min(88vw,23rem)]';

    const tipAlignClass =
      stepId === 'shop'
        ? 'self-start ml-14 sm:self-center sm:ml-0'
        : stepId === 'training'
          ? 'self-end mr-14 sm:self-center sm:mr-0'
          : 'self-center';

    return (
      <div
        role="dialog"
        aria-label={`Guide step ${tourStepIndex + 1} of ${tourSteps.length}: ${activeTourStep.label}`}
        className={`absolute -top-3 -translate-y-full z-40 pointer-events-auto ${positionClasses}`}
      >
        <div className="w-full flex flex-col animate-arrow-float">
          {/* Arrow Stick / Shaft carrying the guide text + step actions */}
          <div className="w-full flex items-stretch bg-amber-400 text-slate-950 rounded-md border-2 border-amber-200 shadow-[0_10px_30px_rgba(251,191,36,0.5)] overflow-hidden">
            {/* Left fletching notch accent */}
            <div className="w-2.5 shrink-0 bg-amber-600" aria-hidden="true" />
            <div className="flex-1 px-3.5 py-2.5 flex flex-col gap-2 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-orbitron font-bold uppercase tracking-[0.2em] text-amber-950">
                  {activeTourStep.label} • {tourStepIndex + 1}/{tourSteps.length}
                </span>
                <button
                  type="button"
                  onClick={handleSkipTour}
                  className="text-[10px] font-bold uppercase tracking-wider text-amber-950/75 hover:text-slate-950 underline underline-offset-2"
                >
                  Skip
                </button>
              </div>
              <p className="text-xs sm:text-sm font-bold leading-snug text-slate-950">
                {activeTourStep.text}
              </p>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                {tourStepIndex > 0 ? (
                  <button
                    type="button"
                    onClick={handlePrevTourStep}
                    className="px-2.5 py-1 rounded bg-amber-300/80 hover:bg-amber-200 text-slate-950 font-orbitron font-bold text-[10px] uppercase tracking-wider transition-colors"
                  >
                    ← Back
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={handleNextTourStep}
                  className="px-3.5 py-1 rounded bg-slate-950 hover:bg-slate-800 text-amber-300 font-orbitron font-bold text-[10px] uppercase tracking-wider shadow transition-colors"
                >
                  {isLast ? 'Go into Training →' : 'Next →'}
                </button>
              </div>
            </div>
          </div>

          {/* Downward-pointing arrowhead SVG */}
          <svg
            width="32"
            height="18"
            viewBox="0 0 32 18"
            className={`-mt-0.5 drop-shadow-[0_6px_10px_rgba(251,191,36,0.55)] ${tipAlignClass}`}
            aria-hidden="true"
          >
            <polygon
              points="0,0 32,0 16,18"
              fill="#fbbf24"
            />
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleContainerScroll}
      className="flex flex-col items-center w-full h-full overflow-y-auto bg-slate-950 scrollbar-hide"
    >
      {/* Hidden-above-fold Featured Ad Section (revealed by scrolling up or clicking the top arrow) */}
      <div
        ref={adSectionRef}
        className="w-full shrink-0 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 border-b border-slate-800/90 px-4 sm:px-8 py-5 flex flex-col items-center"
      >
        <div
          className={`w-full transition-all duration-300 ${
            isAdExpanded ? 'max-w-3xl' : 'max-w-2xl'
          }`}
        >
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-[10px] font-orbitron font-bold uppercase tracking-[0.3em] text-amber-400">
              Featured Site • happy.giessen.dev
            </span>
            <div className="flex items-center gap-2">
              <a
                href={AD_TARGET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-300 hover:bg-sky-500/30 text-[10px] font-orbitron font-bold uppercase tracking-wider transition-colors"
              >
                Visit Site ↗
              </a>
              <button
                type="button"
                onClick={handleScrollToMenu}
                className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-[10px] font-bold uppercase tracking-wider transition-colors"
              >
                ↓ Menu
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border-2 border-slate-700/80 shadow-[0_12px_40px_rgba(2,6,23,0.9)] bg-slate-950">
            {/* Cropped 992x559 aspect wrapper with object-left so the purple strip on the far right edge (x>=995) is completely cropped out */}
            <div className="relative w-full aspect-[992/559] overflow-hidden bg-black">
              <a
                href={AD_TARGET_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit happy.giessen.dev"
                className="group block relative w-full h-full cursor-pointer"
              >
                <img
                  src={AD_IMAGE_URL}
                  alt="Featured site happy.giessen.dev - click here to visit"
                  className="w-full h-full object-cover object-left select-none"
                  draggable={false}
                />
              </a>
            </div>

            {/* New section directly below "click here": Watch the Trailer */}
            <div className="w-full bg-slate-900/95 border-t border-slate-800 px-4 py-3 grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
              <div className="sm:col-span-7 text-left">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Want a preview first?
                </span>
              </div>
              <div className="sm:col-span-5 flex justify-end">
                <button
                  type="button"
                  onClick={openTrailerChooser}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-orbitron font-bold text-xs uppercase tracking-wider shadow-[0_0_18px_rgba(251,191,36,0.35)] transition-all"
                >
                  <span aria-hidden="true">▶</span>
                  <span>or watch the trailer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Header */}
      <div className="sticky top-0 w-full z-50 bg-slate-950/85 backdrop-blur-md border-b border-slate-800 p-3 sm:p-4 flex flex-wrap gap-3 justify-between items-center px-4 sm:px-10">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <button
            onClick={onBackToTitle}
            className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            ← Title
          </button>

          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em]">Personal Best</span>
            <span className="text-2xl font-orbitron font-bold text-yellow-500">{highScore} pts</span>
          </div>

          <button
            onClick={onOpenLeaderboard}
            className={`flex items-center space-x-2.5 px-4 py-2 rounded-xl border-2 font-orbitron font-bold text-xs uppercase tracking-wider transition-all ${
              navIndex === 5
                ? 'bg-yellow-500 border-yellow-400 text-slate-950 shadow-[0_0_20px_rgba(234,179,8,0.5)]'
                : 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400 hover:bg-yellow-500/20 hover:border-yellow-400'
            }`}
          >
            <TrophyIcon size={2} color={navIndex === 5 ? '#020617' : '#facc15'} />
            <span>DAILY LEADERBOARD</span>
          </button>

          {/* Small Ad Access Cue next to Daily Leaderboard + Resting Arrow Pointer with text on its stick */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={isViewingAd ? handleScrollToMenu : handleScrollToAd}
              title={isViewingAd ? 'Return to main menu' : 'Scroll up to view featured ad'}
              className={`flex flex-col items-center justify-center px-3.5 py-1.5 rounded-xl border transition-all active:scale-105 ${
                isViewingAd
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-300 hover:bg-sky-500/30'
                  : tourStage === 'post_training_ad'
                    ? 'bg-amber-500/20 border-amber-300 text-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.45)] hover:bg-amber-500/30 hover:scale-105'
                    : 'bg-slate-900/90 border-amber-500/45 text-amber-300 hover:border-amber-400 hover:bg-amber-500/15 hover:scale-105'
              }`}
            >
              <span className="text-sm font-bold leading-none">
                {isViewingAd ? '↓' : '↑'}
              </span>
              <span className="text-[9px] font-orbitron font-bold uppercase tracking-wider leading-tight mt-0.5">
                {isViewingAd ? 'hide ad' : 'scroll up'}
              </span>
            </button>

            {(tourStage === 'post_training_ad' || tourStage === 'rest_at_ad') && (
              <button
                type="button"
                onClick={isViewingAd ? handleScrollToMenu : handleScrollToAd}
                aria-label={
                  tourStage === 'post_training_ad'
                    ? 'Oh, that looks interesting!'
                    : 'Hey, that looks interesting!'
                }
                className="group flex items-center animate-arrow-nudge-left cursor-pointer focus:outline-none"
              >
                {/* Left-pointing arrowhead SVG */}
                <svg
                  width="18"
                  height="26"
                  viewBox="0 0 18 26"
                  className="-mr-1 shrink-0 drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]"
                  aria-hidden="true"
                >
                  <polygon
                    points="0,13 18,1 18,25"
                    fill="#fbbf24"
                  />
                </svg>

                {/* Arrow Stick / Shaft carrying the text */}
                <span className="relative flex items-center bg-amber-400 group-hover:bg-amber-300 text-slate-950 font-orbitron font-bold text-[10px] sm:text-xs tracking-wide px-3.5 py-1.5 rounded-r-md border-y-2 border-r-2 border-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.4)] transition-colors whitespace-nowrap">
                  {tourStage === 'post_training_ad'
                    ? 'Oh, that looks interesting!'
                    : 'Hey, that looks interesting!'}
                </span>

                {/* Arrow tail fletching notch */}
                <svg
                  width="10"
                  height="22"
                  viewBox="0 0 10 22"
                  className="-ml-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <polygon
                    points="0,0 10,0 5,11 10,22 0,22"
                    fill="#d97706"
                  />
                </svg>
              </button>
            )}

            {/* General Info button next to the "Hey, that looks interesting!" arrow, using the arrow-bubble mechanic */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsGeneralInfoOpen(prev => !prev)}
                aria-expanded={isGeneralInfoOpen}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-orbitron font-bold text-[10px] uppercase tracking-wider transition-all ${
                  isGeneralInfoOpen
                    ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.5)]'
                    : 'bg-slate-900 border-sky-500/50 text-sky-300 hover:border-amber-400 hover:text-amber-300 hover:bg-slate-800'
                }`}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black ${
                  isGeneralInfoOpen
                    ? 'bg-slate-950 text-amber-300'
                    : 'bg-sky-500/20 text-sky-300'
                }`}>
                  i
                </span>
                <span>GENERAL INFO</span>
              </button>

              {isGeneralInfoOpen && (
                <div
                  role="dialog"
                  aria-label="General Info"
                  className="fixed sm:absolute top-20 sm:top-full left-1/2 -translate-x-1/2 sm:mt-3 z-[80] w-[min(92vw,23rem)] pointer-events-auto"
                >
                  <div className="w-full flex flex-col items-center animate-arrow-float">
                    {/* Upward-pointing arrowhead SVG anchored to General Info button */}
                    <svg
                      width="32"
                      height="16"
                      viewBox="0 0 32 16"
                      className="hidden sm:block -mb-0.5 drop-shadow-[0_-4px_10px_rgba(251,191,36,0.45)]"
                      aria-hidden="true"
                    >
                      <polygon
                        points="16,0 32,16 0,16"
                        fill="#fbbf24"
                      />
                    </svg>

                    {/* Arrow Stick / Text Bubble */}
                    <div className="w-full flex items-stretch bg-amber-400 text-slate-950 rounded-md border-2 border-amber-200 shadow-[0_12px_32px_rgba(251,191,36,0.5)] overflow-hidden">
                      <div className="w-2.5 shrink-0 bg-amber-600" aria-hidden="true" />
                      <div className="flex-1 px-3.5 py-3 flex flex-col gap-2 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-orbitron font-bold uppercase tracking-[0.2em] text-amber-950">
                            Astro Rocket • General Info
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsGeneralInfoOpen(false)}
                            className="text-[10px] font-bold uppercase tracking-wider text-amber-950/75 hover:text-slate-950 underline underline-offset-2"
                          >
                            Close
                          </button>
                        </div>

                        <div className="space-y-1.5 text-xs font-bold leading-snug text-slate-950">
                          <p>
                            Controls: A / D Rotate · W Thrust · S / Space Fire · G / H / Y / J Gear (or Touch Joystick on mobile).
                          </p>
                          <p>
                            Progression: Score high and finish Missions for coins to unlock new starships, Spread &amp; Laser blasters, and Astronaut Suits in the Shop.
                          </p>
                          <p>
                            Modes: Rescue astronauts in Story Mode, duel pilots in Multiplayer, climb Daily Rankings, or toggle Space Radio above.
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsGeneralInfoOpen(false);
                              setTourStepIndex(0);
                              onTourStageChange('tour');
                            }}
                            className="px-3 py-1 rounded bg-slate-950 hover:bg-slate-800 text-amber-300 font-orbitron font-bold text-[10px] uppercase tracking-wider shadow transition-colors"
                          >
                            Tour All Buttons →
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsGeneralInfoOpen(false)}
                            className="px-2.5 py-1 rounded bg-amber-300/80 hover:bg-amber-200 text-slate-950 font-orbitron font-bold text-[10px] uppercase tracking-wider transition-colors"
                          >
                            Got It
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onToggleRadio}
            title={isRadioOn ? 'Click to mute theme song' : 'Click to play theme song'}
            className={`flex items-center space-x-2.5 px-4 py-2 rounded-xl border-2 font-orbitron font-bold tracking-widest text-xs transition-all ${
              navIndex === 6
                ? 'bg-cyan-600/20 border-cyan-400 text-cyan-300'
                : isRadioOn
                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
            }`}
          >
            <RadioIcon size={3} active={isRadioOn} />
            <span>SPACE RADIO</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${isRadioOn ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
              {isRadioOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center space-y-10 py-12 w-full max-w-5xl px-6">
        {/* Title */}
        <div className="text-center space-y-3">
          <h1 className="text-7xl sm:text-8xl font-orbitron font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-blue-400 to-indigo-500">
            ASTRO ROCKET
          </h1>
          <p className="text-lg text-slate-400 tracking-[0.6em] uppercase font-bold">Project: Star</p>
        </div>

        {/* Astro Rocket Showcase */}
        <div
          ref={craftRef}
          className={`relative w-full rounded-[2.5rem] border bg-slate-900/50 transition-all ${
            activeTourStep?.id === 'craft'
              ? 'z-30 border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_32px_rgba(251,191,36,0.35)]'
              : 'z-10 border-slate-800'
          }`}
        >
          {renderTourArrow('craft')}
          <div className="w-full rounded-[2.5rem] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 relative min-h-[220px] bg-slate-950 border-b md:border-b-0 md:border-r border-slate-800">
              <RocketShowcaseCanvas skin={activeSkin} weaponId={activeWeaponId} variant="card" />
            </div>
            <div className="md:col-span-7 p-8 flex flex-col justify-between gap-6 text-left">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-sky-400 tracking-wide">
                  Active Spacecraft
                </div>
                <h2 className="text-3xl font-orbitron font-bold text-white tracking-tight">
                  {activeSkin.name}
                </h2>
                <p className="text-sm text-slate-400">
                  Weapon: {activeWeaponId ? `${activeWeaponId.charAt(0).toUpperCase() + activeWeaponId.slice(1)}` : 'Standard Cannon'}
                  <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                  Controls: A / D Rotate · W Thrust · S / Space Fire
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onStartScore(Difficulty.NORMAL)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-orbitron font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Launch Sortie
                </button>
                <button
                  onClick={onOpenStore}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 hover:border-slate-500 text-slate-200 font-semibold text-xs uppercase tracking-wider transition-colors"
                >
                  Customize Craft
                </button>
                <button
                  onClick={onReplayIntro}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/80 hover:border-slate-600 text-slate-300 font-semibold text-xs uppercase tracking-wider transition-colors"
                >
                  Replay Intro
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live Daily Sector Leader Ticker Bar */}
        <button
          onClick={onOpenLeaderboard}
          className="w-full max-w-2xl group flex items-center justify-between px-6 py-3 bg-gradient-to-r from-yellow-950/40 via-slate-900 to-yellow-950/40 border-2 border-yellow-500/40 hover:border-yellow-400 rounded-full shadow-[0_0_20px_rgba(234,179,8,0.15)] hover:shadow-[0_0_30px_rgba(234,179,8,0.3)] transition-all cursor-pointer transform hover:scale-[1.01]"
        >
          <div className="flex items-center space-x-3">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping inline-block" />
            <span className="text-[10px] font-orbitron font-black text-yellow-400 uppercase tracking-widest">
              DAILY SECTOR APEX
            </span>
            <span className="text-xs text-slate-300 font-semibold">
              {dailyLeader
                ? `${dailyLeader.userName} holds #1 with ${dailyLeader.score.toLocaleString()} pts`
                : 'Sector cycle live • Compete to lead today!'}
            </span>
          </div>

          <div className="flex items-center space-x-1.5 text-yellow-400 text-xs font-orbitron font-bold uppercase tracking-wider group-hover:translate-x-1 transition-transform">
            <span>Standings</span>
            <span>→</span>
          </div>
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
          {/* Solo Operations */}
          <div className={`relative bg-slate-900/50 border-2 rounded-[3.5rem] p-8 flex flex-col space-y-4 transition-all ${
            activeTourStep?.id === 'story' || activeTourStep?.id === 'missions' || activeTourStep?.id === 'freeplay'
              ? 'z-30 border-slate-700'
              : `z-10 ${navIndex === 0 || navIndex === 1 || navIndex === 7 ? 'border-cyan-500/50 scale-[1.01]' : 'border-slate-800'}`
          }`}>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-[0.5em] text-center mb-1">Solo Operations</h3>
            
            <div className={`relative ${activeTourStep?.id === 'story' ? 'z-30' : 'z-10'}`}>
              {renderTourArrow('story')}
              <button
                ref={storyRef}
                onClick={onStartStoryMode}
                className={`w-full group flex items-center justify-between p-6 bg-slate-950 border-2 rounded-3xl transition-all ${
                  activeTourStep?.id === 'story'
                    ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                    : navIndex === 7
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-cyan-500/40 hover:border-cyan-400'
                }`}
              >
                <div className="text-left">
                   <h2 className="text-2xl font-orbitron font-bold text-cyan-400 uppercase tracking-tight">STORY MODE</h2>
                   <p className="text-[10px] text-slate-400 uppercase font-bold">Scroll Right • Free Caged Astronauts</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center text-cyan-400">→</div>
              </button>
            </div>

            <div className={`relative ${activeTourStep?.id === 'missions' ? 'z-30' : 'z-10'}`}>
              {renderTourArrow('missions')}
              <button
                ref={missionsRef}
                onClick={onEnterMissionMode}
                className={`w-full group flex items-center justify-between p-6 bg-slate-950 border-2 rounded-3xl transition-all ${
                  activeTourStep?.id === 'missions'
                    ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                    : navIndex === 0
                      ? 'border-green-500 bg-green-500/10'
                      : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-left">
                   <h2 className="text-2xl font-orbitron font-bold text-green-400 uppercase tracking-tight">MISSIONS</h2>
                   <p className="text-[10px] text-slate-500 uppercase font-bold">In-Depth Objectives</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-green-500/20 border border-green-500/50 flex items-center justify-center text-green-500">→</div>
              </button>
            </div>

            <div className={`relative ${activeTourStep?.id === 'freeplay' ? 'z-30' : 'z-10'}`}>
              {renderTourArrow('freeplay')}
              <button
                ref={freePlayRef}
                onClick={() => onStartScore(Difficulty.NORMAL)}
                className={`w-full group flex items-center justify-between p-6 bg-slate-950 border-2 rounded-3xl transition-all ${
                  activeTourStep?.id === 'freeplay'
                    ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                    : navIndex === 1
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-left">
                   <h2 className="text-2xl font-orbitron font-bold text-blue-400 uppercase tracking-tight">FREE PLAY</h2>
                   <p className="text-[10px] text-slate-500 uppercase font-bold">Unending Score Sortie</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-500/50 flex items-center justify-center text-blue-500">→</div>
              </button>
            </div>
          </div>

          {/* Store & Daily Leaderboard Card */}
          <div className={`relative flex flex-col space-y-5 ${
            activeTourStep?.id === 'rankings' || activeTourStep?.id === 'shop' || activeTourStep?.id === 'training'
              ? 'z-30'
              : 'z-10'
          }`}>
            <div className={`relative ${activeTourStep?.id === 'rankings' ? 'z-30' : 'z-10'}`}>
              {renderTourArrow('rankings')}
              <button
                ref={rankingsRef}
                onClick={onOpenLeaderboard}
                className={`w-full group flex items-center justify-between p-7 bg-gradient-to-r from-yellow-950/40 to-slate-900 border-2 rounded-[2.5rem] transition-all ${
                  activeTourStep?.id === 'rankings'
                    ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_30px_rgba(251,191,36,0.4)]'
                    : navIndex === 5
                      ? 'border-yellow-400 scale-[1.01] shadow-[0_0_30px_rgba(234,179,8,0.3)]'
                      : 'border-yellow-500/40 hover:border-yellow-400'
                }`}
              >
                <div className="text-left">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />
                    <span className="text-[9px] font-bold text-yellow-400 uppercase tracking-widest">Global Sector Resets Daily</span>
                  </div>
                  <h2 className="text-3xl font-orbitron font-bold text-white uppercase tracking-tight">
                    DAILY RANKINGS
                  </h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">
                    Top Scores Today • Podium Rewards
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-yellow-500/20 border border-yellow-500/60 flex items-center justify-center text-yellow-400 shadow-md">
                  <TrophyIcon size={3} color="#facc15" />
                </div>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 flex-grow">
              <div className={`relative flex ${activeTourStep?.id === 'shop' ? 'z-30' : 'z-10'}`}>
                {renderTourArrow('shop')}
                <button
                  ref={shopRef}
                  onClick={onOpenStore}
                  className={`w-full h-full group flex flex-col items-center justify-center p-6 bg-slate-900/50 border-2 rounded-[2.5rem] transition-all ${
                    activeTourStep?.id === 'shop'
                      ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                      : navIndex === 2
                        ? 'border-indigo-500 scale-[1.01]'
                        : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <h2 className="text-2xl font-orbitron font-bold text-indigo-400 uppercase tracking-tight">SHOP</h2>
                  <p className="text-[9px] text-slate-500 font-bold uppercase mt-1 tracking-widest">Gear & Skins</p>
                </button>
              </div>
              
              <div className={`relative flex ${activeTourStep?.id === 'training' ? 'z-30' : 'z-10'}`}>
                {renderTourArrow('training')}
                <button
                  ref={trainingRef}
                  onClick={handleEnterTrainingFromTour}
                  className={`w-full h-full group p-6 bg-slate-950 border-2 rounded-[2.5rem] transition-all flex flex-col items-center justify-center ${
                    activeTourStep?.id === 'training'
                      ? 'border-amber-400 ring-2 ring-amber-400/70 opacity-100 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                      : navIndex === 3
                        ? 'border-white scale-[1.01]'
                        : 'border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <span className="text-xl font-orbitron font-bold uppercase">Training</span>
                  <div className="px-3 py-0.5 bg-slate-800 rounded-lg text-[8px] font-bold mt-1 text-slate-400">FLIGHT LOGS</div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Headline: Multiplayer - Permanently Gray Symbol (Inactive) */}
        <div
          ref={multiplayerRef}
          className={`relative w-full ${activeTourStep?.id === 'multiplayer' || multiplayerNoticeOpen ? 'z-30' : 'z-10'}`}
        >
          {multiplayerNoticeOpen ? (
            <div
              role="dialog"
              aria-label="Multiplayer Mode Notice"
              className="absolute -top-3 left-1/2 -translate-x-1/2 -translate-y-full z-40 w-[min(88vw,23rem)] pointer-events-auto"
            >
              <div className="w-full flex flex-col items-center animate-arrow-float">
                <div className="w-full flex items-stretch bg-amber-400 text-slate-950 rounded-md border-2 border-amber-200 shadow-[0_10px_30px_rgba(251,191,36,0.5)] overflow-hidden">
                  <div className="w-2.5 shrink-0 bg-amber-600" aria-hidden="true" />
                  <div className="flex-1 px-3.5 py-2.5 flex flex-col gap-2 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-orbitron font-bold uppercase tracking-[0.2em] text-amber-950">
                        Multiplayer • Inactive
                      </span>
                      <button
                        type="button"
                        onClick={() => setMultiplayerNoticeOpen(false)}
                        className="text-[10px] font-bold uppercase tracking-wider text-amber-950/75 hover:text-slate-950 underline underline-offset-2"
                      >
                        Close
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm font-bold leading-snug text-slate-950">
                      I&apos;m sorry, but this mode is not activated yet.
                    </p>
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="button"
                        onClick={() => setMultiplayerNoticeOpen(false)}
                        className="px-3.5 py-1 rounded bg-slate-950 hover:bg-slate-800 text-amber-300 font-orbitron font-bold text-[10px] uppercase tracking-wider shadow transition-colors"
                      >
                        OK
                      </button>
                    </div>
                  </div>
                </div>
                <svg
                  width="32"
                  height="18"
                  viewBox="0 0 32 18"
                  className="-mt-0.5 drop-shadow-[0_6px_10px_rgba(251,191,36,0.55)]"
                  aria-hidden="true"
                >
                  <polygon
                    points="0,0 32,0 16,18"
                    fill="#fbbf24"
                  />
                </svg>
              </div>
            </div>
          ) : (
            renderTourArrow('multiplayer')
          )}
          <button 
            onClick={handleMultiplayerClick}
            aria-disabled="true"
            className={`w-full group relative overflow-hidden p-1 bg-gradient-to-r from-slate-700 to-slate-500 rounded-[3rem] transition-all transform grayscale ${
              activeTourStep?.id === 'multiplayer' || multiplayerNoticeOpen
                ? 'ring-2 ring-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.35)] opacity-90'
                : navIndex === 4
                  ? 'scale-[1.02] shadow-[0_0_40px_rgba(148,163,184,0.25)]'
                  : 'opacity-80 hover:opacity-90'
            }`}
          >
            {/* Visual background elements: Dual Rocket Base (strictly gray/slate) */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-25 group-hover:opacity-35 transition-opacity">
              <div className="absolute left-[10%] -bottom-10 w-24 h-80 bg-slate-400 rounded-t-full rotate-6 border-x-4 border-slate-500 shadow-2xl">
                <div className="absolute top-10 left-1/2 -translate-x-1/2 w-8 h-8 bg-slate-500 rounded-full blur-sm" />
                <div className="absolute bottom-0 -left-6 w-8 h-20 bg-slate-600 rounded-bl-3xl" />
              </div>
              <div className="absolute right-[10%] -bottom-10 w-24 h-80 bg-slate-300 rounded-t-full -rotate-6 border-x-4 border-slate-400 shadow-2xl">
                <div className="absolute top-10 left-1/2 -translate-x-1/2 w-8 h-8 bg-slate-500 rounded-full blur-sm" />
                <div className="absolute bottom-0 -right-6 w-8 h-20 bg-slate-600 rounded-br-3xl" />
              </div>
              <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-white/20 to-transparent blur-xl" />
            </div>

            <div className="bg-slate-950 rounded-[2.9rem] p-10 flex flex-col items-center relative z-10">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.5em] mb-3">Mode Currently Inactive</span>
               <h2 className="text-5xl font-orbitron font-bold text-slate-300 uppercase tracking-tighter">MULTIPLAYER GAME</h2>
               <p className="mt-2 text-slate-500 font-bold uppercase text-xs tracking-widest">Wager Coins • High Stakes PvP • Arena Combat</p>
               <div className={`mt-6 px-10 py-3 font-bold rounded-full text-xs uppercase tracking-widest transition-all text-slate-300 border border-slate-600 ${navIndex === 4 ? 'bg-slate-600' : 'bg-slate-700'}`}>
                 Not Activated Yet
               </div>
            </div>
          </button>
        </div>

        <div className="w-full flex flex-wrap items-center justify-center gap-4 text-[10px] text-slate-500 uppercase font-bold tracking-[0.4em]">
           <span>SPACE: CYCLE SELECTIONS</span>
           <span className="text-slate-700">•</span>
           <span>ENTER: CONFIRM</span>
           {!isTourActive && (
             <>
               <span className="text-slate-700">•</span>
               <button
                 type="button"
                 onClick={() => {
                   setTourStepIndex(0);
                   onTourStageChange('tour');
                 }}
                 className="text-amber-400/80 hover:text-amber-300 transition-colors uppercase tracking-[0.3em]"
               >
                 REPLAY GUIDE
               </button>
             </>
           )}
        </div>
      </div>

      {/* Trailer Chooser & Video Player Modal */}
      {trailerModalOpen && (
        <div
          className="fixed inset-0 z-[600] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={closeTrailerModal}
        >
          <div
            className="w-full max-w-xl bg-slate-950 border-2 border-slate-700 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400">
                  happy.giessen.dev
                </p>
                <h2 className="text-lg sm:text-xl font-orbitron font-bold text-white uppercase tracking-wide">
                  {selectedTrailer === null
                    ? 'Choose a Trailer'
                    : selectedTrailer === 1
                      ? 'Trailer 1'
                      : 'Trailer 2'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeTrailerModal}
                aria-label="Close trailer modal"
                className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 hover:border-slate-500 text-white font-bold flex items-center justify-center transition-colors"
              >
                ✕
              </button>
            </div>

            {selectedTrailer === null ? (
              <div className="p-6 sm:p-8 flex flex-col items-center gap-5 text-center">
                <p className="text-sm text-slate-300 font-semibold">
                  Which trailer would you like to watch?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                  <button
                    type="button"
                    onClick={() => setSelectedTrailer(1)}
                    className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl bg-slate-900 border-2 border-amber-400/60 hover:border-amber-300 hover:bg-amber-400/10 transition-all group"
                  >
                    <span className="w-12 h-12 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-lg font-bold group-hover:scale-110 transition-transform">
                      ▶
                    </span>
                    <span className="text-lg font-orbitron font-bold text-white uppercase">
                      Trailer 1
                    </span>
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Watch Trailer One
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTrailer(2)}
                    className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl bg-slate-900 border-2 border-sky-400/60 hover:border-sky-300 hover:bg-sky-400/10 transition-all group"
                  >
                    <span className="w-12 h-12 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center text-lg font-bold group-hover:scale-110 transition-transform">
                      ▶
                    </span>
                    <span className="text-lg font-orbitron font-bold text-white uppercase">
                      Trailer 2
                    </span>
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Watch Trailer Two
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-6 flex flex-col items-center gap-4">
                <div className="w-full flex items-center justify-center bg-black rounded-2xl overflow-hidden border border-slate-800">
                  <video
                    key={selectedTrailer}
                    src={selectedTrailer === 1 ? TRAILER_ONE_URL : TRAILER_TWO_URL}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[65vh] w-auto max-w-full"
                  />
                </div>
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTrailer(1)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold uppercase tracking-wider border transition-colors ${
                        selectedTrailer === 1
                          ? 'bg-amber-400 border-amber-300 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      Trailer 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTrailer(2)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold uppercase tracking-wider border transition-colors ${
                        selectedTrailer === 2
                          ? 'bg-sky-400 border-sky-300 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      Trailer 2
                    </button>
                  </div>

                  <a
                    href={AD_TARGET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    Visit happy.giessen.dev ↗
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MainMenu;