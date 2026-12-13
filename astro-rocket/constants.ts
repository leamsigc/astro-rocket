
import { Mission, RocketSkin, Equipment, Cosmetic, AstroSuitStyle } from './types';

export const PATTERNS = {
  SHIELD: [[0,1,1,1,0],[1,0,0,0,1],[1,0,1,0,1],[1,0,0,0,1],[0,1,1,1,0]],
  BOOST: [[0,0,1,0,0],[0,1,1,1,0],[1,1,1,1,1],[0,1,1,1,0],[0,0,1,0,0]],
  DESTROYER: [[1,1,1,1,1],[1,0,0,0,1],[1,1,1,1,1],[1,0,0,0,1],[1,1,1,1,1]],
  TSHIRT: [[0,1,1,1,0],[1,1,1,1,1],[1,1,1,1,1],[1,1,1,1,1],[0,1,0,1,0]],
  KEY: [[0,1,1,0],[1,0,0,1],[1,0,0,1],[0,1,1,0],[0,1,0,0],[0,1,1,0],[0,1,0,0]],
  BUTTON: [[1,1],[1,1]],
  LASER: [[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0]],
  SPREAD: [[1,0,1],[0,1,0],[1,0,1]]
};

export const INITIAL_SKINS: RocketSkin[] = [
  { id: 'red', name: 'Crimson Fury', color: '#ef4444', frameColor: '#991b1b', price: 0, unlocked: true },
  { id: 'green', name: 'Emerald Dart', color: '#22c55e', frameColor: '#166534', price: 10, unlocked: false },
  { id: 'pink', name: 'Rosy Raptor', color: '#ec4899', frameColor: '#9d174d', price: 15, unlocked: false },
  { id: 'blue', name: 'Zoom Glide', color: '#3b82f6', frameColor: '#1e40af', price: 20, unlocked: false },
  { id: 'emerald', name: 'Emerald King', color: '#10b981', frameColor: '#064e3b', price: 25, unlocked: false },
  { id: 'purple', name: 'Void Stalker', color: '#a855f7', frameColor: '#581c87', price: 30, unlocked: false },
];

export const EQUIPMENT: Equipment[] = [
  { id: 'shield', name: 'Titan Shield', description: 'Active protection from impacts.', price: 50, type: 'shield', icon: PATTERNS.SHIELD },
  { id: 'speeder', name: 'Nova Speeder', description: 'Increases velocity by 25%.', price: 40, type: 'speeder', icon: PATTERNS.BOOST },
  { id: 'tshirt', name: 'Space T-Shirt', description: 'Adds 50 Structural Integrity (KP).', price: 30, type: 'tshirt', icon: PATTERNS.TSHIRT },
  { id: 'destroyer', name: 'Alien Destroyer', description: 'Clears aliens of one tier. (3 Uses)', price: 100, type: 'destroyer', icon: PATTERNS.DESTROYER },
  { id: 'laser', name: 'Phase Laser', description: 'Rapid fire high-speed beam.', price: 80, type: 'weapon', weaponType: 'laser', icon: PATTERNS.LASER },
  { id: 'spread', name: 'Split Shot', description: 'Fires bullets in a wide spray.', price: 75, type: 'weapon', weaponType: 'spread', icon: PATTERNS.SPREAD },
];

export const COSMETICS: Cosmetic[] = [
  { id: 'custom_window', name: 'Custom Visor', price: 20, type: 'window', icon: [[1,1],[1,1]] },
  { id: 'key_red', name: 'Red Key', type: 'key', color: '#ef4444', price: 5, icon: PATTERNS.KEY },
  { id: 'key_blue', name: 'Blue Key', type: 'key', color: '#3b82f6', price: 5, icon: PATTERNS.KEY },
  { id: 'button_yellow', name: 'Yellow Button', type: 'button', color: '#eab308', price: 5, icon: PATTERNS.BUTTON },
  { id: 'button_green', name: 'Green Button', type: 'button', color: '#22c55e', price: 5, icon: PATTERNS.BUTTON },
  { id: 'button_blue', name: 'Blue Button', type: 'button', color: '#3b82f6', price: 5, icon: PATTERNS.BUTTON },
];

export const ASTRO_COLORS = [
  { id: 'red', color: '#ef4444', price: 0, premium: false },
  { id: 'blue', color: '#2563eb', price: 0, premium: false },
  { id: 'green', color: '#22c55e', price: 5, premium: false },
  { id: 'yellow', color: '#eab308', price: 5, premium: false },
  { id: 'purple', color: '#a855f7', price: 5, premium: false },
  { id: 'pink', color: '#ec4899', price: 5, premium: false },
  { id: 'gold', color: '#fbbf24', price: 10, premium: true },
  { id: 'silver', color: '#cbd5e1', price: 10, premium: true },
];

export const ASTRO_SUIT_STYLES: { id: AstroSuitStyle; name: string; primary: string; shade: string; accent: string }[] = [
  { id: 'metal', name: 'Metal Alloy', primary: '#cbd5e1', shade: '#64748b', accent: '#38bdf8' },
  { id: 'classic', name: 'Lunar White', primary: '#f8fafc', shade: '#94a3b8', accent: '#ef4444' },
  { id: 'cobalt', name: 'Star Cobalt', primary: '#60a5fa', shade: '#1e40af', accent: '#facc15' },
  { id: 'gold', name: 'Solar Gold', primary: '#fde047', shade: '#b45309', accent: '#38bdf8' },
  { id: 'crimson', name: 'Vanguard Red', primary: '#f87171', shade: '#991b1b', accent: '#e2e8f0' },
];

export const MISSIONS: Mission[] = [
  { id: 'm1', name: 'Alien Hunt', description: 'Score 400 to summon and destroy the Pink Boss.', rewardCoins: 40, hasBoss: true },
  { id: 'm2', name: 'Scorer', description: 'Obtain 600 points.', rewardCoins: 20, targetScore: 600 },
  { id: 'm3', name: 'Micro Manager', description: 'Shatter 56 tiny asteroids.', rewardCoins: 35, targetSmall: 56 },
  { id: 'm4', name: 'Mixed Bag', description: '5 Small, 2 Big, 3 Medium asteroids.', rewardCoins: 30, targetSmall: 5, targetBig: 2, targetMedium: 3 },
  { id: 'm5', name: 'High Score Manager', description: 'Reach a staggering 1,200 points.', rewardCoins: 50, targetScore: 1200 },
  { id: 'm6', name: 'To Survive', description: 'Earn 1,200 points to outlast the storm.', rewardCoins: 50, targetScore: 1200 },
];

export const STORY_CONFIG = {
  TOTAL_CAGES: 6,
  SCROLL_SPEED: 0.72,
  SECTOR_LENGTH: 3600,
  RESCUE_SCORE: 150,
  RESCUE_COINS: 15,
  COMPLETION_BONUS_COINS: 60,
};

export const SCORE_TO_COIN_RATIO = 100;
