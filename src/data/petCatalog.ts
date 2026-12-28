import type { DecorStats } from '../game/decorStats';

export type PetId = 'cat' | 'dog' | 'monkey';
export type PetCosmeticSlot = 'outfit' | 'accessory' | 'bed';

export interface PetSpecies {
  id: PetId;
  name: string;
  title: string;
  description: string;
  perkLabel: string;
  cost: number;
  accentHex: string;
  baseStats: Partial<DecorStats>;
}

export interface PetItem {
  id: string;
  slot: PetCosmeticSlot;
  name: string;
  description: string;
  cost: number;
  stats: Partial<DecorStats>;
}

export const EXTRA_PET_STAR_COST = 3;

export const DEFAULT_PET_OUTFIT_ID = 'outfit-none';
export const DEFAULT_PET_ACCESSORY_ID = 'acc-none';
export const DEFAULT_PET_BED_ID = 'bed-basket';

export const PET_SPECIES: PetSpecies[] = [
  {
    id: 'cat',
    name: 'Mochi the Calico',
    title: 'Calm Guest Companion',
    description: 'Purrs beside the pastry case, soothing impatient morning regulars.',
    perkLabel: '+5s Guest Patience, +2% Score',
    cost: EXTRA_PET_STAR_COST,
    accentHex: '#F4A261',
    baseStats: {
      patienceBonusSec: 5,
      scoreBonusPct: 2,
    },
  },
  {
    id: 'dog',
    name: 'Biscuit the Corgi',
    title: 'Tip-Jar Greeter',
    description: 'Greets every regular with a wagging tail and charms extra café tips.',
    perkLabel: '+15% Tips, +2% Score',
    cost: EXTRA_PET_STAR_COST,
    accentHex: '#E9C46A',
    baseStats: {
      tipBonusPct: 15,
      scoreBonusPct: 2,
    },
  },
  {
    id: 'monkey',
    name: 'Bongo the Barista Monkey',
    title: 'Espresso Charge Helper',
    description: 'Claps along to cascades and helps charge barista abilities faster.',
    perkLabel: '+18% Brew Charge, +2% Score',
    cost: EXTRA_PET_STAR_COST,
    accentHex: '#9E6240',
    baseStats: {
      brewChargePct: 18,
      scoreBonusPct: 2,
    },
  },
];

export const PET_OUTFITS: PetItem[] = [
  {
    id: 'outfit-none',
    slot: 'outfit',
    name: 'Natural Coat',
    description: 'Comfy everyday fur with no extra outfit.',
    cost: 0,
    stats: {},
  },
  {
    id: 'outfit-apron',
    slot: 'outfit',
    name: 'Barista Apron',
    description: 'Mini canvas apron with brass espresso pin.',
    cost: 2,
    stats: { scoreBonusPct: 2 },
  },
  {
    id: 'outfit-sweater',
    slot: 'outfit',
    name: 'Cozy Sweater',
    description: 'Hand-knit oatmeal cable sweater for chilly shifts.',
    cost: 3,
    stats: { patienceBonusSec: 2 },
  },
  {
    id: 'outfit-bandana',
    slot: 'outfit',
    name: 'Roastery Bandana',
    description: 'Crimson patterned kerchief worn by café mascots.',
    cost: 2,
    stats: { tipBonusPct: 5 },
  },
];

export const PET_ACCESSORIES: PetItem[] = [
  {
    id: 'acc-none',
    slot: 'accessory',
    name: 'No Accessory',
    description: 'Clean and simple companion look.',
    cost: 0,
    stats: {},
  },
  {
    id: 'acc-glasses',
    slot: 'accessory',
    name: 'Round Glasses',
    description: 'Tortoiseshell café specs for sharp pour-over focus.',
    cost: 2,
    stats: { brewChargePct: 5 },
  },
  {
    id: 'acc-bowtie',
    slot: 'accessory',
    name: 'Velvet Bow Tie',
    description: 'Dapper emerald bow tie that delights VIP regulars.',
    cost: 2,
    stats: { tipBonusPct: 5 },
  },
  {
    id: 'acc-chefhat',
    slot: 'accessory',
    name: 'Mini Chef Hat',
    description: 'Crisp pleated toque for official pastry supervision.',
    cost: 3,
    stats: { scoreBonusPct: 3 },
  },
  {
    id: 'acc-sprout',
    slot: 'accessory',
    name: 'Sprout Clip',
    description: 'Playful matcha leaf hair clip that calms the queue.',
    cost: 2,
    stats: { patienceBonusSec: 2 },
  },
];

export const PET_BEDS: PetItem[] = [
  {
    id: 'bed-basket',
    slot: 'bed',
    name: 'Woven Basket',
    description: 'Classic rattan pet basket tucked beside the espresso bar.',
    cost: 0,
    stats: {},
  },
  {
    id: 'bed-latte',
    slot: 'bed',
    name: 'Latte-Cup Plush Bed',
    description: 'Oversized ceramic-print plush cup with foam-soft cushion.',
    cost: 2,
    stats: { patienceBonusSec: 3, scoreBonusPct: 3 },
  },
  {
    id: 'bed-box',
    slot: 'bed',
    name: 'Cardboard Espresso Box',
    description: 'Cozy roastery shipping crate lined with burlap.',
    cost: 3,
    stats: { brewChargePct: 10, tipBonusPct: 8 },
  },
  {
    id: 'bed-throne',
    slot: 'bed',
    name: 'Velvet Pillow Throne',
    description: 'Royal tufted cushion fit for the café’s top mascot.',
    cost: 5,
    stats: {
      scoreBonusPct: 6,
      tipBonusPct: 12,
      patienceBonusSec: 4,
      bonusMoves: 1,
    },
  },
];

export const ALL_PET_ITEMS: PetItem[] = [
  ...PET_OUTFITS,
  ...PET_ACCESSORIES,
  ...PET_BEDS,
];

const PET_SPECIES_MAP = new Map<string, PetSpecies>(PET_SPECIES.map((p) => [p.id, p]));
const PET_OUTFIT_MAP = new Map<string, PetItem>(PET_OUTFITS.map((i) => [i.id, i]));
const PET_ACCESSORY_MAP = new Map<string, PetItem>(PET_ACCESSORIES.map((i) => [i.id, i]));
const PET_BED_MAP = new Map<string, PetItem>(PET_BEDS.map((i) => [i.id, i]));
const ALL_PET_ITEMS_MAP = new Map<string, PetItem>(ALL_PET_ITEMS.map((i) => [i.id, i]));

export function isValidPetSpeciesId(id?: string | null): id is PetId {
  return typeof id === 'string' && PET_SPECIES_MAP.has(id);
}

export function getPetSpeciesById(id?: string | null): PetSpecies | undefined {
  return typeof id === 'string' ? PET_SPECIES_MAP.get(id) : undefined;
}

export function getPetOutfitById(id?: string | null): PetItem | undefined {
  return typeof id === 'string' ? PET_OUTFIT_MAP.get(id) : undefined;
}

export function getPetAccessoryById(id?: string | null): PetItem | undefined {
  return typeof id === 'string' ? PET_ACCESSORY_MAP.get(id) : undefined;
}

export function getPetBedById(id?: string | null): PetItem | undefined {
  return typeof id === 'string' ? PET_BED_MAP.get(id) : undefined;
}

export function getPetItemById(id?: string | null): PetItem | undefined {
  return typeof id === 'string' ? ALL_PET_ITEMS_MAP.get(id) : undefined;
}

export function isValidPetCatalogId(id?: string | null): boolean {
  return isValidPetSpeciesId(id) || Boolean(getPetItemById(id));
}
