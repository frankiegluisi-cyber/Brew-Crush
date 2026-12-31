import { useState } from 'react';
import {
  Armchair,
  Check,
  Coffee,
  Heart,
  Lamp,
  Layers,
  Lock,
  PawPrint,
  RotateCcw,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import {
  DECOR_CATEGORIES,
  getDecorByCategory,
  SEATING_ARRANGEMENTS,
} from '../data/decorCatalog';
import {
  DEFAULT_PET_ACCESSORY_ID,
  DEFAULT_PET_BED_ID,
  DEFAULT_PET_OUTFIT_ID,
  EXTRA_PET_STAR_COST,
  getPetAccessoryById,
  getPetBedById,
  getPetOutfitById,
  getPetSpeciesById,
  PET_ACCESSORIES,
  PET_BEDS,
  PET_OUTFITS,
  PET_SPECIES,
  type PetId,
  type PetItem,
  type PetSpecies,
} from '../data/petCatalog';
import {
  SATISFACTION_CATALOG,
  type SatisfactionItem,
} from '../data/satisfactionCatalog';
import {
  BARISTA_ABILITIES,
  computeActiveCafeStats,
  formatAbilityChargePace,
  formatDecorStatChips,
  formatDecorStatDetails,
  formatUpgradeComparison,
  getAutoBrewTier,
  getDecorStats,
  MAX_AUTO_BREW_LEVEL,
} from '../game/decorStats';
import {
  computePetBonusStats,
  getPetSpeciesUnlockCost,
  PET_MOOD_BONUS,
} from '../game/petStats';
import type {
  CafeLayout,
  DecorCategory,
  DecorItem,
  NpcSignal,
  SeatingArrangement,
} from '../types/game';
import { CafeLobbyScene } from './CafeLobbyScene';

export type ShopTab = DecorCategory | 'pet' | 'love';

const TAB_SHORT_LABELS: Record<DecorCategory, string> = {
  flooring: 'Floor',
  espressoBar: 'Bar',
  seating: 'Seating',
  wallDecor: 'Walls',
};

interface DecoratorShopProps {
  layout: CafeLayout;
  ownedDecorIds: string[];
  playerName: string;
  availableStars: number;
  totalStarsEarned: number;
  spentStars: number;
  autoBrewLevel: number;
  unlockedAbilityIds: string[];
  npcSignal?: NpcSignal | null;
  initialCategory?: ShopTab;
  ownedPetIds?: string[];
  activePetId?: PetId | null;
  petOutfitId?: string | null;
  petAccessoryId?: string | null;
  petBedId?: string | null;
  petMoodShift?: number;
  petCelebrateSeq?: number;
  satisfactionHearts?: number;
  ownedSatisfactionIds?: string[];
  equippedSatisfactionIds?: string[];
  onSelectSatisfactionItem?: (itemId: string) => void;
  onSelectPetSpecies?: (petId: PetId) => void;
  onSelectPetItem?: (itemId: string) => void;
  onTriggerPetCheer?: () => void;
  onPurchase: (decorId: string) => void;
  onEquip: (decorId: string) => void;
  onSetArrangement: (arrangement: SeatingArrangement) => void;
  onPurchaseAutoBrew: () => void;
  onPurchaseAbility: (abilityId: string) => void;
  onResetDecor: () => void;
  onBackToLobby: () => void;
}

export function DecoratorShop({
  layout,
  ownedDecorIds,
  playerName,
  availableStars,
  totalStarsEarned,
  spentStars,
  autoBrewLevel,
  unlockedAbilityIds,
  npcSignal = null,
  initialCategory = 'espressoBar',
  ownedPetIds = [],
  activePetId = null,
  petOutfitId = DEFAULT_PET_OUTFIT_ID,
  petAccessoryId = DEFAULT_PET_ACCESSORY_ID,
  petBedId = DEFAULT_PET_BED_ID,
  petMoodShift = 0,
  petCelebrateSeq = 0,
  satisfactionHearts = 0,
  ownedSatisfactionIds = [],
  equippedSatisfactionIds = [],
  onSelectSatisfactionItem,
  onSelectPetSpecies,
  onSelectPetItem,
  onTriggerPetCheer,
  onPurchase,
  onEquip,
  onSetArrangement,
  onPurchaseAutoBrew,
  onPurchaseAbility,
  onResetDecor,
  onBackToLobby,
}: DecoratorShopProps) {
  const [shopTab, setShopTab] = useState<ShopTab>(initialCategory);
  const [hoveredItem, setHoveredItem] = useState<DecorItem | null>(null);
  const [previewedItem, setPreviewedItem] = useState<DecorItem | null>(null);
  const [hoveredPetSpecies, setHoveredPetSpecies] = useState<PetSpecies | null>(null);
  const [previewedPetSpecies, setPreviewedPetSpecies] = useState<PetSpecies | null>(null);
  const [hoveredPetItem, setHoveredPetItem] = useState<PetItem | null>(null);
  const [previewedPetItem, setPreviewedPetItem] = useState<PetItem | null>(null);
  const [hoveredLoveItem, setHoveredLoveItem] = useState<SatisfactionItem | null>(null);
  const [previewedLoveItem, setPreviewedLoveItem] = useState<SatisfactionItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const items = shopTab === 'pet' || shopTab === 'love' ? [] : getDecorByCategory(shopTab);
  const ownedSet = new Set(ownedDecorIds);
  const ownedPetSet = new Set(ownedPetIds);
  const ownedLoveSet = new Set(ownedSatisfactionIds);
  const equippedLoveSet = new Set(equippedSatisfactionIds);
  const unlockedAbilitySet = new Set(unlockedAbilityIds);
  const activePreview = hoveredItem ?? previewedItem;
  const activePetSpeciesPreview = hoveredPetSpecies ?? previewedPetSpecies;
  const activePetItemPreview = hoveredPetItem ?? previewedPetItem;
  const activeLovePreview = hoveredLoveItem ?? previewedLoveItem;

  // Live preview layout when hovering or tapping any item in the shop
  const displayLayout: CafeLayout = activePreview
    ? { ...layout, [activePreview.category]: activePreview.id }
    : layout;

  const displayEquippedSatisfactionIds = activeLovePreview
    ? Array.from(new Set([...equippedSatisfactionIds, activeLovePreview.id]))
    : equippedSatisfactionIds;

  const statsPetId: PetId | null = activePetSpeciesPreview?.id ?? activePetId ?? null;
  const visualPreviewPetId: PetId | null =
    statsPetId ?? (activePetItemPreview ? 'cat' : null);

  const previewOutfitId =
    activePetItemPreview?.slot === 'outfit'
      ? activePetItemPreview.id
      : petOutfitId ?? DEFAULT_PET_OUTFIT_ID;
  const previewAccessoryId =
    activePetItemPreview?.slot === 'accessory'
      ? activePetItemPreview.id
      : petAccessoryId ?? DEFAULT_PET_ACCESSORY_ID;
  const previewBedId =
    activePetItemPreview?.slot === 'bed'
      ? activePetItemPreview.id
      : petBedId ?? DEFAULT_PET_BED_ID;

  const petBonus = computePetBonusStats({
    activePetId: statsPetId,
    petOutfitId: previewOutfitId,
    petAccessoryId: previewAccessoryId,
    petBedId: previewBedId,
    petMoodShift,
  });

  const activeStats = computeActiveCafeStats(
    displayLayout,
    ownedDecorIds,
    autoBrewLevel,
    petBonus
  );
  const activeBoostDetails = formatDecorStatDetails(activeStats);
  const currentAutoBrew = getAutoBrewTier(autoBrewLevel);
  const nextAutoBrew =
    autoBrewLevel < MAX_AUTO_BREW_LEVEL
      ? getAutoBrewTier(autoBrewLevel + 1)
      : null;
  const moodBonusChips = formatDecorStatChips(PET_MOOD_BONUS);
  const equippedPetSpeciesStats = getPetSpeciesById(activePetId)?.baseStats ?? {};
  const equippedPetOutfitStats = getPetOutfitById(petOutfitId ?? DEFAULT_PET_OUTFIT_ID)?.stats ?? {};
  const equippedPetAccessoryStats =
    getPetAccessoryById(petAccessoryId ?? DEFAULT_PET_ACCESSORY_ID)?.stats ?? {};
  const equippedPetBedStats = getPetBedById(petBedId ?? DEFAULT_PET_BED_ID)?.stats ?? {};
  const combinedPreviewBadge =
    activePreview?.name ??
    activePetSpeciesPreview?.name ??
    activePetItemPreview?.name ??
    activeLovePreview?.name ??
    null;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8 pt-2 flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-amber-200/15 pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-amber-300/80 font-semibold">
            Café Decorator Studio
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF3E6] mt-0.5">
            Design {playerName}&apos;s Coffeehouse
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-amber-200/15 text-sm text-amber-100/90">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="font-mono-num font-bold text-amber-300 text-base">
              {availableStars}
            </span>
            <span className="text-amber-100/70 text-xs">
              available · {totalStarsEarned} earned · {spentStars} placed
            </span>
          </div>

          <div
            data-testid="shop-hearts-balance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-300/35 text-sm text-rose-100"
          >
            <Heart className="w-4 h-4 fill-rose-400 text-rose-300" />
            <span className="font-mono-num font-bold text-rose-200 text-base">
              {satisfactionHearts}
            </span>
            <span className="text-rose-100/75 text-xs font-medium">Hearts</span>
          </div>

          {spentStars > 0 && (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDecor();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Confirm Refund ({spentStars} ★)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-amber-100 text-xs font-medium cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-amber-200/20 hover:border-amber-200/40 bg-white/5 text-amber-100/85 text-xs font-medium cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Refund Stars
              </button>
            )
          )}

          <button
            type="button"
            onClick={onBackToLobby}
            className="min-h-[44px] px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-[#1E120B] text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            Done Decorating
          </button>
        </div>
      </div>

      {/* Main Two-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Live Café Preview + Boosts + Station Upgrades */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <CafeLobbyScene
            layout={displayLayout}
            playerName={playerName}
            activeCategory={shopTab === 'pet' || shopTab === 'love' ? null : shopTab}
            interactive
            onSelectSlot={(slot) => {
              setShopTab(slot);
              setPreviewedItem(null);
              setPreviewedLoveItem(null);
            }}
            previewBadge={combinedPreviewBadge}
            activeStats={activeStats}
            npcSignal={npcSignal}
            activePetId={visualPreviewPetId}
            petOutfitId={previewOutfitId}
            petAccessoryId={previewAccessoryId}
            petBedId={previewBedId}
            petMoodActive={petBonus.petMoodActive}
            petCelebrateSeq={petCelebrateSeq}
            onClickPet={onTriggerPetCheer}
            equippedSatisfactionIds={displayEquippedSatisfactionIds}
          />

          {/* Grouped Scannable Active Café Boosts Summary Bar (Zero % Signs) */}
          <div
            data-testid="active-cafe-boosts"
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#2A1B12]/90 border border-amber-300/20 text-xs"
          >
            <span className="font-semibold text-amber-200 whitespace-nowrap">
              Active Café Boosts
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              {activeBoostDetails.length > 0 ? (
                activeBoostDetails.map((detail) => (
                  <span
                    key={detail.key}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/8 text-amber-100 border border-amber-200/18"
                  >
                    <span>{detail.label}</span>
                    {detail.strength && (
                      <span className="text-[10px] font-semibold text-amber-300/90">
                        · {detail.strength}
                      </span>
                    )}
                  </span>
                ))
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-amber-100/65">
                  Starter Café · Add decor for perks
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/25">
                {autoBrewLevel > 0
                  ? `Auto-Brew: Every ${currentAutoBrew.intervalMoves} moves`
                  : 'Auto-Brew Off'}
              </span>
              {petBonus.petMoodActive && (
                <span
                  data-testid="pet-mood-badge"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/35"
                >
                  <Heart className="w-3 h-3 fill-rose-400 text-rose-300" />
                  Pet Mood Active
                </span>
              )}
            </div>
          </div>

          {/* Furniture Placement Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#241710]/85 border border-amber-200/15">
            <div className="text-xs text-amber-100/80">
              <span className="font-semibold text-amber-200">Seating Placement:</span>{' '}
              Position your tables and chairs anywhere across the floor.
            </div>
            <div className="flex items-center gap-1.5">
              {SEATING_ARRANGEMENTS.map((arr) => {
                const active = layout.seatingArrangement === arr.id;
                return (
                  <button
                    key={arr.id}
                    type="button"
                    onClick={() => onSetArrangement(arr.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-500 text-[#1A110C]'
                        : 'bg-white/5 text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    {arr.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Auto-Brew Station & Barista Abilities Upgrades */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Auto-Brew Station Card */}
            <div className="p-3.5 rounded-xl bg-[#241710]/90 border border-amber-200/15 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
                    <Coffee className="w-3.5 h-3.5" />
                    Auto-Brew Station · Lv {autoBrewLevel}/{MAX_AUTO_BREW_LEVEL}
                  </div>
                  <h3 className="font-display font-bold text-sm text-[#FAF3E6] mt-0.5">
                    {currentAutoBrew.name}
                  </h3>
                  <p className="text-xs text-amber-100/75 mt-0.5 leading-snug">
                    {autoBrewLevel > 0
                      ? currentAutoBrew.description
                      : nextAutoBrew
                        ? nextAutoBrew.description
                        : currentAutoBrew.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/10">
                <span className="text-[11px] text-amber-200/80 font-medium">
                  {nextAutoBrew
                    ? `Next: ${nextAutoBrew.name} (every ${nextAutoBrew.intervalMoves} moves)`
                    : 'Top Coffeehouse Tier'}
                </span>
                {nextAutoBrew ? (
                  <button
                    type="button"
                    disabled={availableStars < nextAutoBrew.starCost}
                    onClick={onPurchaseAutoBrew}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      availableStars >= nextAutoBrew.starCost
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                        : 'bg-white/5 text-amber-100/40 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Upgrade {nextAutoBrew.starCost} ★
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
                    <Check className="w-3.5 h-3.5" />
                    Maxed
                  </span>
                )}
              </div>
            </div>

            {/* Barista Abilities Cards */}
            <div className="p-3.5 rounded-xl bg-[#241710]/90 border border-amber-200/15 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
                  <Zap className="w-3.5 h-3.5" />
                  Barista Abilities
                </div>
                <span className="text-[10px] text-amber-100/60">Fills as you match</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {BARISTA_ABILITIES.map((ability) => {
                  const unlocked = unlockedAbilitySet.has(ability.id);
                  const canAfford = availableStars >= ability.starCost;
                  const paceLabel = formatAbilityChargePace(ability.chargeCost);
                  return (
                    <div
                      key={ability.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-amber-200/10"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#FAF3E6]">
                          <span className="truncate">{ability.name}</span>
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400/12 text-[10px] font-semibold text-amber-200/90">
                            {paceLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-100/70 leading-snug mt-0.5">
                          {ability.description}
                        </div>
                      </div>
                      {unlocked ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                          <Check className="w-3 h-3" />
                          Ready
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseAbility(ability.id)}
                          className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors ${
                            canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                              : 'bg-white/5 text-amber-100/40 cursor-not-allowed'
                          }`}
                        >
                          {ability.starCost} ★
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Categorized Catalog */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Category Tabs (clean wrapping pills so all 6 tabs stay visible without clipping) */}
          <div
            role="tablist"
            aria-label="Shop categories"
            className="flex flex-wrap items-center gap-1.5 pb-1"
          >
            {DECOR_CATEGORIES.map((cat) => {
              const active = shopTab === cat.id;
              const CatIcon =
                cat.id === 'flooring'
                  ? Layers
                  : cat.id === 'espressoBar'
                    ? Coffee
                    : cat.id === 'seating'
                      ? Armchair
                      : Lamp;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setShopTab(cat.id);
                    setPreviewedItem(null);
                    setPreviewedPetSpecies(null);
                    setPreviewedPetItem(null);
                    setPreviewedLoveItem(null);
                  }}
                  className={`relative min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs sm:text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FAF3E6] text-[#1E120B] border-amber-400 shadow-md after:content-[""] after:absolute after:inset-x-3 after:bottom-1 after:border-b-[2.5px] after:border-amber-600'
                      : 'bg-[#251811]/90 text-amber-100/85 border-amber-200/20 hover:border-amber-200/45'
                  }`}
                >
                  <CatIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{TAB_SHORT_LABELS[cat.id]}</span>
                </button>
              );
            })}

            <button
              type="button"
              role="tab"
              aria-selected={shopTab === 'pet'}
              data-testid="shop-tab-pet"
              onClick={() => {
                setShopTab('pet');
                setPreviewedItem(null);
                setPreviewedLoveItem(null);
              }}
              className={`relative min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs sm:text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                shopTab === 'pet'
                  ? 'bg-[#FAF3E6] text-[#1E120B] border-amber-400 shadow-md after:content-[""] after:absolute after:inset-x-3 after:bottom-1 after:border-b-[2.5px] after:border-amber-600'
                  : 'bg-[#251811]/90 text-amber-100/85 border-amber-200/20 hover:border-amber-200/45'
              }`}
            >
              <PawPrint className="w-3.5 h-3.5 shrink-0" />
              <span>Pet</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={shopTab === 'love'}
              data-testid="shop-tab-love"
              onClick={() => {
                setShopTab('love');
                setPreviewedItem(null);
                setPreviewedPetSpecies(null);
                setPreviewedPetItem(null);
              }}
              className={`relative min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs sm:text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                shopTab === 'love'
                  ? 'bg-rose-100 text-[#3B1221] border-rose-400 shadow-md after:content-[""] after:absolute after:inset-x-3 after:bottom-1 after:border-b-[2.5px] after:border-rose-500'
                  : 'bg-[#2E181E]/90 text-rose-100 border-rose-300/30 hover:border-rose-300/60'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 shrink-0 ${shopTab === 'love' ? 'fill-rose-500 text-rose-500' : 'fill-rose-400 text-rose-300'}`} />
              <span>Guest Love</span>
            </button>
          </div>

          {/* Item Cards / Pet Companion Studio / Guest Love Exclusives */}
          {shopTab === 'love' ? (
            <div className="flex flex-col gap-3" data-testid="love-shop-panel">
              <div className="p-3.5 rounded-2xl bg-[#2E181E]/92 border border-rose-300/30 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-200">
                    <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-300" />
                    <span>Guest Love Exclusives</span>
                  </div>
                  <p className="text-xs text-rose-100/80 mt-1 leading-snug">
                    Fulfill customer orders to earn +1 Heart (+2 for Golden Tips). Spent only here—never uses Stars!
                  </p>
                </div>
                <div className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500/20 border border-rose-300/40 text-rose-100 font-mono-num text-sm font-extrabold">
                  <Heart className="w-4 h-4 fill-rose-400 text-rose-300" />
                  <span>{satisfactionHearts} ♥</span>
                </div>
              </div>

              {SATISFACTION_CATALOG.map((item) => {
                const owned = ownedLoveSet.has(item.id);
                const equipped = equippedLoveSet.has(item.id);
                const isPreviewing = previewedLoveItem?.id === item.id;
                const canAfford = satisfactionHearts >= item.cost;

                return (
                  <div
                    key={item.id}
                    data-satisfaction-card={item.id}
                    onMouseEnter={() => setHoveredLoveItem(item)}
                    onMouseLeave={() => setHoveredLoveItem(null)}
                    onClick={() =>
                      setPreviewedLoveItem((cur) => (cur?.id === item.id ? null : item))
                    }
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      equipped
                        ? 'bg-[#2C1C1B] border-emerald-400/60 shadow-lg'
                        : isPreviewing
                          ? 'bg-[#331C22] border-rose-300/80 ring-1 ring-rose-300/50'
                          : 'bg-[#23160F]/90 border-rose-200/18 hover:border-rose-300/45'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl shrink-0 border border-white/15 relative overflow-hidden shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatchPrimary} 0%, ${item.swatchPrimary} 55%, ${item.swatchSecondary} 55%, ${item.swatchSecondary} 100%)`,
                        }}
                      >
                        <span
                          className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full border border-black/30"
                          style={{ backgroundColor: item.swatchAccent }}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#FAF3E6] truncate">
                            {item.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-rose-400/15 border border-rose-300/25 text-[10px] font-bold text-rose-200">
                            {item.placementHint}
                          </span>
                          {owned && !equipped && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-300/15 border border-amber-200/25 text-[10px] font-bold text-amber-200">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-amber-100/70 leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      {equipped ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewedLoveItem(null);
                            onSelectSatisfactionItem?.(item.id);
                          }}
                          aria-label={`Remove ${item.name}`}
                          className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Placed
                        </button>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewedLoveItem(null);
                            onSelectSatisfactionItem?.(item.id);
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-full bg-[#FAF3E6] hover:bg-rose-100 text-[#2B121B] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                        >
                          Place
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setPreviewedLoveItem(null);
                            onSelectSatisfactionItem?.(item.id);
                          }}
                          className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'bg-rose-400 hover:bg-rose-300 text-[#290D16] cursor-pointer'
                              : 'bg-white/5 text-rose-100/40 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? (
                            <Heart className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span className="font-mono-num">Unlock {item.cost} ♥</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : shopTab === 'pet' ? (
            <div className="flex flex-col gap-4" data-testid="pet-shop-panel">
              {/* Pet Treat / Cheer Card */}
              <div className="p-3.5 rounded-xl bg-[#2A1A12]/95 border border-rose-300/25 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-200">
                    <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-300" />
                    <span>Next-Shift Mood Boost</span>
                  </div>
                  <p className="text-xs text-amber-100/75 mt-1">
                    {activePetId
                      ? 'Give your companion a treat before your next shift for a cheerful boost.'
                      : 'Adopt a companion below to unlock Pet Treat / Cheer.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                    {moodBonusChips.map((chip) => (
                      <span
                        key={chip}
                        className="px-1.5 py-0.5 rounded bg-rose-400/15 border border-rose-300/25 text-[10px] font-mono-num font-bold text-rose-200"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="pet-cheer-button"
                  disabled={!activePetId}
                  onClick={() => onTriggerPetCheer?.()}
                  className={`min-h-[44px] shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    activePetId
                      ? (petMoodShift ?? 0) > 0
                        ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                        : 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                      : 'bg-white/5 text-amber-100/40 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  {(petMoodShift ?? 0) > 0 ? 'Mood Ready!' : 'Pet Treat / Cheer'}
                </button>
              </div>

              {/* Species Selector */}
              <div className="flex flex-col gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-200/80">
                  Companion Species (1st Free · Extras {EXTRA_PET_STAR_COST} ★)
                </div>
                {PET_SPECIES.map((sp) => {
                  const owned = ownedPetSet.has(sp.id);
                  const equipped = activePetId === sp.id;
                  const unlockCost = getPetSpeciesUnlockCost(ownedPetIds, sp.id);
                  const canAfford = availableStars >= unlockCost;
                  const isPreviewing = previewedPetSpecies?.id === sp.id;
                  const statDetails = formatDecorStatDetails(sp.baseStats);
                  const comparison = !equipped
                    ? formatUpgradeComparison(sp.baseStats, equippedPetSpeciesStats)
                    : null;

                  return (
                    <div
                      key={sp.id}
                      onMouseEnter={() => setHoveredPetSpecies(sp)}
                      onMouseLeave={() => setHoveredPetSpecies(null)}
                      onClick={() =>
                        setPreviewedPetSpecies((cur) => (cur?.id === sp.id ? null : sp))
                      }
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        equipped
                          ? 'bg-[#312015] border-amber-400/70 shadow-lg'
                          : isPreviewing
                            ? 'bg-[#2E1E14] border-amber-300/85 ring-1 ring-amber-300/50'
                            : 'bg-[#23160F]/90 border-amber-200/15 hover:border-amber-200/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-black/30"
                            style={{ backgroundColor: sp.accentHex }}
                          />
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#FAF3E6] leading-snug">
                            {sp.name}
                          </h3>
                          {unlockCost === 0 && !owned && (
                            <span className="text-[11px] text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                              First Pet Free
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-amber-100/65 leading-snug mt-0.5">
                          {sp.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          {statDetails.map((detail) => (
                            <span
                              key={detail.key}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-bold text-amber-200"
                            >
                              <span>{detail.label}</span>
                              {detail.strength && (
                                <span className="text-amber-300/85 font-semibold">
                                  · {detail.strength}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                        {comparison && (
                          <div
                            className={`mt-1.5 text-[11px] font-semibold leading-snug ${
                              comparison.isUpgrade ? 'text-emerald-300' : 'text-amber-200/75'
                            }`}
                          >
                            {comparison.summary}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        {equipped ? (
                          <span className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
                            <Check className="w-3.5 h-3.5" />
                            Active
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewedPetSpecies(null);
                              onSelectPetSpecies?.(sp.id);
                            }}
                            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FAF3E6] hover:bg-amber-200 text-[#1F120A] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                          >
                            Equip
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              setPreviewedPetSpecies(null);
                              onSelectPetSpecies?.(sp.id);
                            }}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                                : 'bg-white/5 text-amber-100/40 border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? (
                              <Sparkles className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            <span>{unlockCost === 0 ? 'Adopt Free' : `${unlockCost} ★`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pet Cosmetics Sub-sections: Outfits, Accessories, Café Beds */}
              {(
                [
                  {
                    title: 'Outfits',
                    items: PET_OUTFITS,
                    equippedId: petOutfitId ?? DEFAULT_PET_OUTFIT_ID,
                    equippedStats: equippedPetOutfitStats,
                  },
                  {
                    title: 'Accessories',
                    items: PET_ACCESSORIES,
                    equippedId: petAccessoryId ?? DEFAULT_PET_ACCESSORY_ID,
                    equippedStats: equippedPetAccessoryStats,
                  },
                  {
                    title: 'Café Beds',
                    items: PET_BEDS,
                    equippedId: petBedId ?? DEFAULT_PET_BED_ID,
                    equippedStats: equippedPetBedStats,
                  },
                ] as const
              ).map((section) => (
                <div key={section.title} className="flex flex-col gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-200/80">
                    {section.title}
                  </div>
                  {section.items.map((item) => {
                    const owned = item.cost === 0 || ownedPetSet.has(item.id);
                    const equipped = section.equippedId === item.id;
                    const canAfford = availableStars >= item.cost;
                    const isPreviewing = previewedPetItem?.id === item.id;
                    const statDetails = formatDecorStatDetails(item.stats);
                    const comparison = !equipped
                      ? formatUpgradeComparison(item.stats, section.equippedStats)
                      : null;

                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setHoveredPetItem(item)}
                        onMouseLeave={() => setHoveredPetItem(null)}
                        onClick={() =>
                          setPreviewedPetItem((cur) => (cur?.id === item.id ? null : item))
                        }
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          equipped
                            ? 'bg-[#312015] border-amber-400/70 shadow-lg'
                            : isPreviewing
                              ? 'bg-[#2E1E14] border-amber-300/85 ring-1 ring-amber-300/50'
                              : 'bg-[#23160F]/90 border-amber-200/15 hover:border-amber-200/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-sm text-[#FAF3E6] truncate">
                            {item.name}
                          </h3>
                          <p className="text-xs text-amber-100/65 leading-snug mt-0.5">
                            {item.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-1 mt-1.5">
                            {statDetails.length > 0 ? (
                              statDetails.map((detail) => (
                                <span
                                  key={detail.key}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-bold text-amber-200"
                                >
                                  <span>{detail.label}</span>
                                  {detail.strength && (
                                    <span className="text-amber-300/85 font-semibold">
                                      · {detail.strength}
                                    </span>
                                  )}
                                </span>
                              ))
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-amber-100/55">
                                Cozy Look
                              </span>
                            )}
                          </div>
                          {comparison && (
                            <div
                              className={`mt-1 text-[11px] font-semibold leading-snug ${
                                comparison.isUpgrade ? 'text-emerald-300' : 'text-amber-200/75'
                              }`}
                            >
                              {comparison.summary}
                            </div>
                          )}
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewedPetItem(null);
                                onSelectPetItem?.(item.id);
                              }}
                              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FAF3E6] hover:bg-amber-200 text-[#1F120A] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Equip
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => {
                                setPreviewedPetItem(null);
                                onSelectPetItem?.(item.id);
                              }}
                              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                                canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                                  : 'bg-white/5 text-amber-100/40 border border-white/10 cursor-not-allowed'
                              }`}
                            >
                              {canAfford ? (
                                <Sparkles className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              <span className="font-mono-num">{item.cost} ★</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item) => {
                const owned = ownedSet.has(item.id);
                const equipped = layout[item.category] === item.id;
                const isPreviewing = previewedItem?.id === item.id;
                const canAfford = availableStars >= item.cost;
                const itemStats = getDecorStats(item.id);
                const equippedSlotStats = getDecorStats(layout[item.category]);
                const statDetails = formatDecorStatDetails(itemStats);
                const comparison = !equipped
                  ? formatUpgradeComparison(itemStats, equippedSlotStats)
                  : null;

                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredItem(item)}
                    onMouseLeave={() => setHoveredItem(null)}
                    onClick={() =>
                      setPreviewedItem((cur) => (cur?.id === item.id ? null : item))
                    }
                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      equipped
                        ? 'bg-[#312015] border-amber-400/70 shadow-lg'
                        : isPreviewing
                          ? 'bg-[#2E1E14] border-amber-300/85 ring-1 ring-amber-300/50'
                          : 'bg-[#23160F]/90 border-amber-200/15 hover:border-amber-200/40'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Material / Palette Swatch */}
                      <div
                        className="w-12 h-12 rounded-xl shrink-0 border border-white/15 relative overflow-hidden shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatchPrimary} 0%, ${item.swatchPrimary} 55%, ${item.swatchSecondary} 55%, ${item.swatchSecondary} 100%)`,
                        }}
                      >
                        <span
                          className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full border border-black/30"
                          style={{ backgroundColor: item.swatchAccent }}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#FAF3E6] truncate">
                            {item.name}
                          </h3>
                          {item.cost === 0 && (
                            <span className="text-[11px] text-amber-200/60 font-medium">
                              Starter
                            </span>
                          )}
                          {isPreviewing && !equipped && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 font-semibold">
                              Previewing
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-amber-100/65 leading-snug mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          {statDetails.length > 0 ? (
                            statDetails.map((detail) => (
                              <span
                                key={detail.key}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-bold text-amber-200"
                              >
                                <span>{detail.label}</span>
                                {detail.strength && (
                                  <span className="text-amber-300/85 font-semibold">
                                    · {detail.strength}
                                  </span>
                                )}
                              </span>
                            ))
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-amber-100/55">
                              Starter Style
                            </span>
                          )}
                        </div>
                        {comparison && (
                          <div
                            className={`mt-1 text-[11px] font-semibold leading-snug ${
                              comparison.isUpgrade ? 'text-emerald-300' : 'text-amber-200/75'
                            }`}
                          >
                            {comparison.summary}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      {equipped ? (
                        <span className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
                          <Check className="w-3.5 h-3.5" />
                          Placed
                        </span>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewedItem(null);
                            onEquip(item.id);
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FAF3E6] hover:bg-amber-200 text-[#1F120A] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                        >
                          Place
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setPreviewedItem(null);
                            onPurchase(item.id);
                          }}
                          className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-[#1A110C] cursor-pointer'
                              : 'bg-white/5 text-amber-100/40 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? (
                            <Sparkles className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span className="font-mono-num">{item.cost} ★</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
