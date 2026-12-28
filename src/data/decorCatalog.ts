import type { CafeLayout, DecorCategory, DecorItem, SeatingArrangement } from '../types/game';

export const DECOR_CATEGORIES: Array<{
  id: DecorCategory;
  label: string;
  slotHint: string;
}> = [
  { id: 'flooring', label: 'Flooring', slotHint: 'Floor & Tile' },
  { id: 'espressoBar', label: 'Espresso Bar', slotHint: 'Brewing Rig' },
  { id: 'seating', label: 'Furniture', slotHint: 'Seating & Tables' },
  { id: 'wallDecor', label: 'Wall Decor', slotHint: 'Walls & Lighting' },
];

export const SEATING_ARRANGEMENTS: Array<{
  id: SeatingArrangement;
  label: string;
}> = [
  { id: 'cozy', label: 'Center Cozy' },
  { id: 'window', label: 'Window View' },
  { id: 'lounge', label: 'Wide Lounge' },
];

export const DEFAULT_CAFE_LAYOUT: CafeLayout = {
  flooring: 'floor-oak',
  espressoBar: 'bar-pourover',
  seating: 'seat-stools',
  wallDecor: 'wall-chalkboard',
  seatingArrangement: 'cozy',
};

export const STARTER_DECOR_IDS: string[] = [
  'floor-oak',
  'bar-pourover',
  'seat-stools',
  'wall-chalkboard',
];

/**
 * 16 artisanal Café Decorator items (4 free starters + 12 Star-unlockable upgrades).
 * Priced from 1 to 5 Stars so players can unlock their first piece right after Level 1.
 */
