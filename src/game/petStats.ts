import {
  EXTRA_PET_STAR_COST,
  getPetAccessoryById,
  getPetBedById,
  getPetItemById,
  getPetOutfitById,
  getPetSpeciesById,
  isValidPetSpeciesId,
  type PetId,
} from '../data/petCatalog';
import type { SaveData } from '../types/game';
import { EMPTY_DECOR_STATS, type DecorStats } from './decorStats';

export type PetStateInput = Pick<
  SaveData,
  'activePetId' | 'petOutfitId' | 'petAccessoryId' | 'petBedId' | 'petMoodShift'
>;

export interface PetBonusStats extends DecorStats {
  petMoodActive: boolean;
}

export const PET_MOOD_BONUS: Partial<DecorStats> = {
  scoreBonusPct: 5,
  tipBonusPct: 5,
  brewChargePct: 5,
  patienceBonusSec: 2,
};

function addPartialStats(target: DecorStats, partial?: Partial<DecorStats>): void {
  if (!partial) return;
  target.scoreBonusPct += Math.max(0, partial.scoreBonusPct ?? 0);
  target.tipBonusPct += Math.max(0, partial.tipBonusPct ?? 0);
  target.brewChargePct += Math.max(0, partial.brewChargePct ?? 0);
  target.patienceBonusSec += Math.max(0, partial.patienceBonusSec ?? 0);
  target.bonusMoves += Math.max(0, partial.bonusMoves ?? 0);
}

export function computePetBonusStats(input: PetStateInput): PetBonusStats {
  const species = getPetSpeciesById(input.activePetId);
  if (!species) {
    return {
      ...EMPTY_DECOR_STATS,
      petMoodActive: false,
    };
  }

  const total: DecorStats = { ...EMPTY_DECOR_STATS };
  addPartialStats(total, species.baseStats);
  addPartialStats(total, getPetBedById(input.petBedId)?.stats);
  addPartialStats(total, getPetOutfitById(input.petOutfitId)?.stats);
  addPartialStats(total, getPetAccessoryById(input.petAccessoryId)?.stats);

  const petMoodActive = (input.petMoodShift ?? 0) > 0;
  if (petMoodActive) {
    addPartialStats(total, PET_MOOD_BONUS);
  }

  return {
    ...total,
    petMoodActive,
  };
}

export function getPetSpeciesUnlockCost(
  ownedPetIds: string[] | undefined,
  petId: PetId
): number {
  const species = getPetSpeciesById(petId);
  if (!species) return 0;

  const ownedSpecies = new Set(
    (ownedPetIds ?? []).filter((id): id is PetId => isValidPetSpeciesId(id))
  );
  if (ownedSpecies.has(petId) || ownedSpecies.size === 0) {
    return 0;
  }
  return species.cost;
}

export function getPetSpentStars(
  data: Pick<
    SaveData,
    'ownedPetIds' | 'activePetId' | 'petOutfitId' | 'petAccessoryId' | 'petBedId'
  >
): number {
  const ownedSpecies = new Set<PetId>();
  const ownedItems = new Set<string>();

  for (const id of data.ownedPetIds ?? []) {
    if (isValidPetSpeciesId(id)) {
      ownedSpecies.add(id);
    } else if (getPetItemById(id)) {
      ownedItems.add(id);
    }
  }

  if (isValidPetSpeciesId(data.activePetId)) {
    ownedSpecies.add(data.activePetId);
  }

  for (const equippedId of [data.petOutfitId, data.petAccessoryId, data.petBedId]) {
    if (equippedId && getPetItemById(equippedId)) {
      ownedItems.add(equippedId);
    }
  }

  const speciesSpent = Math.max(0, ownedSpecies.size - 1) * EXTRA_PET_STAR_COST;
  let itemsSpent = 0;
  for (const itemId of ownedItems) {
    itemsSpent += getPetItemById(itemId)?.cost ?? 0;
  }

  return speciesSpent + itemsSpent;
}
