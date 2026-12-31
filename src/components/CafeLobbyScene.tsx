import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { PetId } from '../data/petCatalog';
import type { DecorStats } from '../game/decorStats';
import type { CafeLayout, DecorCategory, NpcSignal, ThemeName } from '../types/game';
import {
  CafeCustomers,
  type CafeCustomersHandle,
  type CustomerOrderFulfilledEvent,
  type CustomerStageLayout,
  type MatchedDrinkBatchEvent,
} from './CafeCustomers';
import { CafePet, PET_STAGE_COORDS } from './CafePet';

export interface CafeLobbySceneProps {
  layout: CafeLayout;
  playerName: string;
  activeCategory?: DecorCategory | null;
  interactive?: boolean;
  onSelectSlot?: (category: DecorCategory) => void;
  previewBadge?: string | null;
  /** Full-bleed studio backdrop mode used behind active gameplay */
  compactMode?: boolean;
  /** Stage layout for customer walk paths: 'lobby' | 'strip' (above board) | 'backdrop' (desktop flanks) */
  stageLayout?: CustomerStageLayout;
  /** Optional level theme tint for window sky and ambient lighting */
  theme?: ThemeName;
  /** Incremented on matches/combos to trigger live café & customer celebrations */
  reactionSeq?: number;
  reactionIntensity?: number;
  reactionColor?: string;
  showCustomers?: boolean;
  /** Live optional customer bonus drink order system (active during gameplay) */
  enableOrders?: boolean;
  orderResetKey?: number;
  matchedDrinkEvent?: MatchedDrinkBatchEvent | null;
  onOrderFulfilled?: (event: CustomerOrderFulfilledEvent) => void;
  /** Active cafe stats, reactive NPC signal, golden tip, and levelId for drink sets */
  activeStats?: DecorStats;
  npcSignal?: NpcSignal | null;
  goldenTipActive?: boolean;
  levelId?: number;
  /** Pet companion props */
  activePetId?: PetId | null;
  petOutfitId?: string | null;
  petAccessoryId?: string | null;
  petBedId?: string | null;
  petMoodActive?: boolean;
  petCelebrateSeq?: number;
  onClickPet?: () => void;
  /** Equipped Guest Love satisfaction accents */
  equippedSatisfactionIds?: string[];
  /** True when the active level twist is 'vip-golden' (all customer orders become Golden Tip orders) */
  vipGoldenMode?: boolean;
}

const WINDOW_SKY_PALETTES: Record<ThemeName, [string, string, string]> = {
  lobby: ['#F9D89C', '#E9A85B', '#B86B35'],
  sunbeams: ['#FFE6A8', '#F2B159', '#C47131'],
  rain: ['#5C7D9E', '#3A5373', '#23334B'],
  petals: ['#FFD0DF', '#F394B2', '#A85272'],
  leaves: ['#F9C27B', '#DF7B38', '#96411D'],
  snow: ['#C9E9FA', '#86BEE0', '#4A7FA4'],
  neon: ['#45256A', '#2B1847', '#190D2E'],
  sunset: ['#FFD486', '#EB7D3B', '#96351E'],
};

const STUDIO_WASH_TINTS: Record<ThemeName, string> = {
  lobby: 'rgba(255, 224, 172, 0)',
  sunbeams: 'rgba(255, 206, 118, 0.05)',
  rain: 'rgba(66, 118, 174, 0.09)',
  petals: 'rgba(244, 128, 166, 0.06)',
  leaves: 'rgba(232, 112, 42, 0.06)',
  snow: 'rgba(130, 206, 245, 0.08)',
  neon: 'rgba(182, 74, 242, 0.08)',
  sunset: 'rgba(242, 126, 48, 0.07)',
};