export const DECOR_CATALOG: DecorItem[] = [
  // --- FLOORING ---
  {
    id: 'floor-oak',
    category: 'flooring',
    name: 'Warm Oak Planks',
    description: 'Hand-rubbed honey oak floorboards with classic coffeehouse grain.',
    cost: 0,
    swatchPrimary: '#8B5A34',
    swatchSecondary: '#6F4423',
    swatchAccent: '#A67346',
  },
  {
    id: 'floor-bistro',
    category: 'flooring',
    name: 'Parisian Bistro Tile',
    description: 'Crisp cream and espresso-slate diamond checkerboard ceramics.',
    cost: 1,
    swatchPrimary: '#F1E8D8',
    swatchSecondary: '#2C221D',
    swatchAccent: '#BFA78A',
  },
  {
    id: 'floor-terracotta',
    category: 'flooring',
    name: 'Terracotta Herringbone',
    description: 'Sun-baked clay bricks laid in a warm Mediterranean herringbone.',
    cost: 2,
    swatchPrimary: '#C4643E',
    swatchSecondary: '#9B4828',
    swatchAccent: '#E39A6F',
  },
  {
    id: 'floor-terrazzo',
    category: 'flooring',
    name: 'Venetian Terrazzo',
    description: 'Polished ivory marble studded with sage, amber, and espresso chips.',
    cost: 4,
    swatchPrimary: '#EFE9DE',
    swatchSecondary: '#3E8E68',
    swatchAccent: '#D9822B',
  },

  // --- ESPRESSO BAR ---
  {
    id: 'bar-pourover',
    category: 'espressoBar',
    name: 'Artisan Pour-Over Bar',
    description: 'Walnut counter with gooseneck kettle, glass carafes, and manual dripper.',
    cost: 0,
    swatchPrimary: '#6E452B',
    swatchSecondary: '#C8B8A4',
    swatchAccent: '#E09F3E',
  },
  {
    id: 'bar-brass',
    category: 'espressoBar',
    name: 'Brushed Brass Espresso',
    description: 'Single-group vintage brass machine with pressure gauge and steam wand.',
    cost: 2,
    swatchPrimary: '#C9963B',
    swatchSecondary: '#4A2C1D',
    swatchAccent: '#F8D889',
  },
  {
    id: 'bar-italian',
    category: 'espressoBar',
    name: 'Twin-Group Italian Rig',
    description: 'Emerald enamel and chrome dual-boiler espresso powerhouse with cup warmer.',
    cost: 3,
    swatchPrimary: '#1F6E4A',
    swatchSecondary: '#DCE3E6',
    swatchAccent: '#E5A946',
  },
  {
    id: 'bar-roastery',
    category: 'espressoBar',
    name: 'Copper Cold-Brew Lab',
    description: 'Slow-drip glass cold brew towers paired with a flagship copper espresso bar.',
    cost: 5,
    swatchPrimary: '#C8683A',
    swatchSecondary: '#241812',
    swatchAccent: '#FFD08A',
  },

  // --- SEATING & FURNITURE ---
  {
    id: 'seat-stools',
    category: 'seating',
    name: 'Rustic Bistro Tables',
    description: 'Turned walnut pedestal tables with warm saddle-leather bar stools.',
    cost: 0,
    swatchPrimary: '#7C4D2B',
    swatchSecondary: '#B57B4C',
    swatchAccent: '#EADBC8',
  },
  {
    id: 'seat-velvet',
    category: 'seating',
    name: 'Emerald Velvet Booths',
    description: 'Tufted sage-emerald banquettes paired with brass-rimmed marble tables.',
    cost: 2,
    swatchPrimary: '#246A4D',
    swatchSecondary: '#F4EFE6',
    swatchAccent: '#D8A24A',
  },
  {
    id: 'seat-wicker',
    category: 'seating',
    name: 'Sunlit Rattan Lounge',
    description: 'Woven café rattan armchairs with cream linen cushions and ceramic mugs.',
    cost: 3,
    swatchPrimary: '#C89B62',
    swatchSecondary: '#F8F1E3',
    swatchAccent: '#469C6F',
  },
  {
    id: 'seat-midcentury',
    category: 'seating',
    name: 'Walnut Reading Nook',
    description: 'Mid-century cognac leather club chairs, low coffee table, and art books.',
    cost: 4,
    swatchPrimary: '#9E4C24',
    swatchSecondary: '#472819',
    swatchAccent: '#E9B96E',
  },

  // --- WALL DECOR & LIGHTING ---
  {
    id: 'wall-chalkboard',
    category: 'wallDecor',
    name: 'Chalkboard & Edison Glow',
    description: 'Hand-lettered espresso menu board under warm filament pendant bulbs.',
    cost: 0,
    swatchPrimary: '#242A27',
    swatchSecondary: '#F5EFE2',
    swatchAccent: '#F5B841',
  },
  {
    id: 'wall-botanical',
    category: 'wallDecor',
    name: 'Botanical Greenhouse',
    description: 'Trailing pothos vines, terracotta planters, and framed leaf prints.',
    cost: 1,
    swatchPrimary: '#2E7D52',
    swatchSecondary: '#C86D44',
    swatchAccent: '#86D6A4',
  },
  {
    id: 'wall-vinyl',
    category: 'wallDecor',
    name: 'Lo-Fi Vinyl & Neon Sign',
    description: 'Warm rose-gold café neon script beside curated vinyl record shelves.',
    cost: 3,
    swatchPrimary: '#E85D88',
    swatchSecondary: '#2C2135',
    swatchAccent: '#F8B862',
  },
  {
    id: 'wall-roastery',
    category: 'wallDecor',
    name: 'Roastery Gallery & Copper',
    description: 'Origin bean apothecary jars, brass coffee art, and spun copper pendants.',
    cost: 5,
    swatchPrimary: '#C66B3D',
    swatchSecondary: '#3C2316',
    swatchAccent: '#FFE099',
  },
];

export function getDecorById(id: string): DecorItem | undefined {
  return DECOR_CATALOG.find((item) => item.id === id);
}

export function getDecorByCategory(category: DecorCategory): DecorItem[] {
  return DECOR_CATALOG.filter((item) => item.category === category);
}
