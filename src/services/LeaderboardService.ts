import {
  DECOR_CATALOG,
  DEFAULT_CAFE_LAYOUT,
  getDecorById,
  STARTER_DECOR_IDS,
} from '../data/decorCatalog';
import { LEVELS } from '../data/levels';
import {
  DEFAULT_PET_ACCESSORY_ID,
  DEFAULT_PET_BED_ID,
  DEFAULT_PET_OUTFIT_ID,
  getPetAccessoryById,
  getPetBedById,
  getPetItemById,
  getPetOutfitById,
  getPetSpeciesById,
  isValidPetCatalogId,
  isValidPetSpeciesId,
  type PetId,
} from '../data/petCatalog';
import {
  getSatisfactionItemById,
  isValidSatisfactionItemId,
} from '../data/satisfactionCatalog';
import {
  getAbilityById,
  getAutoBrewTier,
  getAutoBrewTotalCost,
  isValidAbilityId,
  MAX_AUTO_BREW_LEVEL,
} from '../game/decorStats';
import { getPetSpeciesUnlockCost, getPetSpentStars } from '../game/petStats';
import type {
  AudioSettings,
  LeaderboardEntry,
  SaveData,
  SeatingArrangement,
} from '../types/game';

const STORAGE_KEY = 'brew_crush_save_v2';

const DEFAULT_AUDIO: AudioSettings = {
  musicMuted: false,
  sfxMuted: false,
  musicVolume: 0.55,
  sfxVolume: 0.78,
};