export function CafeLobbyScene({
  layout,
  playerName,
  activeCategory = null,
  interactive = true,
  onSelectSlot,
  previewBadge = null,
  compactMode = false,
  stageLayout = compactMode ? 'backdrop' : 'lobby',
  theme = 'lobby',
  reactionSeq = 0,
  reactionIntensity = 1,
  reactionColor = '#F6BD60',
  showCustomers = true,
  enableOrders = false,
  orderResetKey = 0,
  matchedDrinkEvent = null,
  onOrderFulfilled,
  activeStats,
  npcSignal = null,
  goldenTipActive = false,
  levelId,
  activePetId = null,
  petOutfitId = null,
  petAccessoryId = null,
  petBedId = null,
  petMoodActive = false,
  petCelebrateSeq = 0,
  onClickPet,
  equippedSatisfactionIds = [],
  vipGoldenMode = false,
}: CafeLobbySceneProps) {
  const [hoveredSlot, setHoveredSlot] = useState<DecorCategory | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [petCelebrating, setPetCelebrating] = useState(false);
  const petCelebratingRef = useRef(false);
  petCelebratingRef.current = petCelebrating;

  const customersRef = useRef<CafeCustomersHandle | null>(null);
  const defaultPetPos = PET_STAGE_COORDS[stageLayout];
  const petLivePosRef = useRef<{ x: number; y: number }>({
    x: defaultPetPos.x,
    y: defaultPetPos.y,
  });
  const [petBurstPos, setPetBurstPos] = useState<{ x: number; y: number }>({
    x: defaultPetPos.x,
    y: defaultPetPos.y,
  });

  const equippedSatSet = new Set(equippedSatisfactionIds);

  // Scoped SVG <defs> IDs guarantee zero duplicate IDs in the DOM
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `cafe-${uid}-${name}`;

  const handleGetGuests = useCallback(
    () => customersRef.current?.getVisibleGuests() ?? [],
    []
  );

  const handleConsoleGuest = useCallback((slotIndex: number) => {
    customersRef.current?.cheerGuest(slotIndex, 6);
  }, []);

  const handlePetPositionChange = useCallback((pos: { x: number; y: number }) => {
    petLivePosRef.current = pos;
    if (petCelebratingRef.current) {
      setPetBurstPos({ x: pos.x, y: pos.y });
    }
  }, []);

  useEffect(() => {
    const anchor = PET_STAGE_COORDS[stageLayout];
    petLivePosRef.current = { x: anchor.x, y: anchor.y };
    setPetBurstPos({ x: anchor.x, y: anchor.y });
  }, [stageLayout]);

  useEffect(() => {
    if (reactionSeq <= 0) return;
    setCelebrating(true);
    const timer = window.setTimeout(() => setCelebrating(false), 680);
    return () => window.clearTimeout(timer);
  }, [reactionSeq]);

  useEffect(() => {
    if (petCelebrateSeq <= 0) return;
    setPetBurstPos({ ...petLivePosRef.current });
    setPetCelebrating(true);
    const timer = window.setTimeout(() => setPetCelebrating(false), 760);
    return () => window.clearTimeout(timer);
  }, [petCelebrateSeq]);

  const cafeTitle = `${playerName}'s Café`;
  const seatingOffsetX =
    layout.seatingArrangement === 'window'
      ? -44
      : layout.seatingArrangement === 'lounge'
        ? 38
        : 0;

  const isHighlighted = (cat: DecorCategory) =>
    hoveredSlot === cat || activeCategory === cat;

  const slotCursor = interactive ? 'cursor-pointer' : 'default';

  const handleClick = (cat: DecorCategory) => {
    if (interactive && onSelectSlot) {
      onSelectSlot(cat);
    }
  };

  const [sky0, sky1, sky2] = WINDOW_SKY_PALETTES[theme];
  const washTint = STUDIO_WASH_TINTS[theme];

  return (
    <div
      className={
        compactMode
          ? 'relative w-full h-full overflow-hidden bg-[#1A110C]'
          : 'relative w-full overflow-hidden rounded-2xl border border-amber-200/20 shadow-2xl bg-[#1A110C]'
      }
      data-testid={compactMode ? 'cafe-studio-backdrop' : 'cafe-lobby-scene'}
    >
      <svg
        viewBox="0 0 800 390"
        preserveAspectRatio={
          stageLayout === 'strip'
            ? 'xMidYMax slice'
            : compactMode
              ? 'xMidYMid slice'
              : 'xMidYMid meet'
        }
        className={
          compactMode || stageLayout === 'strip'
            ? 'w-full h-full block select-none'
            : 'w-full h-auto block select-none'
        }
        role="img"
        aria-label={`Personalized interior of ${cafeTitle}`}
      >
        <defs>
          {/* Warm interior wall gradient */}
          <linearGradient id={id('wall-grad')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B251A" />
            <stop offset="62%" stopColor="#4D3223" />
            <stop offset="100%" stopColor="#382217" />
          </linearGradient>

          {/* Theme-aware window sky gradient */}
          <linearGradient id={id('window-sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky0} />
            <stop offset="55%" stopColor={sky1} />
            <stop offset="100%" stopColor={sky2} />
          </linearGradient>

          <linearGradient id={id('sun-beam')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={sky0} stopOpacity="0.26" />
            <stop offset="100%" stopColor={sky0} stopOpacity="0" />
          </linearGradient>

          {/* Flooring Patterns */}
          <pattern id={id('pat-oak')} width="120" height="24" patternUnits="userSpaceOnUse">
            <rect width="120" height="24" fill="#7D4F2D" />
            <rect y="0" width="120" height="11.5" fill="#8C5A34" />
            <rect y="12" width="120" height="11.5" fill="#754827" />
            <line x1="0" y1="12" x2="120" y2="12" stroke="#4D2D16" strokeWidth="1" />
            <line x1="52" y1="0" x2="52" y2="12" stroke="#4D2D16" strokeWidth="1" />
            <line x1="104" y1="12" x2="104" y2="24" stroke="#4D2D16" strokeWidth="1" />
          </pattern>

          <pattern id={id('pat-bistro')} width="44" height="44" patternUnits="userSpaceOnUse">
            <rect width="44" height="44" fill="#EFE4D2" />
            <rect x="0" y="0" width="22" height="22" fill="#2A211D" />
            <rect x="22" y="22" width="22" height="22" fill="#2A211D" />
            <rect x="0" y="0" width="44" height="44" fill="none" stroke="#B7A38B" strokeWidth="0.6" />
          </pattern>

          <pattern id={id('pat-terracotta')} width="48" height="28" patternUnits="userSpaceOnUse">
            <rect width="48" height="28" fill="#A94F2D" />
            <path d="M0 14 L24 0 L48 14 L24 28 Z" fill="#C6663F" stroke="#7A341A" strokeWidth="1.2" />
            <path d="M0 0 L24 14 L0 28" fill="none" stroke="#E08B5E" strokeWidth="0.9" strokeOpacity="0.45" />
          </pattern>

          <pattern id={id('pat-terrazzo')} width="60" height="60" patternUnits="userSpaceOnUse">
            <rect width="60" height="60" fill="#ECE4D6" />
            <polygon points="8,12 18,9 15,20" fill="#3C8763" />
            <polygon points="35,10 44,16 36,22" fill="#D9822B" />
            <polygon points="18,38 28,34 26,46" fill="#4E3426" />
            <polygon points="44,40 54,44 47,53" fill="#C96444" />
            <circle cx="28" cy="22" r="2.2" fill="#8C735B" />
            <circle cx="10" cy="48" r="2.5" fill="#E0A54B" />
            <circle cx="52" cy="18" r="2" fill="#2F6A4E" />
          </pattern>

          <radialGradient id={id('lamp-glow')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE599" stopOpacity={celebrating ? '0.78' : '0.45'} />
            <stop offset="100%" stopColor="#FFE599" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={id('neon-glow')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF5E9C" stopOpacity={celebrating ? '0.56' : '0.34'} />
            <stop offset="100%" stopColor="#FF5E9C" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={id('celebrate-glow')} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={reactionColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={reactionColor} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={id('pet-celebrate-glow')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE680" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#F6BD60" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F6BD60" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ==================== BACK WALL & ARCHITECTURE ==================== */}
        <rect x="0" y="0" width="800" height="252" fill={`url(#${id('wall-grad')})`} />
        {/* Lower wood wainscoting */}
        <rect x="0" y="182" width="800" height="70" fill="#2C1B13" />
        <line x1="0" y1="182" x2="800" y2="182" stroke="#6B4730" strokeWidth="3" />
        {[80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
          <line key={x} x1={x} y1="185" x2={x} y2="250" stroke="#1E120C" strokeWidth="1.5" />
        ))}

        {/* Left Arch Café Window */}
        <g>
          <path
            d="M36 205 L36 86 C36 46 146 46 146 86 L146 205 Z"
            fill={`url(#${id('window-sky')})`}
            stroke="#24150E"
            strokeWidth="7"
          />
          <path d="M40 164 Q75 152 108 164 T142 160 L142 202 L40 202 Z" fill="#7D4325" fillOpacity="0.4" />
          <line x1="91" y1="54" x2="91" y2="205" stroke="#24150E" strokeWidth="4.5" />
          <line x1="36" y1="132" x2="146" y2="132" stroke="#24150E" strokeWidth="4.5" />
          <rect x="28" y="201" width="126" height="9" rx="2" fill="#5A3924" stroke="#1F120B" strokeWidth="2" />
          <polygon points="38,205 144,205 295,388 115,388" fill={`url(#${id('sun-beam')})`} />
          {/* Guest Love Accent: Window Flower Box */}
          {equippedSatSet.has('sat-flower-box') && (
            <g data-satisfaction-item="sat-flower-box" pointerEvents="none">
              <path d="M40 198 L44 188 M54 198 L54 186 M68 198 L70 187 M82 198 L80 185 M98 198 L99 187 M114 198 L112 186 M128 198 L131 188" stroke="#3B8E5C" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="44" cy="187" r="4" fill="#FFE07D" stroke="#B67A1E" strokeWidth="0.9" />
              <circle cx="54" cy="185" r="4.2" fill="#FFF7E8" stroke="#D1A66B" strokeWidth="0.9" />
              <circle cx="54" cy="185" r="1.6" fill="#F2B84B" />
              <circle cx="70" cy="186" r="4" fill="#FF9BB8" stroke="#A64B68" strokeWidth="0.9" />
              <circle cx="81" cy="184" r="4.2" fill="#FFE07D" stroke="#B67A1E" strokeWidth="0.9" />
              <circle cx="99" cy="186" r="4" fill="#FFF7E8" stroke="#D1A66B" strokeWidth="0.9" />
              <circle cx="99" cy="186" r="1.6" fill="#F2B84B" />
              <circle cx="112" cy="185" r="4.2" fill="#FF9BB8" stroke="#A64B68" strokeWidth="0.9" />
              <circle cx="131" cy="187" r="4" fill="#FFE07D" stroke="#B67A1E" strokeWidth="0.9" />
              <rect x="34" y="194" width="110" height="14" rx="2.5" fill="#B56B45" stroke="#4D2614" strokeWidth="1.6" />
              <rect x="32" y="191" width="114" height="4.5" rx="1.5" fill="#CC8156" stroke="#4D2614" strokeWidth="1.2" />
            </g>
          )}
        </g>

        {/* ==================== FLOORING SLOT ==================== */}
        <g
          className={slotCursor}
          onMouseEnter={() => interactive && setHoveredSlot('flooring')}
          onMouseLeave={() => setHoveredSlot(null)}
          onClick={() => handleClick('flooring')}
        >
          <rect
            x="0"
            y="252"
            width="800"
            height="138"
            fill={
              layout.flooring === 'floor-bistro'
                ? `url(#${id('pat-bistro')})`
                : layout.flooring === 'floor-terracotta'
                  ? `url(#${id('pat-terracotta')})`
                  : layout.flooring === 'floor-terrazzo'
                    ? `url(#${id('pat-terrazzo')})`
                    : `url(#${id('pat-oak')})`
            }
          />
          <rect x="0" y="252" width="800" height="22" fill="#120A06" fillOpacity="0.48" />
          <line x1="0" y1="252" x2="800" y2="252" stroke="#190E09" strokeWidth="3" />
          {isHighlighted('flooring') && (
            <rect
              x="6"
              y="256"
              width="788"
              height="128"
              rx="8"
              fill="rgba(246, 189, 96, 0.08)"
              stroke="#F6BD60"
              strokeWidth="2.2"
              strokeDasharray="8 5"
            />
          )}
        </g>

        {/* Guest Love Accent: Welcome Check Rug */}
        {equippedSatSet.has('sat-welcome-rug') && (
          <g data-satisfaction-item="sat-welcome-rug" pointerEvents="none">
            <rect x="330" y="338" width="150" height="36" rx="10" fill="#F7E7D5" stroke="#C9986B" strokeWidth="2.2" />
            {[0, 1, 2, 3, 4, 5].map((c) => (
              <rect key={`r0-${c}`} x={342 + c * 21} y="344" width="18" height="11" rx="1.5" fill={c % 2 === 0 ? '#D97288' : '#F3CFC8'} />
            ))}
            {[0, 1, 2, 3, 4, 5].map((c) => (
              <rect key={`r1-${c}`} x={342 + c * 21} y="357" width="18" height="11" rx="1.5" fill={c % 2 === 1 ? '#D97288' : '#F3CFC8'} />
            ))}
          </g>
        )}

        {/* Guest Love Accent: Retro Vinyl Stack */}
        {equippedSatSet.has('sat-vinyl-stack') && (
          <g data-satisfaction-item="sat-vinyl-stack" pointerEvents="none">
            <ellipse cx="46" cy="306" rx="24" ry="5" fill="#120905" fillOpacity="0.34" />
            <rect x="24" y="274" width="16" height="26" rx="2" fill="#E07A5F" stroke="#2B160D" strokeWidth="1.2" transform="rotate(-10 32 287)" />
            <rect x="36" y="270" width="18" height="28" rx="2" fill="#3D7A6B" stroke="#1E120C" strokeWidth="1.2" />
            <circle cx="48" cy="276" r="10" fill="#1B1820" stroke="#423D4A" strokeWidth="1.1" />
            <circle cx="48" cy="276" r="3" fill="#F2C14E" />
            <rect x="22" y="284" width="48" height="24" rx="3" fill="#6E452A" stroke="#2A160B" strokeWidth="1.8" />
            <line x1="22" y1="292" x2="70" y2="292" stroke="#4A2B18" strokeWidth="1.4" />
            <line x1="22" y1="300" x2="70" y2="300" stroke="#4A2B18" strokeWidth="1.4" />
          </g>
        )}

        {/* ==================== WALL DECOR & LIGHTING SLOT ==================== */}
        <g
          className={slotCursor}
          onMouseEnter={() => interactive && setHoveredSlot('wallDecor')}
          onMouseLeave={() => setHoveredSlot(null)}
          onClick={() => handleClick('wallDecor')}
        >
          <rect x="172" y="12" width="602" height="164" fill="transparent" />

          {/* Wall Variant 1: Chalkboard Menu & Edison Bulbs */}
          {layout.wallDecor === 'wall-chalkboard' && (
            <g>
              <rect x="195" y="42" width="230" height="118" rx="6" fill="#1D2421" stroke="#6E472D" strokeWidth="7" />
              <rect x="204" y="51" width="212" height="100" rx="2" fill="none" stroke="#E8DEC8" strokeOpacity="0.22" strokeWidth="1.2" />
              <text x="310" y="75" textAnchor="middle" fill="#F6D58E" fontSize="14" fontFamily="Fraunces, Georgia, serif" fontWeight="700">
                {cafeTitle.toUpperCase()}
              </text>
              <line x1="234" y1="84" x2="386" y2="84" stroke="#E8DEC8" strokeOpacity="0.35" strokeWidth="1" />
              <text x="224" y="103" fill="#EDE4D2" fontSize="10" fontFamily="monospace">EMERALD MATCHA ...... 5.50</text>
              <text x="224" y="120" fill="#EDE4D2" fontSize="10" fontFamily="monospace">VELVET COLD BREW .... 4.75</text>
              <text x="224" y="137" fill="#EDE4D2" fontSize="10" fontFamily="monospace">CARAMEL SWIRL ....... 5.75</text>

              <rect x="466" y="124" width="275" height="8" rx="2" fill="#633D25" stroke="#24140B" strokeWidth="1.5" />
              {[488, 520, 552, 668, 700].map((cx, idx) => (
                <g key={cx}>
                  <rect x={cx} y="104" width="18" height="20" rx="3" fill={idx % 2 === 0 ? '#F4E8D4' : '#4E8264'} stroke="#24140B" strokeWidth="1.4" />
                  <path d={`M${cx + 18} 109 C${cx + 24} 109 ${cx + 24} 118 ${cx + 18} 118`} fill="none" stroke="#F4E8D4" strokeWidth="2" />
                </g>
              ))}

              {[255, 495, 655].map((lx) => (
                <g key={lx}>
                  <line x1={lx} y1="0" x2={lx} y2="38" stroke="#18100C" strokeWidth="2.4" />
                  <rect x={lx - 6} y="36" width="12" height="9" rx="2" fill="#8C6239" />
                  <circle cx={lx} cy="53" r={celebrating ? 36 : 28} fill={`url(#${id('lamp-glow')})`} />
                  <ellipse cx={lx} cy="52" rx="7" ry="10" fill="#FFE8A3" stroke="#E09A3E" strokeWidth="1.4" />
                </g>
              ))}
            </g>
          )}

          {/* Wall Variant 2: Botanical Greenhouse */}
          {layout.wallDecor === 'wall-botanical' && (
            <g>
              {[208, 306].map((fx, i) => (
                <g key={fx}>
                  <rect x={fx} y="54" width="78" height="98" rx="4" fill="#F5ECD9" stroke="#7A4F2F" strokeWidth="5" />
                  <path
                    d={i === 0 ? `M${fx + 39} 135 Q${fx + 36} 100 ${fx + 44} 74` : `M${fx + 39} 134 Q${fx + 46} 102 ${fx + 33} 76`}
                    fill="none"
                    stroke="#2B6B46"
                    strokeWidth="2.6"
                  />
                  <ellipse cx={fx + 28} cy="98" rx="11" ry="6" transform={`rotate(-30 ${fx + 28} 98)`} fill="#3B8E5C" />
                  <ellipse cx={fx + 50} cy="108" rx="11" ry="6" transform={`rotate(26 ${fx + 50} 108)`} fill="#2F7D4E" />
                  <ellipse cx={fx + 35} cy="80" rx="9" ry="5" transform={`rotate(-18 ${fx + 35} 80)`} fill="#5BB67D" />
                </g>
              ))}
              <rect x="430" y="96" width="320" height="9" rx="3" fill="#6E442A" stroke="#24140B" strokeWidth="1.5" />
              {[458, 558, 668].map((px, idx) => (
                <g key={px}>
                  <path d={`M${px} 68 L${px + 34} 68 L${px + 29} 96 L${px + 5} 96 Z`} fill={idx === 1 ? '#E8DEC8' : '#C6663F'} stroke="#2B160D" strokeWidth="1.5" />
                  <ellipse cx={px + 6} cy="62" rx="12" ry="7" transform={`rotate(-25 ${px + 6} 62)`} fill="#34945C" />
                  <ellipse cx={px + 22} cy="58" rx="13" ry="7" transform={`rotate(15 ${px + 22} 58)`} fill="#44B270" />
                  <ellipse cx={px + 33} cy="64" rx="11" ry="6" transform={`rotate(32 ${px + 33} 64)`} fill="#267346" />
                  <path d={`M${px + 8} 96 Q${px - 2} 122 ${px + 10} 146`} fill="none" stroke="#2E8B57" strokeWidth="2.4" />
                  <circle cx={px + 4} cy="116" r="5" fill="#46B874" />
                  <circle cx={px + 9} cy="134" r="4.5" fill="#328F58" />
                  <circle cx={px + 11} cy="148" r="4" fill="#5ED18B" />
                </g>
              ))}
              {[288, 595].map((lx) => (
                <g key={lx}>
                  <line x1={lx} y1="0" x2={lx} y2="30" stroke="#18100C" strokeWidth="2.2" />
                  <circle cx={lx} cy="48" r={celebrating ? 40 : 32} fill={`url(#${id('lamp-glow')})`} />
                  <path d={`M${lx - 20} 48 C${lx - 18} 28 ${lx + 18} 28 ${lx + 20} 48 Z`} fill="#C6955B" stroke="#5A391E" strokeWidth="2" />
                </g>
              ))}
            </g>
          )}

          {/* Wall Variant 3: Lo-Fi Vinyl & Warm Neon Sign */}
          {layout.wallDecor === 'wall-vinyl' && (
            <g>
              <ellipse cx="322" cy="96" rx="130" ry="56" fill={`url(#${id('neon-glow')})`} />
              <rect x="206" y="54" width="232" height="84" rx="14" fill="#1D1426" fillOpacity="0.65" stroke="#FF6FA5" strokeWidth="2.4" />
              <text
                x="322"
                y="95"
                textAnchor="middle"
                fill="#FFD1E4"
                fontSize="22"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="700"
                style={{ filter: 'drop-shadow(0 0 8px #FF4D94)' }}
              >
                Brew &amp; Chill
              </text>
              <text x="322" y="120" textAnchor="middle" fill="#F8C87A" fontSize="10" letterSpacing="3">
                {cafeTitle.toUpperCase()}
              </text>

              <rect x="470" y="138" width="278" height="8" rx="2" fill="#462B1E" />
              {[484, 548, 612, 676].map((vx, i) => {
                const sleeveColors = ['#E07A5F', '#3D7A6B', '#E5B25D', '#8C527A'];
                return (
                  <g key={vx}>
                    <circle cx={vx + 44} cy="108" r="24" fill="#141216" stroke="#36323C" strokeWidth="1.5" />
                    <circle cx={vx + 44} cy="108" r="8" fill={sleeveColors[(i + 1) % 4]} />
                    <rect x={vx} y="82" width="48" height="54" rx="3" fill={sleeveColors[i]} stroke="#1F120C" strokeWidth="1.8" />
                    <circle cx={vx + 24} cy="109" r="11" fill="#FFF4E0" fillOpacity="0.3" />
                  </g>
                );
              })}
            </g>
          )}

          {/* Wall Variant 4: Roastery Gallery & Copper Pendants */}
          {layout.wallDecor === 'wall-roastery' && (
            <g>
              <rect x="194" y="42" width="556" height="114" rx="8" fill="#23140E" stroke="#7A4C2C" strokeWidth="4" />
              <line x1="202" y1="98" x2="742" y2="98" stroke="#6B4226" strokeWidth="5" />
              {[222, 266, 310, 354, 492, 536, 580, 624, 668, 706].map((jx, i) => (
                <g key={jx}>
                  <rect x={jx} y="60" width="26" height="36" rx="5" fill="#5A331C" stroke="#D99B58" strokeWidth="1.5" />
                  <rect x={jx + 3} y="70" width="20" height="14" rx="2" fill="#F5E9D3" />
                  <rect x={jx + 5} y="55" width="16" height="6" rx="2" fill="#C97B42" />
                  {i % 2 === 0 && (
                    <rect x={jx} y="114" width="26" height="34" rx="5" fill="#3D2112" stroke="#B67640" strokeWidth="1.4" />
                  )}
                </g>
              ))}
              <circle cx="432" cy="98" r="34" fill="#321C11" stroke="#E0A54B" strokeWidth="3" />
              <text x="432" y="95" textAnchor="middle" fill="#FFE099" fontSize="11" fontFamily="Fraunces, Georgia, serif" fontWeight="700">
                SMALL BATCH
              </text>
              <text x="432" y="110" textAnchor="middle" fill="#E0A54B" fontSize="8.5" letterSpacing="1.8">
                ROASTERY
              </text>
              {[260, 432, 620].map((lx) => (
                <g key={lx}>
                  <line x1={lx} y1="0" x2={lx} y2="28" stroke="#18100C" strokeWidth="2.6" />
                  <circle cx={lx} cy="48" r={celebrating ? 44 : 36} fill={`url(#${id('lamp-glow')})`} />
                  <path d={`M${lx - 24} 44 C${lx - 22} 22 ${lx + 22} 22 ${lx + 24} 44 Z`} fill="#C86D3B" stroke="#6E3012" strokeWidth="2" />
                  <ellipse cx={lx} cy="44" rx="24" ry="4" fill="#FFDFA0" />
                </g>
              ))}
            </g>
          )}

          {isHighlighted('wallDecor') && (
            <rect
              x="176"
              y="16"
              width="594"
              height="156"
              rx="10"
              fill="rgba(246, 189, 96, 0.08)"
              stroke="#F6BD60"
              strokeWidth="2.2"
              strokeDasharray="8 5"
            />
          )}
        </g>

        {/* Guest Love Accent: Cute Mug Sleeves */}
        {equippedSatSet.has('sat-mug-sleeves') && (
          <g data-satisfaction-item="sat-mug-sleeves" pointerEvents="none">
            <rect x="155" y="114" width="32" height="54" rx="4" fill="#6B442A" stroke="#24140B" strokeWidth="1.5" />
            <rect x="160" y="121" width="22" height="11" rx="2.5" fill="#F8DFE6" stroke="#B25E79" strokeWidth="1" />
            <path d="M171 128.8 C169 127 168.5 125.5 169.8 124.7 C170.5 124.3 171 125 171 125.5 C171 125 171.5 124.3 172.2 124.7 C173.5 125.5 173 127 171 128.8 Z" fill="#FF7499" />
            <rect x="160" y="136" width="22" height="11" rx="2.5" fill="#9FD3B2" stroke="#366E4B" strokeWidth="1" />
            <path d="M171 143.8 C169 142 168.5 140.5 169.8 139.7 C170.5 139.3 171 140 171 140.5 C171 140 171.5 139.3 172.2 139.7 C173.5 140.5 173 142 171 143.8 Z" fill="#FF7499" />
            <rect x="160" y="151" width="22" height="11" rx="2.5" fill="#FFE8A8" stroke="#A67A2E" strokeWidth="1" />
            <path d="M171 158.8 C169 157 168.5 155.5 169.8 154.7 C170.5 154.3 171 155 171 155.5 C171 155 171.5 154.3 172.2 154.7 C173.5 155.5 173 157 171 158.8 Z" fill="#FF7499" />
          </g>
        )}

        {/* ==================== ESPRESSO BAR & COUNTER SLOT ==================== */}
        <g
          className={slotCursor}
          onMouseEnter={() => interactive && setHoveredSlot('espressoBar')}
          onMouseLeave={() => setHoveredSlot(null)}
          onClick={() => handleClick('espressoBar')}
        >
          <rect x="438" y="218" width="334" height="72" rx="4" fill="#4E2F1D" stroke="#1F110A" strokeWidth="2.5" />
          {[462, 486, 510, 534, 558, 582, 606, 630, 654, 678, 702, 726, 750].map((sx) => (
            <line key={sx} x1={sx} y1="226" x2={sx} y2="284" stroke="#361E11" strokeWidth="2.5" />
          ))}
          <rect x="430" y="210" width="350" height="12" rx="3" fill="#EFE4D2" stroke="#24140B" strokeWidth="2" />

          {/* Pastry Glass Cloche */}
          <ellipse cx="474" cy="208" rx="24" ry="5" fill="#B68B5A" stroke="#3E2514" strokeWidth="1.5" />
          <path d="M462 206 C464 196 484 196 486 206 Z" fill="#D98B3A" />
          <path d="M452 208 C452 178 496 178 496 208 Z" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFF4E0" strokeWidth="1.5" />
          <circle cx="474" cy="183" r="3" fill="#FFF4E0" />

          {/* Guest Love Accent: Cozy Pastry Tray */}
          {equippedSatSet.has('sat-pastry-tray') && (
            <g data-satisfaction-item="sat-pastry-tray" pointerEvents="none">
              <ellipse cx="761" cy="209" rx="17" ry="4" fill="#8B5A32" stroke="#3A2010" strokeWidth="1.3" />
              <ellipse cx="754" cy="205" rx="7" ry="4.5" fill="#E9B97C" stroke="#7A461B" strokeWidth="1.1" />
              <ellipse cx="767" cy="205" rx="6.5" ry="4" fill="#F6D5A8" stroke="#8C5422" strokeWidth="1.1" />
              <circle cx="767" cy="203" r="2.2" fill="#FF8FAB" />
              <path d="M750 202 Q754 198 758 202" fill="none" stroke="#FFF7EB" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          )}

          {/* Espresso Rig Variant 1: Classic Pour-Over Bar */}
          {layout.espressoBar === 'bar-pourover' && (
            <g>
              <rect x="536" y="164" width="66" height="46" fill="none" stroke="#8C5934" strokeWidth="4" rx="3" />
              <path d="M554 166 L584 166 L576 184 L562 184 Z" fill="#F5ECD9" stroke="#4D2F1D" strokeWidth="1.6" />
              <path d="M556 186 L582 186 L588 209 L550 209 Z" fill="#5A2F18" fillOpacity="0.88" stroke="#E8DFD1" strokeWidth="1.6" />
              <path d="M626 209 L632 178 L664 178 L670 209 Z" fill="#2A2422" stroke="#120E0C" strokeWidth="2" />
              <path d="M628 202 C614 198 616 176 604 174" fill="none" stroke="#2A2422" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M667 183 C678 183 678 201 669 201" fill="none" stroke="#2A2422" strokeWidth="3" />
              <path className="animate-steam" d="M568 158 Q563 148 570 138" fill="none" stroke="#FFF4DF" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Espresso Rig Variant 2: Brushed Brass Espresso Machine */}
          {layout.espressoBar === 'bar-brass' && (
            <g>
              <rect x="538" y="148" width="136" height="62" rx="6" fill="#C9963B" stroke="#5A370F" strokeWidth="2.4" />
              <rect x="548" y="156" width="116" height="20" rx="3" fill="#E9C46A" />
              <circle cx="574" cy="166" r="7" fill="#FFFDF7" stroke="#5A370F" strokeWidth="1.5" />
              <line x1="574" y1="166" x2="578" y2="162" stroke="#B83B24" strokeWidth="1.5" />
              <rect x="602" y="176" width="22" height="12" rx="2" fill="#4A2C1D" />
              <line x1="613" y1="184" x2="640" y2="191" stroke="#24150E" strokeWidth="4" strokeLinecap="round" />
              <rect x="546" y="201" width="120" height="9" rx="2" fill="#7D5822" />
              <rect x="605" y="191" width="15" height="11" rx="2" fill="#FFF7E8" stroke="#4A2C1D" strokeWidth="1.2" />
              <path className="animate-steam" d="M612 184 Q608 172 615 162" fill="none" stroke="#FFF4DF" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Espresso Rig Variant 3: Twin-Group Italian Rig */}
          {layout.espressoBar === 'bar-italian' && (
            <g>
              <rect x="526" y="142" width="176" height="68" rx="8" fill="#1E6B47" stroke="#103B27" strokeWidth="2.6" />
              <rect x="536" y="150" width="156" height="22" rx="3" fill="#DCE4E7" stroke="#5C7075" strokeWidth="1.5" />
              <line x1="534" y1="136" x2="694" y2="136" stroke="#E5A946" strokeWidth="2.5" />
              {[554, 580, 646, 670].map((cx) => (
                <rect key={cx} x={cx} y="128" width="16" height="13" rx="2" fill="#FFF9EE" stroke="#36241B" strokeWidth="1.3" />
              ))}
              {[574, 642].map((gx) => (
                <g key={gx}>
                  <rect x={gx} y="172" width="22" height="13" rx="2" fill="#BDC7CC" stroke="#3B474C" strokeWidth="1.4" />
                  <line x1={gx + 11} y1="181" x2={gx + 32} y2="188" stroke="#1D140E" strokeWidth="3.8" strokeLinecap="round" />
                  <rect x={gx + 4} y="191" width="14" height="10" rx="2" fill="#FFF9EE" />
                </g>
              ))}
              <rect x="536" y="201" width="156" height="9" rx="2" fill="#A6B4B8" />
              <path className="animate-steam" d="M585 170 Q580 156 588 144" fill="none" stroke="#FFF6E5" strokeWidth="2" strokeLinecap="round" />
              <path className="animate-steam-delay" d="M654 170 Q649 156 657 144" fill="none" stroke="#FFF6E5" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Espresso Rig Variant 4: Copper Cold-Brew Lab */}
          {layout.espressoBar === 'bar-roastery' && (
            <g>
              <rect x="524" y="144" width="146" height="66" rx="8" fill="#C46636" stroke="#5A270E" strokeWidth="2.5" />
              <rect x="534" y="152" width="126" height="22" rx="4" fill="#2A1912" />
              <circle cx="556" cy="163" r="6" fill="#FFE099" />
              <circle cx="638" cy="163" r="6" fill="#FFE099" />
              <rect x="576" y="174" width="42" height="11" rx="2" fill="#E3975F" />
              <rect x="534" y="201" width="126" height="9" rx="2" fill="#7D3A18" />
              <rect x="688" y="126" width="54" height="84" rx="4" fill="none" stroke="#D17B45" strokeWidth="3.5" />
              <circle cx="715" cy="144" r="11" fill="#DDF3FF" fillOpacity="0.45" stroke="#FFF" strokeWidth="1.3" />
              <path d="M708 156 L722 156 L718 176 L712 176 Z" fill="#5A2E16" stroke="#E5B98A" strokeWidth="1.2" />
              <path d="M704 182 L726 182 L730 208 L700 208 Z" fill="#3B1B0C" stroke="#E8DFD1" strokeWidth="1.5" />
              <path className="animate-steam" d="M597 142 Q592 128 600 116" fill="none" stroke="#FFE7BA" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}

          {isHighlighted('espressoBar') && (
            <rect
              x="426"
              y="122"
              width="358"
              height="172"
              rx="10"
              fill="rgba(246, 189, 96, 0.08)"
              stroke="#F6BD60"
              strokeWidth="2.2"
              strokeDasharray="8 5"
            />
          )}
        </g>

        {/* ==================== SEATING & FURNITURE SLOT ==================== */}
        <g
          transform={`translate(${seatingOffsetX}, 0)`}
          className={slotCursor}
          onMouseEnter={() => interactive && setHoveredSlot('seating')}
          onMouseLeave={() => setHoveredSlot(null)}
          onClick={() => handleClick('seating')}
        >
          {/* Seating Variant 1: Rustic Bistro Tables & Stools */}
          {layout.seating === 'seat-stools' && (
            <g>
              {[198, 336].map((tx) => (
                <g key={tx}>
                  <ellipse cx={tx} cy="348" rx="44" ry="8" fill="#120905" fillOpacity="0.35" />
                  <rect x={tx - 54} y="302" width="24" height="8" rx="3" fill="#B57544" stroke="#361E10" strokeWidth="1.8" />
                  <line x1={tx - 48} y1="310" x2={tx - 52} y2="346" stroke="#2A1910" strokeWidth="3.5" />
                  <line x1={tx - 36} y1="310" x2={tx - 32} y2="346" stroke="#2A1910" strokeWidth="3.5" />

                  <rect x={tx + 30} y="302" width="24" height="8" rx="3" fill="#B57544" stroke="#361E10" strokeWidth="1.8" />
                  <line x1={tx + 36} y1="310" x2={tx + 32} y2="346" stroke="#2A1910" strokeWidth="3.5" />
                  <line x1={tx + 48} y1="310" x2={tx + 52} y2="346" stroke="#2A1910" strokeWidth="3.5" />

                  <line x1={tx} y1="286" x2={tx} y2="344" stroke="#2A1910" strokeWidth="6" />
                  <ellipse cx={tx} cy="345" rx="18" ry="4.5" fill="#2A1910" />
                  <ellipse cx={tx} cy="285" rx="34" ry="8.5" fill="#8B5832" stroke="#2E1A0E" strokeWidth="2.2" />
                  <rect x={tx - 7} y="272" width="13" height="12" rx="2.5" fill="#FAF2E4" stroke="#3D2213" strokeWidth="1.4" />
                  <path className="animate-steam" d={`M${tx} 269 Q${tx - 4} 260 ${tx + 2} 252`} fill="none" stroke="#FFF4DF" strokeWidth="1.6" strokeLinecap="round" />
                </g>
              ))}
            </g>
          )}

          {/* Seating Variant 2: Emerald Velvet Booths & Marble Table */}
          {layout.seating === 'seat-velvet' && (
            <g>
              <ellipse cx="268" cy="350" rx="115" ry="11" fill="#120905" fillOpacity="0.38" />
              {[162, 326].map((bx, idx) => (
                <g key={bx}>
                  <rect x={bx} y="254" width="48" height="86" rx="10" fill="#1F684A" stroke="#0F3826" strokeWidth="2.4" />
                  <rect x={idx === 0 ? bx + 18 : bx - 10} y="298" width="40" height="40" rx="8" fill="#297E5B" stroke="#0F3826" strokeWidth="2" />
                  <line x1={bx + 16} y1="262" x2={bx + 16} y2="296" stroke="#144933" strokeWidth="1.8" />
                  <line x1={bx + 32} y1="262" x2={bx + 32} y2="296" stroke="#144933" strokeWidth="1.8" />
                </g>
              ))}
              <rect x="264" y="294" width="8" height="52" fill="#D8A24A" />
              <ellipse cx="268" cy="347" rx="22" ry="5" fill="#B58232" />
              <ellipse cx="268" cy="292" rx="46" ry="11" fill="#F6F0E6" stroke="#D8A24A" strokeWidth="3" />
              <rect x="248" y="274" width="13" height="17" rx="2.5" fill="#35A662" stroke="#164A2D" strokeWidth="1.4" />
              <rect x="274" y="278" width="14" height="13" rx="2.5" fill="#FBF5E8" stroke="#5A361E" strokeWidth="1.4" />
            </g>
          )}

          {/* Seating Variant 3: Sunlit Rattan Lounge */}
          {layout.seating === 'seat-wicker' && (
            <g>
              <ellipse cx="268" cy="350" rx="112" ry="11" fill="#120905" fillOpacity="0.34" />
              {[170, 316].map((rx) => (
                <g key={rx}>
                  <path d={`M${rx} 296 C${rx - 4} 254 ${rx + 56} 254 ${rx + 52} 296 L${rx + 48} 336 L${rx + 4} 336 Z`} fill="#C6955A" stroke="#6E4922" strokeWidth="2.4" />
                  <rect x={rx + 6} y="296" width="40" height="18" rx="6" fill="#FAF2E4" stroke="#A67E4E" strokeWidth="1.5" />
                  <line x1={rx + 10} y1="336" x2={rx + 6} y2="352" stroke="#6E4922" strokeWidth="3.5" />
                  <line x1={rx + 42} y1="336" x2={rx + 46} y2="352" stroke="#6E4922" strokeWidth="3.5" />
                </g>
              ))}
              <ellipse cx="268" cy="312" rx="34" ry="9" fill="#B58348" stroke="#5C3B1A" strokeWidth="2" />
              <line x1="248" y1="320" x2="244" y2="348" stroke="#5C3B1A" strokeWidth="3.5" />
              <line x1="288" y1="320" x2="292" y2="348" stroke="#5C3B1A" strokeWidth="3.5" />
              <rect x="261" y="299" width="14" height="12" rx="2" fill="#C96444" />
              <circle cx="268" cy="296" r="7" fill="#46A66D" />
            </g>
          )}

          {/* Seating Variant 4: Mid-Century Walnut Reading Nook */}
          {layout.seating === 'seat-midcentury' && (
            <g>
              <ellipse cx="268" cy="348" rx="126" ry="20" fill="#DDD0BC" stroke="#8C6D4F" strokeWidth="2" />
              {[156, 318].map((mx) => (
                <g key={mx}>
                  <rect x={mx} y="268" width="60" height="58" rx="10" fill="#9E4B23" stroke="#421C0A" strokeWidth="2.4" />
                  <rect x={mx + 8} y="298" width="44" height="22" rx="6" fill="#BD6133" stroke="#592811" strokeWidth="1.5" />
                  <line x1={mx + 10} y1="326" x2={mx + 6} y2="348" stroke="#361B0D" strokeWidth="4" />
                  <line x1={mx + 50} y1="326" x2={mx + 54} y2="348" stroke="#361B0D" strokeWidth="4" />
                </g>
              ))}
              <rect x="224" y="314" width="88" height="10" rx="4" fill="#59321C" stroke="#241208" strokeWidth="2" />
              <line x1="236" y1="324" x2="232" y2="346" stroke="#241208" strokeWidth="3.5" />
              <line x1="300" y1="324" x2="304" y2="346" stroke="#241208" strokeWidth="3.5" />
              <rect x="240" y="308" width="28" height="6" rx="1" fill="#E8D8BE" stroke="#59321C" strokeWidth="1" />
              <rect x="278" y="302" width="12" height="12" rx="2" fill="#F8EFE0" stroke="#3B2012" strokeWidth="1.3" />
            </g>
          )}

          {isHighlighted('seating') && (
            <rect
              x="138"
              y="246"
              width="260"
              height="128"
              rx="10"
              fill="rgba(246, 189, 96, 0.08)"
              stroke="#F6BD60"
              strokeWidth="2.2"
              strokeDasharray="8 5"
            />
          )}
        </g>

        {/* ==================== LIVING RANDOMIZED NPC CUSTOMERS ==================== */}
        {showCustomers && (
          <CafeCustomers
            ref={customersRef}
            compactMode={compactMode}
            stageLayout={stageLayout}
            reactionSeq={reactionSeq}
            reactionIntensity={reactionIntensity}
            reactionColor={reactionColor}
            enableOrders={enableOrders}
            orderResetKey={orderResetKey}
            matchedDrinkEvent={matchedDrinkEvent}
            onOrderFulfilled={onOrderFulfilled}
            layout={layout}
            seatingOffsetX={seatingOffsetX}
            activeStats={activeStats}
            npcSignal={npcSignal}
            goldenTipActive={goldenTipActive}
            vipGoldenMode={vipGoldenMode}
            levelId={levelId}
            equippedSatisfactionIds={equippedSatisfactionIds}
            activePetId={activePetId}
          />
        )}

        {/* ==================== CAFÉ PET COMPANION ==================== */}
        <CafePet
          activePetId={activePetId}
          outfitId={petOutfitId}
          accessoryId={petAccessoryId}
          bedId={petBedId}
          moodActive={petMoodActive}
          reactionSeq={reactionSeq}
          celebrateSeq={petCelebrateSeq}
          compactMode={compactMode}
          stageLayout={stageLayout}
          onClickPet={interactive ? onClickPet : undefined}
          getGuests={showCustomers ? handleGetGuests : undefined}
          onConsoleGuest={showCustomers ? handleConsoleGuest : undefined}
          onPositionChange={handlePetPositionChange}
        />

        {/* Guest Love Accent: Plush Pet Toy Basket */}
        {equippedSatSet.has('sat-toy-basket') && (() => {
          const tx = stageLayout === 'strip' ? 456 : 764;
          const ty = stageLayout === 'strip' ? 356 : 352;
          return (
            <g
              data-satisfaction-item="sat-toy-basket"
              transform={`translate(${tx}, ${ty})`}
              pointerEvents="none"
            >
              <ellipse cx="0" cy="7" rx="14" ry="4" fill="#120905" fillOpacity="0.34" />
              <circle cx="-5" cy="-5" r="5" fill="#FF9BB8" stroke="#5A2835" strokeWidth="1.2" />
              <circle cx="5" cy="-6" r="4.5" fill="#7BD3F7" stroke="#234A5E" strokeWidth="1.2" />
              <path d="M-12 -2 L12 -2 L10 7 Q0 10 -10 7 Z" fill="#C68B53" stroke="#5A3718" strokeWidth="1.5" />
              <ellipse cx="0" cy="-2" rx="12" ry="3.2" fill="#E0A970" stroke="#5A3718" strokeWidth="1.3" />
            </g>
          );
        })()}

        {petCelebrating && activePetId && (() => {
          const cx = petBurstPos.x;
          const cy = petBurstPos.y - 16;
          return (
            <g pointerEvents="none" data-testid="pet-celebrate-burst">
              <circle cx={cx} cy={cy} r="54" fill={`url(#${id('pet-celebrate-glow')})`} />
              <circle
                cx={cx}
                cy={cy}
                r="38"
                fill="none"
                stroke="#FFE07D"
                strokeWidth="3"
                className="bc-pet-celebrate-ring"
              />
              <g className="bc-pet-burst">
                <path
                  d={`M${cx - 26} ${cy - 22} L${cx - 24} ${cy - 17} L${cx - 19} ${cy - 15} L${cx - 24} ${cy - 13} L${cx - 26} ${cy - 8} L${cx - 28} ${cy - 13} L${cx - 33} ${cy - 15} L${cx - 28} ${cy - 17} Z`}
                  fill="#FFE680"
                />
                <path
                  d={`M${cx + 26} ${cy - 26} L${cx + 28} ${cy - 21} L${cx + 33} ${cy - 19} L${cx + 28} ${cy - 17} L${cx + 26} ${cy - 12} L${cx + 24} ${cy - 17} L${cx + 19} ${cy - 19} L${cx + 24} ${cy - 21} Z`}
                  fill="#FFF2B2"
                />
              </g>
            </g>
          );
        })()}

        {/* Theme atmospheric color wash + live match celebration shimmer */}
        {theme !== 'lobby' && (
          <rect x="0" y="0" width="800" height="390" fill={washTint} pointerEvents="none" />
        )}
        {celebrating && (
          <rect
            x="0"
            y="0"
            width="800"
            height="390"
            fill={`url(#${id('celebrate-glow')})`}
            pointerEvents="none"
          />
        )}
      </svg>

      {/* Clean interactive slot label on hover or live preview notice */}
      {!compactMode && previewBadge ? (
        <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#1A110C]/90 border border-amber-300/50 text-xs font-semibold text-amber-200 pointer-events-none">
          Previewing: {previewBadge}
        </div>
      ) : !compactMode && interactive && hoveredSlot ? (
        <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#1A110C]/90 border border-amber-300/40 text-xs font-medium text-amber-100 pointer-events-none">
          Click to decorate{' '}
          <span className="font-bold text-amber-300">
            {hoveredSlot === 'flooring'
              ? 'Flooring'
              : hoveredSlot === 'espressoBar'
                ? 'Espresso Bar'
                : hoveredSlot === 'seating'
                  ? 'Furniture & Seating'
                  : 'Wall Decor'}
          </span>
        </div>
      ) : null}
    </div>
  );
}
