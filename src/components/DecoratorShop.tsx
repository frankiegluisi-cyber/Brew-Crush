import { useState } from 'react';
import { Check, Coffee, Heart, Lock, PawPrint, RotateCcw, Sparkles, Star, Zap } from 'lucide-react';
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
  PET_ACCESSORIES,
  PET_BEDS,
  PET_OUTFITS,
  PET_SPECIES,
  type PetId,
  type PetItem,
  type PetSpecies,
} from '../data/petCatalog';
import {
  BARISTA_ABILITIES,
  computeActiveCafeStats,
  formatDecorStatChips,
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
  initialCategory?: DecorCategory | 'pet';
  ownedPetIds?: string[];
  activePetId?: PetId | null;
  petOutfitId?: string | null;
  petAccessoryId?: string | null;
  petBedId?: string | null;
  petMoodShift?: number;
  petCelebrateSeq?: number;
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
  const [shopTab, setShopTab] = useState<DecorCategory | 'pet'>(initialCategory);
  const [hoveredItem, setHoveredItem] = useState<DecorItem | null>(null);
  const [previewedItem, setPreviewedItem] = useState<DecorItem | null>(null);
  const [hoveredPetSpecies, setHoveredPetSpecies] = useState<PetSpecies | null>(null);
  const [previewedPetSpecies, setPreviewedPetSpecies] = useState<PetSpecies | null>(null);
  const [hoveredPetItem, setHoveredPetItem] = useState<PetItem | null>(null);
  const [previewedPetItem, setPreviewedPetItem] = useState<PetItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const items = shopTab === 'pet' ? [] : getDecorByCategory(shopTab);
  const ownedSet = new Set(ownedDecorIds);
  const ownedPetSet = new Set(ownedPetIds);
  const unlockedAbilitySet = new Set(unlockedAbilityIds);
  const activePreview = hoveredItem ?? previewedItem;
  const activePetSpeciesPreview = hoveredPetSpecies ?? previewedPetSpecies;
  const activePetItemPreview = hoveredPetItem ?? previewedPetItem;

  // Live preview layout when hovering or tapping any item in the shop
  const displayLayout: CafeLayout = activePreview
    ? { ...layout, [activePreview.category]: activePreview.id }
    : layout;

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
  const currentAutoBrew = getAutoBrewTier(autoBrewLevel);
  const nextAutoBrew =
    autoBrewLevel < MAX_AUTO_BREW_LEVEL
      ? getAutoBrewTier(autoBrewLevel + 1)
      : null;
  const moodBonusChips = formatDecorStatChips(PET_MOOD_BONUS);
  const combinedPreviewBadge =
    activePreview?.name ??
    activePetSpeciesPreview?.name ??
    activePetItemPreview?.name ??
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

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-amber-100/90">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="font-mono-num font-bold text-amber-300 text-base">
              {availableStars}
            </span>
            <span className="text-amber-100/70">
              available · {totalStarsEarned} earned · {spentStars} placed
            </span>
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
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Confirm Refund ({spentStars} ★)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-amber-100 text-xs font-medium cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200/20 hover:border-amber-200/40 bg-white/5 text-amber-100/85 text-xs font-medium cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Refund Stars
              </button>
            )
          )}

          <button
            type="button"
            onClick={onBackToLobby}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1E120B] text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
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
            activeCategory={shopTab === 'pet' ? null : shopTab}
            interactive
            onSelectSlot={(slot) => {
              setShopTab(slot);
              setPreviewedItem(null);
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
          />

          {/* Compact 1-Line Active Café Boosts Summary Bar */}
          <div
            data-testid="active-cafe-boosts"
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#2A1B12]/90 border border-amber-300/20 text-xs"
          >
            <span className="font-semibold text-amber-200 whitespace-nowrap">
              Active Café Boosts:
            </span>
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-amber-200">
                +{activeStats.scoreBonusPct}% Score
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-emerald-300">
                +{activeStats.tipBonusPct}% Tips
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-sky-300">
                +{activeStats.brewChargePct}% Brew
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-rose-200">
                +{activeStats.patienceBonusSec}s Patience
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-amber-300">
                +{activeStats.bonusMoves} Move{activeStats.bonusMoves === 1 ? '' : 's'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-200 border border-amber-400/25">
                Auto-Brew Lv {autoBrewLevel}
              </span>
              {petBonus.petMoodActive && (
                <span
                  data-testid="pet-mood-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-200 border border-rose-400/35"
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
                  <p className="text-xs text-amber-100/70 mt-0.5 leading-snug">
                    {nextAutoBrew ? nextAutoBrew.description : currentAutoBrew.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/10">
                <span className="text-[11px] font-mono-num text-amber-200/75">
                  {nextAutoBrew
                    ? `Next: Lv ${nextAutoBrew.level} · ${nextAutoBrew.intervalMoves} moves`
                    : 'Max Tier Active'}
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
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" />
                Barista Abilities
              </div>
              <div className="flex flex-col gap-1.5">
                {BARISTA_ABILITIES.map((ability) => {
                  const unlocked = unlockedAbilitySet.has(ability.id);
                  const canAfford = availableStars >= ability.starCost;
                  return (
                    <div
                      key={ability.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-amber-200/10"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#FAF3E6] truncate">
                          {ability.name}{' '}
                          <span className="font-mono-num text-[10px] text-amber-300/80">
                            ({ability.chargeCost}⚡)
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-100/65 truncate">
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
          {/* Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
            {DECOR_CATEGORIES.map((cat) => {
              const active = shopTab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setShopTab(cat.id);
                    setPreviewedItem(null);
                    setPreviewedPetSpecies(null);
                    setPreviewedPetItem(null);
                  }}
                  className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FAF3E6] text-[#1E120B] border-amber-300 shadow-md'
                      : 'bg-[#251811]/85 text-amber-100/85 border-amber-200/15 hover:border-amber-200/35'
                  }`}
                >
                  <div className="text-sm font-bold leading-tight">{cat.label}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-[#5C4435]' : 'text-amber-100/55'
                    }`}
                  >
                    {cat.slotHint}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              data-testid="shop-tab-pet"
              onClick={() => {
                setShopTab('pet');
                setPreviewedItem(null);
              }}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer col-span-2 sm:col-span-1 lg:col-span-2 ${
                shopTab === 'pet'
                  ? 'bg-[#FAF3E6] text-[#1E120B] border-amber-300 shadow-md'
                  : 'bg-[#251811]/85 text-amber-100/85 border-amber-200/15 hover:border-amber-200/35'
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-bold leading-tight">
                <PawPrint className="w-4 h-4 shrink-0" />
                <span>Café Pet</span>
              </div>
              <div
                className={`text-[11px] mt-0.5 ${
                  shopTab === 'pet' ? 'text-[#5C4435]' : 'text-amber-100/55'
                }`}
              >
                Companion, Outfits &amp; Beds
              </div>
            </button>
          </div>

          {/* Item Cards / Pet Companion Studio */}
          {shopTab === 'pet' ? (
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
                  const statChips = formatDecorStatChips(sp.baseStats);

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
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-black/30"
                            style={{ backgroundColor: sp.accentHex }}
                          />
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#FAF3E6] truncate">
                            {sp.name}
                          </h3>
                          {unlockCost === 0 && !owned && (
                            <span className="text-[11px] text-emerald-300 font-semibold">
                              First Pet Free
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-amber-100/65 leading-snug mt-0.5">
                          {sp.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          {statChips.map((chip) => (
                            <span
                              key={chip}
                              className="px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-mono-num font-bold text-amber-200"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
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
                  { title: 'Outfits', items: PET_OUTFITS, equippedId: petOutfitId ?? DEFAULT_PET_OUTFIT_ID },
                  { title: 'Accessories', items: PET_ACCESSORIES, equippedId: petAccessoryId ?? DEFAULT_PET_ACCESSORY_ID },
                  { title: 'Café Beds', items: PET_BEDS, equippedId: petBedId ?? DEFAULT_PET_BED_ID },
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
                    const statChips = formatDecorStatChips(item.stats);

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
                            {statChips.length > 0 ? (
                              statChips.map((chip) => (
                                <span
                                  key={chip}
                                  className="px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-mono-num font-bold text-amber-200"
                                >
                                  {chip}
                                </span>
                              ))
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-amber-100/55">
                                Baseline Style
                              </span>
                            )}
                          </div>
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
                const statChips = formatDecorStatChips(getDecorStats(item.id));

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
                          {statChips.length > 0 ? (
                            statChips.map((chip) => (
                              <span
                                key={chip}
                                className="px-1.5 py-0.5 rounded bg-amber-400/12 border border-amber-300/25 text-[10px] font-mono-num font-bold text-amber-200"
                              >
                                {chip}
                              </span>
                            ))
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-amber-100/55">
                              Baseline Style
                            </span>
                          )}
                        </div>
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