/** Seeded local coffeehouse rivals so the leaderboard feels vibrant from Level 1 */
const SEEDED_RIVALS: LeaderboardEntry[] = [
  {
    id: 'rival-midnight-sora',
    name: 'Midnight Sora',
    totalScore: 268000,
    highestLevel: 25,
    totalStars: 70,
    updatedAt: 1735689600000,
  },
  {
    id: 'rival-artisan-claire',
    name: 'Artisan Claire',
    totalScore: 112400,
    highestLevel: 15,
    totalStars: 41,
    updatedAt: 1735689600000,
  },
  {
    id: 'rival-roaster-kenji',
    name: 'Roaster Kenji',
    totalScore: 46800,
    highestLevel: 7,
    totalStars: 19,
    updatedAt: 1735689600000,
  },
  {
    id: 'rival-barista-maya',
    name: 'Barista Maya',
    totalScore: 29400,
    highestLevel: 5,
    totalStars: 14,
    updatedAt: 1735689600000,
  },
  {
    id: 'rival-espresso-elena',
    name: 'Espresso Elena',
    totalScore: 15800,
    highestLevel: 3,
    totalStars: 8,
    updatedAt: 1735689600000,
  },
  {
    id: 'rival-latte-lucas',
    name: 'Latte Lucas',
    totalScore: 6200,
    highestLevel: 2,
    totalStars: 4,
    updatedAt: 1735689600000,
  },
];

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    playerName: 'Head Barista',
    unlockAll: false,
    levelProgress: {},
    localRuns: [...SEEDED_RIVALS],
    ownedDecorIds: [...STARTER_DECOR_IDS],
    cafeLayout: { ...DEFAULT_CAFE_LAYOUT },
    audio: { ...DEFAULT_AUDIO },
    autoBrewLevel: 0,
    unlockedAbilityIds: [],
    ownedPetIds: [],
    activePetId: null,
    petOutfitId: DEFAULT_PET_OUTFIT_ID,
    petAccessoryId: DEFAULT_PET_ACCESSORY_ID,
    petBedId: DEFAULT_PET_BED_ID,
    petMoodShift: 0,
    dailyRushSeed: '',
    bestDailyScore: 0,
    satisfactionHearts: 0,
    ownedSatisfactionIds: [],
    equippedSatisfactionIds: [],
  };
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SaveData>;

  const playerName =
    typeof obj.playerName === 'string' && obj.playerName.trim().length > 0
      ? obj.playerName.trim().slice(0, 22)
      : base.playerName;

  const unlockAll = typeof obj.unlockAll === 'boolean' ? obj.unlockAll : false;

  const levelProgress: SaveData['levelProgress'] = {};
  if (obj.levelProgress && typeof obj.levelProgress === 'object') {
    for (const lvl of LEVELS) {
      const entry = obj.levelProgress[lvl.id];
      if (entry && typeof entry === 'object') {
        levelProgress[lvl.id] = {
          bestScore: Math.max(0, Math.floor(Number(entry.bestScore) || 0)),
          stars: Math.min(3, Math.max(0, Math.floor(Number(entry.stars) || 0))),
          completed: Boolean(entry.completed),
        };
      }
    }
  }

  const validDecorIds = new Set(DECOR_CATALOG.map((d) => d.id));
  const ownedSet = new Set<string>(STARTER_DECOR_IDS);
  if (Array.isArray(obj.ownedDecorIds)) {
    for (const id of obj.ownedDecorIds) {
      if (typeof id === 'string' && validDecorIds.has(id)) {
        ownedSet.add(id);
      }
    }
  }
  const ownedDecorIds = Array.from(ownedSet);

  const rawLayout = obj.cafeLayout ?? DEFAULT_CAFE_LAYOUT;
  const pickOwned = (id: unknown, fallback: string) =>
    typeof id === 'string' && ownedSet.has(id) ? id : fallback;

  const validArrangements: SeatingArrangement[] = ['cozy', 'window', 'lounge'];
  const seatingArrangement = validArrangements.includes(
    rawLayout.seatingArrangement as SeatingArrangement
  )
    ? (rawLayout.seatingArrangement as SeatingArrangement)
    : DEFAULT_CAFE_LAYOUT.seatingArrangement;

  const cafeLayout: SaveData['cafeLayout'] = {
    flooring: pickOwned(rawLayout.flooring, DEFAULT_CAFE_LAYOUT.flooring),
    espressoBar: pickOwned(rawLayout.espressoBar, DEFAULT_CAFE_LAYOUT.espressoBar),
    seating: pickOwned(rawLayout.seating, DEFAULT_CAFE_LAYOUT.seating),
    wallDecor: pickOwned(rawLayout.wallDecor, DEFAULT_CAFE_LAYOUT.wallDecor),
    seatingArrangement,
  };

  const rawAudio = obj.audio ?? DEFAULT_AUDIO;
  const audio: AudioSettings = {
    musicMuted: Boolean(rawAudio.musicMuted),
    sfxMuted: Boolean(rawAudio.sfxMuted),
    musicVolume: Math.min(1, Math.max(0, Number(rawAudio.musicVolume ?? DEFAULT_AUDIO.musicVolume))),
    sfxVolume: Math.min(1, Math.max(0, Number(rawAudio.sfxVolume ?? DEFAULT_AUDIO.sfxVolume))),
  };

  let localRuns: LeaderboardEntry[] = [...SEEDED_RIVALS];
  if (Array.isArray(obj.localRuns) && obj.localRuns.length > 0) {
    const cleaned = obj.localRuns
      .filter((r) => r && typeof r.name === 'string')
      .map((r) => ({
        id: String(r.id || `run-${Math.random()}`),
        name: r.name.slice(0, 22),
        totalScore: Math.max(0, Math.floor(Number(r.totalScore) || 0)),
        highestLevel: Math.min(LEVELS.length, Math.max(0, Math.floor(Number(r.highestLevel) || 0))),
        totalStars: Math.min(LEVELS.length * 3, Math.max(0, Math.floor(Number(r.totalStars) || 0))),
        isPlayer: Boolean(r.isPlayer),
        updatedAt: Number(r.updatedAt) || Date.now(),
      }));
    if (cleaned.length > 0) {
      localRuns = cleaned;
    }
  }

  const rawAutoBrew = Number(obj.autoBrewLevel);
  const autoBrewLevel = Number.isFinite(rawAutoBrew)
    ? Math.min(MAX_AUTO_BREW_LEVEL, Math.max(0, Math.floor(rawAutoBrew)))
    : 0;

  const unlockedSet = new Set<string>();
  if (Array.isArray(obj.unlockedAbilityIds)) {
    for (const id of obj.unlockedAbilityIds) {
      if (typeof id === 'string' && isValidAbilityId(id)) {
        unlockedSet.add(id);
      }
    }
  }
  const unlockedAbilityIds = Array.from(unlockedSet);

  const ownedPetSet = new Set<string>();
  if (Array.isArray(obj.ownedPetIds)) {
    for (const id of obj.ownedPetIds) {
      if (typeof id === 'string' && isValidPetCatalogId(id)) {
        ownedPetSet.add(id);
      }
    }
  }
  const ownedPetIds = Array.from(ownedPetSet);

  const activePetId =
    typeof obj.activePetId === 'string' &&
    isValidPetSpeciesId(obj.activePetId) &&
    ownedPetSet.has(obj.activePetId)
      ? obj.activePetId
      : null;

  const outfitItem =
    typeof obj.petOutfitId === 'string' ? getPetOutfitById(obj.petOutfitId) : undefined;
  const petOutfitId =
    outfitItem && (outfitItem.cost === 0 || ownedPetSet.has(outfitItem.id))
      ? outfitItem.id
      : DEFAULT_PET_OUTFIT_ID;

  const accessoryItem =
    typeof obj.petAccessoryId === 'string'
      ? getPetAccessoryById(obj.petAccessoryId)
      : undefined;
  const petAccessoryId =
    accessoryItem && (accessoryItem.cost === 0 || ownedPetSet.has(accessoryItem.id))
      ? accessoryItem.id
      : DEFAULT_PET_ACCESSORY_ID;

  const bedItem =
    typeof obj.petBedId === 'string' ? getPetBedById(obj.petBedId) : undefined;
  const petBedId =
    bedItem && (bedItem.cost === 0 || ownedPetSet.has(bedItem.id))
      ? bedItem.id
      : DEFAULT_PET_BED_ID;

  const rawMoodShift = Number(obj.petMoodShift);
  const petMoodShift = Number.isFinite(rawMoodShift)
    ? Math.max(0, Math.floor(rawMoodShift))
    : 0;

  const dailyRushSeed =
    typeof obj.dailyRushSeed === 'string' ? obj.dailyRushSeed.trim().slice(0, 32) : '';

  const rawBestDaily = Number(obj.bestDailyScore);
  const bestDailyScore = Number.isFinite(rawBestDaily)
    ? Math.max(0, Math.floor(rawBestDaily))
    : 0;

  const rawSatisfactionHearts = Number(obj.satisfactionHearts);
  const satisfactionHearts = Number.isFinite(rawSatisfactionHearts)
    ? Math.max(0, Math.floor(rawSatisfactionHearts))
    : 0;

  const ownedSatisfactionSet = new Set<string>();
  if (Array.isArray(obj.ownedSatisfactionIds)) {
    for (const id of obj.ownedSatisfactionIds) {
      if (typeof id === 'string' && isValidSatisfactionItemId(id)) {
        ownedSatisfactionSet.add(id);
      }
    }
  }
  const ownedSatisfactionIds = Array.from(ownedSatisfactionSet);

  const equippedSatisfactionSet = new Set<string>();
  if (Array.isArray(obj.equippedSatisfactionIds)) {
    for (const id of obj.equippedSatisfactionIds) {
      if (typeof id === 'string' && ownedSatisfactionSet.has(id)) {
        equippedSatisfactionSet.add(id);
      }
    }
  }
  const equippedSatisfactionIds = Array.from(equippedSatisfactionSet);

  return {
    version: 2,
    playerName,
    unlockAll,
    levelProgress,
    localRuns,
    ownedDecorIds,
    cafeLayout,
    audio,
    autoBrewLevel,
    unlockedAbilityIds,
    ownedPetIds,
    activePetId,
    petOutfitId,
    petAccessoryId,
    petBedId,
    petMoodShift,
    dailyRushSeed,
    bestDailyScore,
    satisfactionHearts,
    ownedSatisfactionIds,
    equippedSatisfactionIds,
  };
}

