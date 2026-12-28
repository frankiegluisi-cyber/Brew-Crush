import { useState } from 'react';
import { Check, Lock, RotateCcw, Sparkles, Star } from 'lucide-react';
import {
  DECOR_CATEGORIES,
  getDecorByCategory,
  SEATING_ARRANGEMENTS,
} from '../data/decorCatalog';
import type {
  CafeLayout,
  DecorCategory,
  DecorItem,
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
  initialCategory?: DecorCategory;
  onPurchase: (decorId: string) => void;
  onEquip: (decorId: string) => void;
  onSetArrangement: (arrangement: SeatingArrangement) => void;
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
  initialCategory = 'espressoBar',
  onPurchase,
  onEquip,
  onSetArrangement,
  onResetDecor,
  onBackToLobby,
}: DecoratorShopProps) {
  const [category, setCategory] = useState<DecorCategory>(initialCategory);
  const [hoveredItem, setHoveredItem] = useState<DecorItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const items = getDecorByCategory(category);
  const ownedSet = new Set(ownedDecorIds);

  // Live preview layout when hovering any item in the shop
  const displayLayout: CafeLayout = hoveredItem
    ? { ...layout, [hoveredItem.category]: hoveredItem.id }
    : layout;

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
        {/* Left: Interactive Live Café Preview */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <CafeLobbyScene
            layout={displayLayout}
            playerName={playerName}
            activeCategory={category}
            interactive
            onSelectSlot={(slot) => setCategory(slot)}
            previewBadge={hoveredItem ? hoveredItem.name : null}
          />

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
        </div>

        {/* Right: Categorized Catalog */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
            {DECOR_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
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
          </div>

          {/* Item Cards */}
          <div className="flex flex-col gap-3">
            {items.map((item) => {
              const owned = ownedSet.has(item.id);
              const equipped = layout[item.category] === item.id;
              const canAfford = availableStars >= item.cost;

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setHoveredItem(item)}
                  onMouseLeave={() => setHoveredItem(null)}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    equipped
                      ? 'bg-[#312015] border-amber-400/70 shadow-lg'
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
                      </div>
                      <p className="text-xs text-amber-100/65 leading-snug mt-0.5 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="shrink-0">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
                        <Check className="w-3.5 h-3.5" />
                        Placed
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => onEquip(item.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#FAF3E6] hover:bg-amber-200 text-[#1F120A] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Place
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onPurchase(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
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
        </div>
      </div>
    </div>
  );
}
