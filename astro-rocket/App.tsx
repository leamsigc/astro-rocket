
import React, { useState, useEffect, useCallback } from 'react';
import { GameMode, GameState, Mission, RocketSkin, Difficulty, Equipment, Cosmetic, AstroSuitStyle, TourStage } from './types';
import { INITIAL_SKINS, MISSIONS, SCORE_TO_COIN_RATIO, EQUIPMENT, COSMETICS, ASTRO_COLORS } from './constants';
import MainMenu from './components/MainMenu';
import GameView from './components/GameView';
import StoryGameView from './components/StoryGameView';
import StoreView from './components/StoreView';
import StoreEntry from './components/StoreEntry';
import MissionLaunchView from './components/MissionLaunchView';
import GameOverView from './components/GameOverView';
import MissionSelectView from './components/MissionSelectView';
import TutorialView from './components/TutorialView';
import AstroCustomizer from './components/AstroCustomizer';
import ProfileSidebar from './components/ProfileSidebar';
import MultiplayerLobby from './components/MultiplayerLobby';
import MultiplayerGameView from './components/MultiplayerGameView';
import DailyLeaderboardView from './components/DailyLeaderboardView';
import StartupIntro from './components/StartupIntro';
import TitleScreen from './components/TitleScreen';
import { MultiplayerRoom, ScoreSubmissionResult } from './types';
import { astroThemeMusic } from './utils/themeMusic';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('astro_rocket_v4_save');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Sanitize deleted missile weapon & apply updated skin name ('Zoom Glide')
        const sanitizedSkins: RocketSkin[] = Array.isArray(parsed.skins)
          ? parsed.skins.map((s: RocketSkin) => (s.id === 'blue' ? { ...s, name: 'Zoom Glide' } : s))
          : INITIAL_SKINS;
        const sanitizedOwnedEquip = Array.isArray(parsed.ownedEquipmentIds)
          ? parsed.ownedEquipmentIds.filter((id: string) => id !== 'missile')
          : [];
        const sanitizedSlots = Array.isArray(parsed.equippedEquipment?.slot)
          ? parsed.equippedEquipment.slot.map((id: string | null) => (id === 'missile' ? null : id))
          : [null, null, null, null];
        return {
          ...parsed,
          mode: GameMode.MENU,
          skins: sanitizedSkins,
          activeWeaponId: parsed.activeWeaponId === 'missile' ? null : parsed.activeWeaponId ?? null,
          ownedEquipmentIds: sanitizedOwnedEquip,
          equippedEquipment: {
            slot: sanitizedSlots,
            keybinds: parsed.equippedEquipment?.keybinds || ['g', 'h', 'y', 'j'],
          },
          astroSuitStyle: parsed.astroSuitStyle || 'metal',
        };
      } catch {
        // Fallback to fresh defaults if corrupted
      }
    }
    return {
      mode: GameMode.MENU,
      difficulty: Difficulty.NORMAL,
      score: 0,
      coins: 100, 
      pendingCoins: 0,
      activeMission: null,
      activeSkinId: 'red',
      activeWindowId: 'none',
      activeHatId: 'none',
      activeTankId: 'none',
      activeWeaponId: null,
      skins: INITIAL_SKINS,
      ownedEquipmentIds: [],
      equippedEquipment: {
        slot: [null, null, null, null],
        keybinds: ['g', 'h', 'y', 'j']
      },
      ownedCosmeticIds: [],
      highScore: 0,
      userName: 'STAR',
      lastPassiveCoinTime: Date.now(),
      astronautGlassPixels: Array(2).fill(0).map(() => Array(5).fill('DEFAULT')),
      unlockedAstroColors: ['red', 'blue'],
      customSuitUnlocked: true,
      astroButtons: [null, null, null],
      astroSuitStyle: 'metal',
      destroyerUses: 0,
      keys: { red: 0, blue: 0, green: 0 },
      lastMissionSuccess: false,
      chestOpened: false
    };
  });

  const [quitted, setQuitted] = useState(false);
  const [lastPlayMode, setLastPlayMode] = useState<GameMode>(GameMode.SCORE);
  const [showIntro, setShowIntro] = useState(true);
  const [showTitleScreen, setShowTitleScreen] = useState(true);
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [dailySubmissionResult, setDailySubmissionResult] = useState<ScoreSubmissionResult | null>(null);

  const [multiplayerRoom, setMultiplayerRoom] = useState<MultiplayerRoom | null>(null);
  const [multiplayerPlayerId, setMultiplayerPlayerId] = useState<string | null>(null);
  const [multiplayerWS, setMultiplayerWS] = useState<WebSocket | null>(null);

  const [isRadioOn, setIsRadioOn] = useState<boolean>(() => {
    return localStorage.getItem('astro_rocket_radio_on') !== 'false';
  });
  const [isWatchingTrailer, setIsWatchingTrailer] = useState(false);
  const [radioGain, setRadioGain] = useState<number>(() => {
    const raw = localStorage.getItem('astro_rocket_radio_gain');
    if (raw === null || raw.trim() === '') return 4;
    const saved = Number(raw);
    return Number.isFinite(saved) && saved > 0 && saved <= 5 ? saved : 4;
  });
  const [tourStage, setTourStage] = useState<TourStage>(() => {
    const saved = localStorage.getItem('astro_rocket_tour_stage');
    if (
      saved === 'tour' ||
      saved === 'awaiting_training_return' ||
      saved === 'post_training_ad' ||
      saved === 'rest_at_ad'
    ) {
      return saved;
    }
    return 'tour';
  });

  useEffect(() => {
    localStorage.setItem('astro_rocket_tour_stage', tourStage);
  }, [tourStage]);

  useEffect(() => {
    localStorage.setItem('astro_rocket_v4_save', JSON.stringify(gameState));
  }, [gameState]);

  useEffect(() => {
    localStorage.setItem('astro_rocket_radio_on', String(isRadioOn));
  }, [isRadioOn]);

  useEffect(() => {
    localStorage.setItem('astro_rocket_radio_gain', String(radioGain));
    astroThemeMusic.setVolume(radioGain);
  }, [radioGain]);

  useEffect(() => {
    const active = !showIntro && isRadioOn && !isWatchingTrailer;
    astroThemeMusic.setVolume(radioGain);
    astroThemeMusic.setEnabled(active);
  }, [showIntro, isRadioOn, isWatchingTrailer, radioGain]);

  useEffect(() => {
    const handleUnlock = () => {
      if (!showIntro && isRadioOn && !isWatchingTrailer) {
        astroThemeMusic.setVolume(radioGain);
        astroThemeMusic.unlock();
      } else {
        astroThemeMusic.preUnlock();
      }
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'mousedown', 'click', 'touchstart', 'keydown'];
    events.forEach(evt => window.addEventListener(evt, handleUnlock, { capture: true, passive: true }));
    return () => {
      events.forEach(evt => window.removeEventListener(evt, handleUnlock, { capture: true }));
    };
  }, [showIntro, isRadioOn, isWatchingTrailer, radioGain]);

  const toggleRadio = useCallback(() => {
    const next = !isRadioOn;
    setIsRadioOn(next);
    if (next) {
      astroThemeMusic.setVolume(radioGain);
      astroThemeMusic.setEnabled(true);
      astroThemeMusic.unlock();
    } else {
      astroThemeMusic.setEnabled(false);
    }
  }, [isRadioOn, radioGain]);

  const startDirectMode = useCallback((targetMode: GameMode, difficulty?: Difficulty, mission?: Mission) => {
    setGameState(prev => ({
      ...prev,
      mode: targetMode,
      difficulty: difficulty || prev.difficulty,
      activeMission: mission || null,
      score: 0
    }));
  }, []);

  const handleGameOver = useCallback((score: number, kills: number, success: boolean, mode: GameMode, quittedFlag?: boolean) => {
    setQuitted(!!quittedFlag);
    setLastPlayMode(mode);
    let finalScore = score;
    if (quittedFlag) finalScore = Math.floor(score * 0.75);

    if (finalScore > 0) {
      fetch('/api/leaderboard/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: gameState.playerId || localStorage.getItem('astro_player_id') || 'pilot-1',
          userName: gameState.userName || 'STAR',
          score: finalScore,
          difficulty: gameState.difficulty,
          skinId: gameState.activeSkinId,
          weaponId: gameState.activeWeaponId,
          mode: mode
        })
      })
      .then(res => res.json())
      .then((data: ScoreSubmissionResult) => {
        if (data.success) {
          setDailySubmissionResult(data);
          setGameState(prev => ({ ...prev, lastDailyRank: data.rank }));
        }
      })
      .catch(err => console.error('Daily leaderboard submission error:', err));
    } else {
      setDailySubmissionResult(null);
    }

    setGameState(prev => {
      const coinsEarned = Math.floor(finalScore / SCORE_TO_COIN_RATIO);
      const missionBonus = (success && prev.activeMission) ? prev.activeMission.rewardCoins : 0;
      return {
        ...prev,
        mode: GameMode.GAME_OVER,
        score: finalScore,
        coins: prev.coins + coinsEarned + missionBonus,
        highScore: Math.max(prev.highScore, finalScore),
        lastMissionSuccess: success && !quittedFlag
      };
    });
  }, [gameState.playerId, gameState.userName, gameState.difficulty, gameState.activeSkinId, gameState.activeWeaponId]);

  const handleMultiplayerGameOver = (winnerId: string, prize: number) => {
    const won = winnerId === multiplayerPlayerId;
    setGameState(prev => {
      const myBet = multiplayerRoom?.p1.id === multiplayerPlayerId ? multiplayerRoom.p1.bet : multiplayerRoom?.p2?.bet || 0;
      return {
        ...prev,
        mode: GameMode.GAME_OVER,
        coins: won ? prev.coins + (prize - myBet) : prev.coins - myBet,
        score: won ? 1000 : 0,
        lastMissionSuccess: won
      };
    });
    setMultiplayerRoom(null);
    setMultiplayerPlayerId(null);
    if (multiplayerWS) multiplayerWS.close();
    setMultiplayerWS(null);
  };

  const currentSkin = gameState.skins.find(s => s.id === gameState.activeSkinId) || gameState.skins[0];

  const handleRestart = () => {
    setGameState(prev => {
      if (lastPlayMode === GameMode.STORY) {
        return { ...prev, mode: GameMode.STORY_ENTRY, activeMission: null, score: 0, lastMissionSuccess: false };
      }
      if (prev.lastMissionSuccess && prev.activeMission) {
        return { ...prev, mode: GameMode.MISSION_SELECT, activeMission: null, score: 0, lastMissionSuccess: false };
      }
      return { ...prev, mode: prev.activeMission ? GameMode.MISSION : GameMode.SCORE, score: 0, lastMissionSuccess: false };
    });
  };

  const updateCoins = useCallback((amount: number) => {
    setGameState(prev => ({ ...prev, coins: prev.coins + amount }));
  }, []);

  const handleTutorialComplete = useCallback(() => {
    setTourStage(prev => (prev === 'rest_at_ad' ? 'rest_at_ad' : 'post_training_ad'));
    setGameState(p => ({ ...p, mode: GameMode.MENU }));
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950 text-white font-rajdhani select-none">
      {showIntro && (
        <StartupIntro
          onComplete={() => {
            setShowIntro(false);
            setShowTitleScreen(true);
          }}
        />
      )}

      {!showIntro && showTitleScreen && gameState.mode === GameMode.MENU && (
        <TitleScreen
          skin={currentSkin}
          suitStyle={gameState.astroSuitStyle || 'metal'}
          visorPixels={gameState.astronautGlassPixels}
          highScore={gameState.highScore}
          isRadioOn={isRadioOn}
          onToggleRadio={toggleRadio}
          onPlay={() => {
            if (isRadioOn) astroThemeMusic.unlock();
            setShowTitleScreen(false);
          }}
          onReplayIntro={() => setShowIntro(true)}
        />
      )}

      <ProfileSidebar gameState={gameState} isOpen={isProfileOpen} onClose={() => setProfileOpen(false)} onCustomize={() => setGameState(p => ({ ...p, mode: GameMode.CUSTOMIZE_ASTRO, isProfileOpen: false }))} />
      
      {!showIntro && !showTitleScreen && gameState.mode === GameMode.MENU && (
        <MainMenu 
          onStartScore={(d) => startDirectMode(GameMode.SCORE, d)} 
          onEnterMissionMode={() => startDirectMode(GameMode.MISSION_SELECT)} 
          onStartStoryMode={() => setGameState(p => ({ ...p, mode: GameMode.STORY_ENTRY, activeMission: null, score: 0 }))}
          onOpenStore={() => setGameState(p => ({ ...p, mode: GameMode.STORE_ENTRY }))} 
          onStartTutorial={() => startDirectMode(GameMode.TUTORIAL)} 
          onOpenMultiplayer={() => setGameState(p => ({ ...p, mode: GameMode.MULTIPLAYER_LOBBY }))}
          onOpenLeaderboard={() => setGameState(p => ({ ...p, mode: GameMode.LEADERBOARD }))}
          onReplayIntro={() => setShowIntro(true)}
          onBackToTitle={() => setShowTitleScreen(true)}
          isRadioOn={isRadioOn}
          onToggleRadio={toggleRadio}
          onTrailerOpenChange={setIsWatchingTrailer}
          tourStage={tourStage}
          onTourStageChange={setTourStage}
          activeSkin={currentSkin}
          activeWeaponId={gameState.activeWeaponId}
          highScore={gameState.highScore} 
        />
      )}

      {gameState.mode === GameMode.MULTIPLAYER_LOBBY && (
        <MultiplayerLobby 
          gameState={gameState}
          userName={gameState.userName}
          onBack={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))}
          onStartGame={(room, pid, ws) => {
            setMultiplayerRoom(room);
            setMultiplayerPlayerId(pid);
            setMultiplayerWS(ws);
            setGameState(p => ({ ...p, mode: GameMode.MULTIPLAYER_GAME }));
          }}
        />
      )}

      {gameState.mode === GameMode.MULTIPLAYER_GAME && multiplayerRoom && multiplayerPlayerId && multiplayerWS && (
        <MultiplayerGameView 
          room={multiplayerRoom}
          playerId={multiplayerPlayerId}
          ws={multiplayerWS}
          skin={currentSkin}
          astronautGlassPixels={gameState.astronautGlassPixels}
          onGameOver={handleMultiplayerGameOver}
        />
      )}
      
      {gameState.mode === GameMode.STORE_ENTRY && <StoreEntry onComplete={() => setGameState(p => ({ ...p, mode: GameMode.STORE }))} />}
      
      {gameState.mode === GameMode.MISSION_ENTRY && (
        <MissionLaunchView
          skin={currentSkin}
          suitStyle={gameState.astroSuitStyle || 'metal'}
          visorPixels={gameState.astronautGlassPixels}
          weaponId={gameState.activeWeaponId}
          modeLabel="MISSION DEPLOYMENT"
          onComplete={() => setGameState(p => ({ ...p, mode: GameMode.MISSION, score: 0 }))}
        />
      )}

      {gameState.mode === GameMode.STORY_ENTRY && (
        <MissionLaunchView
          skin={currentSkin}
          suitStyle={gameState.astroSuitStyle || 'metal'}
          visorPixels={gameState.astronautGlassPixels}
          weaponId={gameState.activeWeaponId}
          modeLabel="STORY MODE DEPLOYMENT"
          onComplete={() => setGameState(p => ({ ...p, mode: GameMode.STORY, score: 0 }))}
        />
      )}
      
      {gameState.mode === GameMode.STORE && (
        <StoreView 
          {...gameState} 
          userName={gameState.userName}
          astroSuitStyle={gameState.astroSuitStyle || 'metal'}
          onUpdateName={(name) => setGameState(p => ({ ...p, userName: name }))}
          activeWeaponId={gameState.activeWeaponId}
          onBuySkin={(id) => setGameState(p => {
            const target = p.skins.find(s => s.id === id);
            const price = target?.price ?? 10;
            return {
              ...p,
              activeSkinId: id,
              coins: p.coins - price,
              skins: p.skins.map(s => s.id === id ? { ...s, unlocked: true } : s),
            };
          })} 
          onBuyEquipment={(id) => setGameState(p => {
            const equip = EQUIPMENT.find(e => e.id === id);
            return {
              ...p,
              ownedEquipmentIds: [...p.ownedEquipmentIds, id],
              coins: p.coins - (equip?.price || 0),
            };
          })} 
          onEquipEquipment={(id, s) => setGameState(p => { const slots = [...p.equippedEquipment.slot]; slots[s] = id; return { ...p, equippedEquipment: { ...p.equippedEquipment, slot: slots } } })} 
          onSelectWeapon={(id) => setGameState(p => ({ ...p, activeWeaponId: id }))}
          onBuyCosmetic={(id) => setGameState(p => {
            const cosm = COSMETICS.find(c => c.id === id);
            return { ...p, ownedCosmeticIds: [...p.ownedCosmeticIds, id], coins: p.coins - (cosm?.price || 0) };
          })} 
          onEquipButton={(id, s) => setGameState(p => { 
            const cosm = COSMETICS.find(c => c.id === id);
            const b = [...p.astroButtons]; 
            b[s] = cosm?.color || '#38bdf8'; 
            return { ...p, astroButtons: b };
          })} 
          onSelectSkin={(id) => setGameState(p => ({ ...p, activeSkinId: id }))} 
          onClose={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))} 
          onCollectCoins={() => {}} 
          onEnterAstroCustomizer={() => setGameState(p => ({ ...p, mode: GameMode.CUSTOMIZE_ASTRO }))} 
          customSuitUnlocked={true}
          isProfileOpen={isProfileOpen} 
          onToggleProfile={() => setProfileOpen(!isProfileOpen)} 
        />
      )}
      
      {gameState.mode === GameMode.CUSTOMIZE_ASTRO && (
        <AstroCustomizer
          pixels={gameState.astronautGlassPixels}
          unlockedColors={gameState.unlockedAstroColors}
          suitStyle={gameState.astroSuitStyle || 'metal'}
          coins={gameState.coins}
          onSave={(pix, suitStyle: AstroSuitStyle) => setGameState(p => ({ ...p, astronautGlassPixels: pix, astroSuitStyle: suitStyle, mode: GameMode.STORE }))}
          onCancel={() => setGameState(p => ({ ...p, mode: GameMode.STORE }))}
          onBuyColor={(id, pr) => setGameState(p => ({ ...p, coins: p.coins - pr, unlockedAstroColors: [...p.unlockedAstroColors, id] }))}
        />
      )}
      
      {(gameState.mode === GameMode.SCORE || gameState.mode === GameMode.MISSION) && (
        <GameView 
          {...gameState} 
          skin={currentSkin} 
          onGameOver={handleGameOver} 
          onQuit={(s) => handleGameOver(s, 0, false, gameState.mode, true)} 
          destroyerUses={gameState.destroyerUses}
          activeWeaponId={gameState.activeWeaponId}
          setDestroyerUses={(u) => setGameState(p => ({ ...p, destroyerUses: u }))}
          onOpenChest={() => setGameState(p => ({ ...p, chestOpened: true }))}
          onAddCoins={updateCoins}
        />
      )}

      {gameState.mode === GameMode.STORY && (
        <StoryGameView
          skin={currentSkin}
          activeWeaponId={gameState.activeWeaponId}
          equippedEquipment={gameState.equippedEquipment}
          suitStyle={gameState.astroSuitStyle || 'metal'}
          onGameOver={handleGameOver}
          onQuit={(s) => handleGameOver(s, 0, false, GameMode.STORY, true)}
          onAddCoins={updateCoins}
        />
      )}
      
      {gameState.mode === GameMode.GAME_OVER && (
        <GameOverView 
          score={gameState.score} 
          highScore={gameState.highScore} 
          coins={gameState.coins} 
          mode={lastPlayMode} 
          quitted={quitted} 
          mission={gameState.activeMission} 
          isSuccess={gameState.lastMissionSuccess} 
          onRestart={handleRestart} 
          onMenu={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))}
          dailyRank={dailySubmissionResult?.rank}
          isNewDailyBest={dailySubmissionResult?.isNewDailyBest}
          isTop10={dailySubmissionResult?.isTop10}
          onOpenLeaderboard={() => setGameState(p => ({ ...p, mode: GameMode.LEADERBOARD }))}
        />
      )}

      {gameState.mode === GameMode.LEADERBOARD && (
        <DailyLeaderboardView
          userName={gameState.userName}
          onUpdateUserName={(name) => setGameState(p => ({ ...p, userName: name }))}
          onBack={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))}
          onLaunchSortie={() => startDirectMode(GameMode.SCORE, gameState.difficulty)}
          currentSkinId={gameState.activeSkinId}
        />
      )}
      
      {gameState.mode === GameMode.TUTORIAL && <TutorialView skin={currentSkin} onComplete={handleTutorialComplete} onQuit={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))} />}
      
      {gameState.mode === GameMode.MISSION_SELECT && (
        <MissionSelectView onStartMission={(m) => setGameState(p => ({ ...p, mode: GameMode.MISSION_ENTRY, activeMission: m }))} onLeave={() => setGameState(p => ({ ...p, mode: GameMode.MENU }))} onOpenStore={() => setGameState(p => ({ ...p, mode: GameMode.STORE_ENTRY }))} />
      )}
    </div>
  );
};

export default App;