export const LeaderboardService = {
  sanitizeSave,

  load(): SaveData {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return createDefaultSave();
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  },

  save(data: SaveData): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors cleanly
    }
  },

  getTotalStarsEarned(data: SaveData): number {
    return LEVELS.reduce((sum, lvl) => sum + (data.levelProgress[lvl.id]?.stars ?? 0), 0);
  },

  getMaxPossibleStars(): number {
    return LEVELS.length * 3;
  },

  getSpentStars(data: SaveData): number {
    const decorSpent = data.ownedDecorIds.reduce((sum, id) => {
      const item = getDecorById(id);
      return sum + (item ? item.cost : 0);
    }, 0);
    const autoBrewSpent = getAutoBrewTotalCost(data.autoBrewLevel ?? 0);
    const abilitySpent = Array.from(new Set(data.unlockedAbilityIds ?? [])).reduce(
      (sum, id) => {
        const ability = getAbilityById(id);
        return sum + (ability ? ability.starCost : 0);
      },
      0
    );
    const petSpent = getPetSpentStars(data);
    return decorSpent + autoBrewSpent + abilitySpent + petSpent;
  },

  getAvailableStars(data: SaveData): number {
    return Math.max(0, this.getTotalStarsEarned(data) - this.getSpentStars(data));
  },

  getTotalScore(data: SaveData): number {
    return LEVELS.reduce((sum, lvl) => sum + (data.levelProgress[lvl.id]?.bestScore ?? 0), 0);
  },

  getHighestCompletedLevel(data: SaveData): number {
    let highest = 0;
    for (const lvl of LEVELS) {
      if (data.levelProgress[lvl.id]?.completed) {
        highest = Math.max(highest, lvl.id);
      }
    }
    return highest;
  },

  isLevelUnlocked(data: SaveData, levelId: number): boolean {
    if (data.unlockAll || levelId <= 1) return true;
    return Boolean(data.levelProgress[levelId - 1]?.completed);
  },

  getSortedLeaderboard(data: SaveData): LeaderboardEntry[] {
    const playerTotalScore = this.getTotalScore(data);
    const playerStars = this.getTotalStarsEarned(data);
    const playerHighest = this.getHighestCompletedLevel(data);

    const others = data.localRuns.filter((r) => !r.isPlayer);
    const playerEntry: LeaderboardEntry = {
      id: 'local-player',
      name: data.playerName,
      totalScore: playerTotalScore,
      highestLevel: playerHighest,
      totalStars: playerStars,
      isPlayer: true,
      updatedAt: Date.now(),
    };

    const all = [...others, playerEntry];
    all.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
      return b.highestLevel - a.highestLevel;
    });
    return all;
  },

  recordLevelCompletion(
    data: SaveData,
    levelId: number,
    score: number,
    stars: number
  ): {
    nextSave: SaveData;
    previousBestStars: number;
    newlyEarnedStars: number;
    isNewBestScore: boolean;
  } {
    const prev = data.levelProgress[levelId];
    const previousBestStars = prev?.stars ?? 0;
    const previousBestScore = prev?.bestScore ?? 0;
    const clampedStars = Math.min(3, Math.max(1, stars));

    const bestStars = Math.max(previousBestStars, clampedStars);
    const bestScore = Math.max(previousBestScore, score);
    const newlyEarnedStars = Math.max(0, bestStars - previousBestStars);
    const isNewBestScore = score > previousBestScore;

    const nextProgress = {
      ...data.levelProgress,
      [levelId]: {
        bestScore,
        stars: bestStars,
        completed: true,
      },
    };

    const draft: SaveData = {
      ...data,
      levelProgress: nextProgress,
    };

    const updatedLeaderboard = this.getSortedLeaderboard(draft);
    const nextSave: SaveData = {
      ...draft,
      localRuns: updatedLeaderboard,
    };

    this.save(nextSave);
    void this.syncToCloudLeaderboard(nextSave);

    return {
      nextSave,
      previousBestStars,
      newlyEarnedStars,
      isNewBestScore,
    };
  },

  updatePlayerName(data: SaveData, name: string): SaveData {
    const cleaned = name.trim().slice(0, 22) || 'Head Barista';
    const next: SaveData = {
      ...data,
      playerName: cleaned,
      localRuns: data.localRuns.map((entry) =>
        entry.isPlayer ? { ...entry, name: cleaned, updatedAt: Date.now() } : entry
      ),
    };
    this.save(next);
    return next;
  },

  setUnlockAll(data: SaveData, unlockAll: boolean): SaveData {
    const next: SaveData = { ...data, unlockAll };
    this.save(next);
    return next;
  },

  updateAudio(data: SaveData, audio: AudioSettings): SaveData {
    const next: SaveData = { ...data, audio };
    this.save(next);
    return next;
  },

  purchaseDecor(
    data: SaveData,
    decorId: string
  ): { ok: boolean; reason?: string; nextSave: SaveData } {
    const item = getDecorById(decorId);
    if (!item) return { ok: false, reason: 'Item not found.', nextSave: data };
    if (data.ownedDecorIds.includes(decorId)) {
      return { ok: true, nextSave: this.equipDecor(data, decorId) };
    }
    const available = this.getAvailableStars(data);
    if (available < item.cost) {
      return {
        ok: false,
        reason: `Need ${item.cost - available} more Star${item.cost - available === 1 ? '' : 's'} to unlock.`,
        nextSave: data,
      };
    }

    const nextSave: SaveData = {
      ...data,
      ownedDecorIds: [...data.ownedDecorIds, decorId],
      cafeLayout: {
        ...data.cafeLayout,
        [item.category]: decorId,
      },
    };
    this.save(nextSave);
    return { ok: true, nextSave };
  },

  equipDecor(data: SaveData, decorId: string): SaveData {
    const item = getDecorById(decorId);
    if (!item || !data.ownedDecorIds.includes(decorId)) return data;
    const nextSave: SaveData = {
      ...data,
      cafeLayout: {
        ...data.cafeLayout,
        [item.category]: decorId,
      },
    };
    this.save(nextSave);
    return nextSave;
  },

  setSeatingArrangement(data: SaveData, arrangement: SeatingArrangement): SaveData {
    const nextSave: SaveData = {
      ...data,
      cafeLayout: {
        ...data.cafeLayout,
        seatingArrangement: arrangement,
      },
    };
    this.save(nextSave);
    return nextSave;
  },

  purchaseAutoBrewUpgrade(
    data: SaveData
  ): { ok: boolean; reason?: string; nextSave: SaveData } {
    const currentLevel = Math.max(0, Math.floor(data.autoBrewLevel ?? 0));
    if (currentLevel >= MAX_AUTO_BREW_LEVEL) {
      return { ok: false, reason: 'Auto-Brew Station is already at Max Level!', nextSave: data };
    }
    const nextTier = getAutoBrewTier(currentLevel + 1);
    const available = this.getAvailableStars(data);
    if (available < nextTier.starCost) {
      const needed = nextTier.starCost - available;
      return {
        ok: false,
        reason: `Need ${needed} more Star${needed === 1 ? '' : 's'} for Lv ${nextTier.level}.`,
        nextSave: data,
      };
    }
    const nextSave: SaveData = {
      ...data,
      autoBrewLevel: nextTier.level,
    };
    this.save(nextSave);
    return { ok: true, nextSave };
  },

  purchaseAbility(
    data: SaveData,
    abilityId: string
  ): { ok: boolean; reason?: string; nextSave: SaveData } {
    const ability = getAbilityById(abilityId);
    if (!ability) return { ok: false, reason: 'Ability not found.', nextSave: data };
    const existing = data.unlockedAbilityIds ?? [];
    if (existing.includes(ability.id)) {
      return { ok: true, nextSave: data };
    }
    const available = this.getAvailableStars(data);
    if (available < ability.starCost) {
      const needed = ability.starCost - available;
      return {
        ok: false,
        reason: `Need ${needed} more Star${needed === 1 ? '' : 's'} to unlock ${ability.name}.`,
        nextSave: data,
      };
    }
    const nextSave: SaveData = {
      ...data,
      unlockedAbilityIds: [...existing, ability.id],
    };
    this.save(nextSave);
    return { ok: true, nextSave };
  },

  purchaseOrEquipPetSpecies(
    data: SaveData,
    petId: PetId
  ): { ok: boolean; reason?: string; nextSave: SaveData } {
    const species = getPetSpeciesById(petId);
    if (!species) {
      return { ok: false, reason: 'Pet species not found.', nextSave: data };
    }
    const owned = data.ownedPetIds ?? [];
    if (owned.includes(petId)) {
      const nextSave: SaveData = { ...data, activePetId: petId };
      this.save(nextSave);
      return { ok: true, nextSave };
    }

    const cost = getPetSpeciesUnlockCost(owned, petId);
    const available = this.getAvailableStars(data);
    if (cost > 0 && available < cost) {
      const needed = cost - available;
      return {
        ok: false,
        reason: `Need ${needed} more Star${needed === 1 ? '' : 's'} to adopt ${species.name}.`,
        nextSave: data,
      };
    }

    const nextSave: SaveData = {
      ...data,
      ownedPetIds: [...owned, petId],
      activePetId: petId,
    };
    this.save(nextSave);
    return { ok: true, nextSave };
  },

  purchaseOrEquipPetItem(
    data: SaveData,
    itemId: string
  ): { ok: boolean; reason?: string; nextSave: SaveData } {
    const item = getPetItemById(itemId);
    if (!item) {
      return { ok: false, reason: 'Pet item not found.', nextSave: data };
    }

    const slotUpdate: Partial<SaveData> =
      item.slot === 'outfit'
        ? { petOutfitId: item.id }
        : item.slot === 'accessory'
          ? { petAccessoryId: item.id }
          : { petBedId: item.id };

    const owned = data.ownedPetIds ?? [];
    if (item.cost === 0 || owned.includes(item.id)) {
      const nextSave: SaveData = { ...data, ...slotUpdate };
      this.save(nextSave);
      return { ok: true, nextSave };
    }

    const available = this.getAvailableStars(data);
    if (available < item.cost) {
      const needed = item.cost - available;
      return {
        ok: false,
        reason: `Need ${needed} more Star${needed === 1 ? '' : 's'} to unlock ${item.name}.`,
        nextSave: data,
      };
    }

    const nextSave: SaveData = {
      ...data,
      ownedPetIds: [...owned, item.id],
      ...slotUpdate,
    };
    this.save(nextSave);
    return { ok: true, nextSave };
  },

  triggerPetCheer(data: SaveData): SaveData {
    if (!data.activePetId || !isValidPetSpeciesId(data.activePetId)) {
      return data;
    }
    const nextSave: SaveData = {
      ...data,
      petMoodShift: Math.max(1, data.petMoodShift ?? 0),
    };
    this.save(nextSave);
    return nextSave;
  },

  consumePetMoodShift(data: SaveData): SaveData {
    const cur = Math.max(0, Math.floor(data.petMoodShift ?? 0));
    if (cur <= 0) return data;
    const nextSave: SaveData = {
      ...data,
      petMoodShift: Math.max(0, cur - 1),
    };
    this.save(nextSave);
    return nextSave;
  },

  recordDailyRushScore(
    data: SaveData,
    dateKey: string,
    score: number
  ): { nextSave: SaveData; isNewBestDaily: boolean } {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const prevBest = Math.max(0, Math.floor(data.bestDailyScore ?? 0));
    const isNewBestDaily = cleanScore > prevBest;
    const nextSave: SaveData = {
      ...data,
      dailyRushSeed: dateKey.trim().slice(0, 32),
      bestDailyScore: isNewBestDaily ? cleanScore : prevBest,
    };
    this.save(nextSave);
    return { nextSave, isNewBestDaily };
  },

  awardSatisfactionHearts(data: SaveData, amount: number): SaveData {
    const num = Number(amount);
    const delta = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;
    if (delta <= 0) return data;
    const current = Math.max(0, Math.floor(Number(data.satisfactionHearts) || 0));
    const nextSave: SaveData = {
      ...data,
      satisfactionHearts: current + delta,
    };
    this.save(nextSave);
    return nextSave;
  },

  purchaseOrToggleSatisfactionItem(
    data: SaveData,
    itemId: string
  ): {
    ok: boolean;
    action?: 'unlocked' | 'placed' | 'removed';
    reason?: string;
    nextSave: SaveData;
  } {
    const item = getSatisfactionItemById(itemId);
    if (!item) {
      return { ok: false, reason: 'Guest Love item not found.', nextSave: data };
    }

    const owned = Array.from(new Set(data.ownedSatisfactionIds ?? []));
    const equipped = Array.from(new Set(data.equippedSatisfactionIds ?? []));

    if (owned.includes(item.id)) {
      const isEquipped = equipped.includes(item.id);
      const nextEquipped = isEquipped
        ? equipped.filter((id) => id !== item.id)
        : [...equipped, item.id];
      const nextSave: SaveData = {
        ...data,
        ownedSatisfactionIds: owned,
        equippedSatisfactionIds: nextEquipped,
      };
      this.save(nextSave);
      return {
        ok: true,
        action: isEquipped ? 'removed' : 'placed',
        nextSave,
      };
    }

    const currentHearts = Math.max(0, Math.floor(Number(data.satisfactionHearts) || 0));
    if (currentHearts < item.cost) {
      const needed = item.cost - currentHearts;
      return {
        ok: false,
        reason: `Need ${needed} more Guest Love Heart${needed === 1 ? '' : 's'} to unlock ${item.name}.`,
        nextSave: data,
      };
    }

    const nextSave: SaveData = {
      ...data,
      satisfactionHearts: currentHearts - item.cost,
      ownedSatisfactionIds: [...owned, item.id],
      equippedSatisfactionIds: equipped.includes(item.id)
        ? equipped
        : [...equipped, item.id],
    };
    this.save(nextSave);
    return {
      ok: true,
      action: 'unlocked',
      nextSave,
    };
  },

  resetDecor(data: SaveData): SaveData {
    const nextSave: SaveData = {
      ...data,
      ownedDecorIds: [...STARTER_DECOR_IDS],
      cafeLayout: { ...DEFAULT_CAFE_LAYOUT },
      autoBrewLevel: 0,
      unlockedAbilityIds: [],
      ownedPetIds: [],
      activePetId: null,
      petOutfitId: DEFAULT_PET_OUTFIT_ID,
      petAccessoryId: DEFAULT_PET_ACCESSORY_ID,
      petBedId: DEFAULT_PET_BED_ID,
      petMoodShift: 0,
    };
    this.save(nextSave);
    return nextSave;
  },

  exportJSON(data: SaveData): string {
    return JSON.stringify(data, null, 2);
  },

  importJSON(rawText: string): { ok: boolean; error?: string; save?: SaveData } {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Save file must be a valid JSON object.' };
      }
      const sanitized = sanitizeSave(parsed);
      this.save(sanitized);
      return { ok: true, save: sanitized };
    } catch {
      return { ok: false, error: 'Invalid JSON format. Please check your save export.' };
    }
  },

  resetAll(): SaveData {
    const fresh = createDefaultSave();
    this.save(fresh);
    return fresh;
  },

  /**
   * =========================================================================
   * CLOUD SYNC INTEGRATION HOOKS (Google Play Games Services / Firebase)
   * =========================================================================
   * Ready-to-wire extension points for adding cross-device cloud leaderboards:
   *  - Firebase Firestore: Write `players/{uid}` with totalScore, totalStars,
   *    highestLevel, and cafeLayout, then query top 50 ordered by totalScore.
   *  - Google Play Games Services: Call `Games.getLeaderboardsClient().submitScore`
   *    with `this.getTotalScore(data)` after each completed shift.
   */
  async syncToCloudLeaderboard(_data: SaveData): Promise<void> {
    // Future hook: submit local progress to Google Play Games or Firebase Firestore.
    return Promise.resolve();
  },

  async fetchCloudLeaderboard(): Promise<LeaderboardEntry[]> {
    // Future hook: fetch global top baristas from cloud backend.
    return Promise.resolve([]);
  },
};
