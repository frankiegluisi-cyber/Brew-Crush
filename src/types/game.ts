export type DrinkType =
  | 'matcha'
  | 'caramel'
  | 'berry'
  | 'coldbrew'
  | 'pumpkin'
  | 'vanilla';

export type TargetKey = DrinkType | 'ice';

export type SpecialType = 'none' | 'line-h' | 'line-v' | 'bomb' | 'golden';

export type ThemeName =
  | 'lobby'
  | 'sunbeams'
  | 'rain'
  | 'petals'
  | 'leaves'
  | 'snow'
  | 'neon'
  | 'sunset';

export type BoardFSMState =
  | 'IDLE'
  | 'SWAPPING'
  | 'RESOLVING'
  | 'FALLING'
  | 'SHUFFLING'
  | 'BONUS_RUSH'
  | 'LEVEL_END';

export type AppView = 'lobby' | 'decorator' | 'playing';

export interface Tile {
  id: number;
  type: DrinkType;
  special: SpecialType;
  row: number;
  col: number;
  iced: boolean;
  /** Used for Whipped Cream Bomb second detonation after gravity */
  armedBomb?: boolean;
  /** Ensures a tile is counted only once toward drink collection objectives */
  counted?: boolean;
  /** Transient animation flags */
  popping?: boolean;
  icedShake?: boolean;
  spawnOffsetRows?: number;
}

export interface LevelConfig {
  id: number;
  tier: 1 | 2;
  name: string;
  subtitle: string;
  theme: Exclude<ThemeName, 'lobby'>;
  moves: number;
  targets: Partial<Record<TargetKey, number>>;
  iceCoords: Array<[number, number]>;
  starThresholds: [number, number, number];
  tip: string;
  accentHex: string;
  drinkSet?: string;
}

export type DecorCategory = 'flooring' | 'espressoBar' | 'seating' | 'wallDecor';

export type SeatingArrangement = 'cozy' | 'window' | 'lounge';

export interface DecorItem {
  id: string;
  category: DecorCategory;
  name: string;
  description: string;
  cost: number;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export interface CafeLayout {
  flooring: string;
  espressoBar: string;
  seating: string;
  wallDecor: string;
  seatingArrangement: SeatingArrangement;
}

export interface LevelProgress {
  bestScore: number;
  stars: number; // 0..3
  completed: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  totalScore: number;
  highestLevel: number;
  totalStars: number;
  isPlayer?: boolean;
  updatedAt: number;
}

export interface AudioSettings {
  musicMuted: boolean;
  sfxMuted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

export interface SaveData {
  version: number;
  playerName: string;
  unlockAll: boolean;
  levelProgress: Record<number, LevelProgress>;
  localRuns: LeaderboardEntry[];
  ownedDecorIds: string[];
  cafeLayout: CafeLayout;
  audio: AudioSettings;
  autoBrewLevel?: number;
  unlockedAbilityIds?: string[];
}

export interface NpcSignal {
  seq: number;
  kind: 'purchase' | 'autobrew' | 'admire';
  label?: string;
}

export interface LiveHudState {
  movesLeft: number;
  score: number;
  targetsCollected: Partial<Record<TargetKey, number>>;
  lastBumpedTarget: TargetKey | null;
  bumpSeq: number;
  fsmState: BoardFSMState;
  comboCount: number;
}

export interface LevelEndSummary {
  won: boolean;
  levelId: number;
  score: number;
  stars: number;
  previousBestStars: number;
  newlyEarnedStars: number;
  movesRemaining: number;
  bonusPoints: number;
  isNewBestScore: boolean;
}
