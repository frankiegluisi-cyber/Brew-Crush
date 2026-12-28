export interface SatisfactionItem {
  id: string;
  name: string;
  description: string;
  cost: number; // Guest Love Hearts only
  placementHint: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

/**
 * 6 exclusive cozy café accents unlocked solely with Guest Love Hearts
 * earned by fulfilling customer bonus orders (never Stars).
 */
export const SATISFACTION_CATALOG: SatisfactionItem[] = [
  {
    id: 'sat-pastry-tray',
    name: 'Cozy Pastry Tray',
    description: 'Warm croissants and iced berry danishes resting on the right counter edge.',
    cost: 2,
    placementHint: 'Counter',
    swatchPrimary: '#E9B97C',
    swatchSecondary: '#8B5A32',
    swatchAccent: '#FF8FAB',
  },
  {
    id: 'sat-flower-box',
    name: 'Window Flower Box',
    description: 'Sunny daisies and trailing ivy brightening the arched café window sill.',
    cost: 3,
    placementHint: 'Window',
    swatchPrimary: '#52A86C',
    swatchSecondary: '#B56B45',
    swatchAccent: '#FFE07D',
  },
  {
    id: 'sat-welcome-rug',
    name: 'Welcome Check Rug',
    description: 'Soft cream-and-rose checkered mat warming up the center café floor.',
    cost: 4,
    placementHint: 'Floor',
    swatchPrimary: '#F7E7D5',
    swatchSecondary: '#D97288',
    swatchAccent: '#C9986B',
  },
  {
    id: 'sat-vinyl-stack',
    name: 'Retro Vinyl Stack',
    description: 'A walnut crate of warm lo-fi sleeves tucked beside the sunlit window.',
    cost: 5,
    placementHint: 'Corner',
    swatchPrimary: '#6E452A',
    swatchSecondary: '#E07A5F',
    swatchAccent: '#F2C14E',
  },
  {
    id: 'sat-mug-sleeves',
    name: 'Cute Mug Sleeves',
    description: 'Pastel heart-stamped cup sleeves displayed on a tiny wooden peg rack.',
    cost: 6,
    placementHint: 'Wall',
    swatchPrimary: '#F8DFE6',
    swatchSecondary: '#9FD3B2',
    swatchAccent: '#FF7499',
  },
  {
    id: 'sat-toy-basket',
    name: 'Plush Pet Toy Basket',
    description: 'A mini woven basket overflowing with yarn balls and squeaky latte toys.',
    cost: 8,
    placementHint: 'Pet Corner',
    swatchPrimary: '#C68B53',
    swatchSecondary: '#FF9BB8',
    swatchAccent: '#7BD3F7',
  },
];

const SATISFACTION_ITEM_MAP = new Map<string, SatisfactionItem>(
  SATISFACTION_CATALOG.map((item) => [item.id, item])
);

export function getSatisfactionItemById(id?: string | null): SatisfactionItem | undefined {
  return typeof id === 'string' ? SATISFACTION_ITEM_MAP.get(id) : undefined;
}

export function isValidSatisfactionItemId(id?: string | null): boolean {
  return typeof id === 'string' && SATISFACTION_ITEM_MAP.has(id);
}
