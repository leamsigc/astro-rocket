export enum GameMode {
  MENU = 'MENU',
  MISSION_SELECT = 'MISSION_SELECT',
  SCORE = 'SCORE',
  MISSION = 'MISSION',
  STORY = 'STORY',
  STORY_ENTRY = 'STORY_ENTRY',
  STORE = 'STORE',
  STORE_ENTRY = 'STORE_ENTRY',
  GAME_OVER = 'GAME_OVER',
  TUTORIAL = 'TUTORIAL',
  CUSTOMIZE_ASTRO = 'CUSTOMIZE_ASTRO',
  MISSION_ENTRY = 'MISSION_ENTRY',
  MULTIPLAYER_LOBBY = 'MULTIPLAYER_LOBBY',
  MULTIPLAYER_GAME = 'MULTIPLAYER_GAME',
  LEADERBOARD = 'LEADERBOARD'
}

export interface LeaderboardEntry {
  id: string;
  rank?: number;
  userName: string;
  score: number;
  difficulty: Difficulty;
  skinId: string;
  weaponId?: string | null;
  timestamp: number;
  station: string;
  isPlayer?: boolean;
}

export interface DailyLeaderboardData {
  date: string;
  resetCountdown: number;
  entries: LeaderboardEntry[];
  playerRank: number | null;
  playerBestScore: number | null;
  totalPilotsToday: number;
  yesterdayChampion?: {
    userName: string;
    score: number;
    date: string;
    skinId: string;
    station: string;
  };
}

export interface ScoreSubmissionResult {
  success: boolean;
  rank: number;
  score: number;
  isNewDailyBest: boolean;
  isTop10: boolean;
  totalPilots: number;
  leaderRecord: number;
}

export interface MultiplayerRoom {
  id: string;
  p1: { id: string, name: string, coins: number, skinId: string, weaponId: string | null, ready: boolean, bet: number };
  p2: { id: string, name: string, coins: number, skinId: string, weaponId: string | null, ready: boolean, bet: number } | null;
  gameState: 'lobby' | 'playing' | 'ended';
  maxBet: number;
}

export enum Difficulty {
  EASY = 'EASY',
  NORMAL = 'NORMAL',
  HARD = 'HARD'
}

export type AstroSuitStyle = 'metal' | 'classic' | 'cobalt' | 'gold' | 'crimson';

export type TourStage = 'tour' | 'awaiting_training_return' | 'post_training_ad' | 'rest_at_ad';

export interface Mission {
  id: string;
  name: string;
  description: string;
  targetScore?: number;
  targetSmall?: number;
  targetMedium?: number;
  targetBig?: number;
  hasBoss?: boolean;
  rewardCoins: number;
}

export interface RocketSkin {
  id: string;
  name: string;
  color: string;
  frameColor: string;
  price: number;
  unlocked: boolean;
}

export interface Equipment {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'shield' | 'speeder' | 'tshirt' | 'destroyer' | 'weapon';
  icon: number[][];
  weaponType?: 'laser' | 'spread';
}

export interface Cosmetic {
  id: string;
  name: string;
  price: number;
  type: 'window' | 'hat' | 'tank' | 'key' | 'button' | 'horn';
  color?: string;
  icon: number[][];
}

export interface GameState {
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  coins: number; 
  pendingCoins: number;
  activeMission: Mission | null;
  activeSkinId: string;
  activeWindowId: string;
  activeHatId: string;
  activeTankId: string;
  activeWeaponId: string | null;
  skins: RocketSkin[];
  ownedEquipmentIds: string[];
  equippedEquipment: {
    slot: (string | null)[];
    keybinds: string[];
  };
  ownedCosmeticIds: string[];
  highScore: number;
  userName: string;
  playerId?: string;
  lastDailyRank?: number | null;
  lastPassiveCoinTime: number;
  astronautGlassPixels: string[][]; 
  unlockedAstroColors: string[];
  customSuitUnlocked: boolean;
  astroButtons: (string | null)[];
  astroSuitStyle?: AstroSuitStyle;
  destroyerUses: number;
  keys: { red: number; blue: number; green: number };
  lastMissionSuccess: boolean;
  chestOpened: boolean;
}