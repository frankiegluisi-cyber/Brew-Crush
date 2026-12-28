import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { SoundEngine } from '../audio/SoundEngine';
import {
  DRINK_TYPES,
  DRINKS,
  GOLDEN_BEAN_DATA_URI,
  ICE_ICON_DATA_URI,
} from '../data/drinks';
import { getDrinkMetaForLevel } from '../data/drinkSets';
import {
  BARISTA_ABILITIES,
  computeBrewChargeGain,
  getAutoBrewTier,
  MAX_BREW_CHARGE,
  shouldTriggerAutoBrew,
  type BaristaAbilityId,
  type DecorStats,
} from '../game/decorStats';
import {
  cellKey,
  evalQuadBezier,
  findMatchClusters,
  GRID_SIZE,
  rankValidMoves,
} from '../game/matchHelpers';
import type {
  BoardFSMState,
  DrinkType,
  LevelConfig,
  LiveHudState,
  SpecialType,
  TargetKey,
  Tile,
} from '../types/game';

const IDLE_HINT_MS = 4200;

interface MatchBoardProps {
  level: LevelConfig;
  runKey: number;
  sound: SoundEngine;
  onHudChange: (hud: LiveHudState) => void;
  onMatchReaction?: (reaction: {
    intensity: number;
    color: string;
    comboCount: number;
  }) => void;
  onTargetArrive?: (target: TargetKey) => void;
  onDrinksMatched?: (counts: Partial<Record<DrinkType, number>>) => void;
  customerBonus?: { seq: number; score: number; moves: number } | null;
  cafeStats?: DecorStats;
  autoBrewLevel?: number;
  unlockedAbilityIds?: string[];
  onAutoBrewPour?: (info: {
    cupsPoured: number;
    zappedIce: boolean;
    drink?: DrinkType;
  }) => void;
  onGoldenTipActivated?: (active: boolean) => void;
  petScoreBonusPct?: number;
  onLevelFinish: (result: {
    won: boolean;
    score: number;
    stars: number;
    movesRemaining: number;
    bonusPoints: number;
    decorBonusPoints?: number;
    autoBrewBonusPoints?: number;
    petBonusPoints?: number;
    bonusMovesGranted?: number;
  }) => void;
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'droplet' | 'sparkle' | 'steam';
}

interface FxBeam {
  orientation: 'h' | 'v';
  index: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FxShockwave {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  doubleRing?: boolean;
}

interface FxFlash {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FxLightning {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface FxFloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface FlyingObjective {
  target: TargetKey;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  elapsed: number;
  duration: number;
  color: string;
  img: HTMLImageElement | null;
  isCustomerSparkle?: boolean;
}

function randomDrink(exclude?: Set<DrinkType>): DrinkType {
  const pool = exclude
    ? DRINK_TYPES.filter((t) => !exclude.has(t))
    : DRINK_TYPES;
  return pool[Math.floor(Math.random() * pool.length)] ?? DRINK_TYPES[0];
}

function cloneTargets(
  t: Partial<Record<TargetKey, number>>
): Partial<Record<TargetKey, number>> {
  return { ...t };
}

export function MatchBoard({
  level,
  runKey,
  sound,
  onHudChange,
  onMatchReaction,
  onTargetArrive,
  onDrinksMatched,
  customerBonus = null,
  cafeStats,
  autoBrewLevel = 0,
  unlockedAbilityIds = [],
  onAutoBrewPour,
  onGoldenTipActivated,
  petScoreBonusPct = 0,
  onLevelFinish,
}: MatchBoardProps) {
  const trayRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const gridRef = useRef<Array<Array<Tile | null>>>([]);
  const nextIdRef = useRef(1);
  const fsmRef = useRef<BoardFSMState>('IDLE');
  const runTokenRef = useRef(0);

  const scoreRef = useRef(0);
  const movesRef = useRef(level.moves + (cafeStats?.bonusMoves ?? 0));
  const targetsRef = useRef<Partial<Record<TargetKey, number>>>({});
  const bumpSeqRef = useRef(0);
  const lastBumpedRef = useRef<TargetKey | null>(null);
  const comboRef = useRef(0);

  const cafeStatsRef = useRef(cafeStats);
  cafeStatsRef.current = cafeStats;
  const petScoreBonusPctRef = useRef(petScoreBonusPct);
  petScoreBonusPctRef.current = petScoreBonusPct;
  const autoBrewLevelRef = useRef(autoBrewLevel);
  autoBrewLevelRef.current = autoBrewLevel;
  const onAutoBrewPourRef = useRef(onAutoBrewPour);
  onAutoBrewPourRef.current = onAutoBrewPour;
  const onGoldenTipActivatedRef = useRef(onGoldenTipActivated);
  onGoldenTipActivatedRef.current = onGoldenTipActivated;

  const decorBonusPointsRef = useRef(0);
  const autoBrewBonusPointsRef = useRef(0);
  const petBonusPointsRef = useRef(0);
  const bonusMovesGrantedRef = useRef(cafeStats?.bonusMoves ?? 0);
  const iceHpRef = useRef<Map<string, number>>(new Map());
  const coffeeSpillRef = useRef<Set<string>>(new Set());
  const [coffeeSpills, setCoffeeSpills] = useState<string[]>([]);

  const autoBrewMovesRef = useRef(0);
  const pendingMoveForAutoBrewRef = useRef(false);
  const brewChargeRef = useRef(0);
  const [brewCharge, setBrewCharge] = useState(0);
  const goldenTipArmedRef = useRef(false);
  const [goldenTipArmed, setGoldenTipArmed] = useState(false);

  const dragRef = useRef<{
    row: number;
    col: number;
    startX: number;
    startY: number;
    pointerId: number;
    swiped: boolean;
  } | null>(null);

  const hintTimerRef = useRef<number | null>(null);
  const trackedTimersRef = useRef<Set<number>>(new Set());
  const shakeTraumaRef = useRef(0);
  const reducedMotionRef = useRef(false);

  // Cached HTMLImageElement sprites for flying objective particles
  const iconImagesRef = useRef<Partial<Record<TargetKey, HTMLImageElement>>>({});

  // Callback refs to keep RAF & async flows fresh without restarting effects
  const onMatchReactionRef = useRef(onMatchReaction);
  onMatchReactionRef.current = onMatchReaction;
  const onTargetArriveRef = useRef(onTargetArrive);
  onTargetArriveRef.current = onTargetArrive;
  const onDrinksMatchedRef = useRef(onDrinksMatched);
  onDrinksMatchedRef.current = onDrinksMatched;

  // FX arrays (all durations stored in seconds for refresh-rate-independent dt!)
  const fxParticlesRef = useRef<FxParticle[]>([]);
  const fxBeamsRef = useRef<FxBeam[]>([]);
  const fxShockwavesRef = useRef<FxShockwave[]>([]);
  const fxFlashesRef = useRef<FxFlash[]>([]);
  const fxLightningsRef = useRef<FxLightning[]>([]);
  const fxTextsRef = useRef<FxFloatText[]>([]);
  const flyingRef = useRef<FlyingObjective[]>([]);

  // React render state
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(
    null
  );
  const [dragVisual, setDragVisual] = useState<{
    r: number;
    c: number;
    dx: number;
    dy: number;
  } | null>(null);
  const [hintCells, setHintCells] = useState<Array<{ r: number; c: number }>>([]);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [comboBanner, setComboBanner] = useState<{ id: number; text: string; color: string } | null>(null);
  const comboBannerSeqRef = useRef(0);
  const [feverLevel, setFeverLevel] = useState<0 | 1 | 2 | 3>(0);
  const [transitionMode, setTransitionMode] = useState<'swap' | 'bounce' | 'fall' | 'instant'>('swap');

  const isStale = (token: number) => token !== runTokenRef.current;

  const scheduleTrackedTimeout = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      trackedTimersRef.current.delete(id);
      fn();
    }, ms);
    trackedTimersRef.current.add(id);
    return id;
  }, []);

  const clearAllTrackedTimers = useCallback(() => {
    trackedTimersRef.current.forEach((id) => window.clearTimeout(id));
    trackedTimersRef.current.clear();
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        scheduleTrackedTimeout(resolve, ms);
      }),
    [scheduleTrackedTimeout]
  );

  // Preload cached data-URI images for flying objective canvas particles
  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const keys: TargetKey[] = [...DRINK_TYPES, 'ice'];
    keys.forEach((k) => {
      const img = new Image();
      img.src =
        k === 'ice'
          ? ICE_ICON_DATA_URI
          : getDrinkMetaForLevel(level.id, k, level.drinkSet).dataUri;
      iconImagesRef.current[k] = img;
    });
  }, [level.id, level.drinkSet]);

  const syncTiles = useCallback(() => {
    const list: Tile[] = [];
    const g = gridRef.current;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = g[r]?.[c];
        if (t) list.push({ ...t });
      }
    }
    setTiles(list);
  }, []);

  const emitHud = useCallback(() => {
    onHudChange({
      movesLeft: movesRef.current,
      score: scoreRef.current,
      targetsCollected: cloneTargets(targetsRef.current),
      lastBumpedTarget: lastBumpedRef.current,
      bumpSeq: bumpSeqRef.current,
      fsmState: fsmRef.current,
      comboCount: comboRef.current,
    });
  }, [onHudChange]);

  const [isBoardIdle, setIsBoardIdle] = useState(true);

  const setFsm = useCallback(
    (next: BoardFSMState) => {
      fsmRef.current = next;
      setIsBoardIdle(next === 'IDLE');
      if (next === 'BONUS_RUSH') {
        setFeverLevel(3);
      } else if (next === 'IDLE' || next === 'LEVEL_END') {
        setFeverLevel(0);
      }
      emitHud();
    },
    [emitHud]
  );

  const showComboBanner = useCallback(
    (text: string, color = '#FFE494') => {
      const id = ++comboBannerSeqRef.current;
      setComboBanner({ id, text, color });
      scheduleTrackedTimeout(() => {
        setComboBanner((cur) => (cur && cur.id === id ? null : cur));
      }, 1050);
    },
    [scheduleTrackedTimeout]
  );

  const addShake = useCallback((amount: number) => {
    if (reducedMotionRef.current) return;
    shakeTraumaRef.current = Math.min(1, shakeTraumaRef.current + amount);
  }, []);

  // ==================== BOARD FX CANVAS + FLYING OBJECTIVES LOOP (CLAMPED DT) ====================
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    const flyCanvas = flyCanvasRef.current;
    const container = boardRef.current;
    if (!canvas || !flyCanvas || !container) return;
    const ctx = canvas.getContext('2d');
    const flyCtx = flyCanvas.getContext('2d');
    if (!ctx || !flyCtx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let rafId = 0;

    const resize = () => {
      if (!container) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      vw = window.innerWidth;
      vh = window.innerHeight;
      flyCanvas.width = Math.max(1, Math.floor(vw * dpr));
      flyCanvas.height = Math.max(1, Math.floor(vh * dpr));
      flyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    let fxDirty = false;
    let flyDirty = false;

    const renderFx = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const step60 = dt * 60;

      // Damped micro screen-shake directly on tray DOM node (zero React re-renders!)
      if (trayRef.current) {
        if (shakeTraumaRef.current > 0.005 && !reducedMotionRef.current) {
          const mag = shakeTraumaRef.current * shakeTraumaRef.current * 5.2;
          const sx = (Math.random() * 2 - 1) * mag;
          const sy = (Math.random() * 2 - 1) * mag;
          trayRef.current.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`;
          shakeTraumaRef.current = Math.max(0, shakeTraumaRef.current - dt * 3.4);
        } else {
          shakeTraumaRef.current = 0;
          if (trayRef.current.style.transform) {
            trayRef.current.style.transform = '';
          }
        }
      }

      const flashes = fxFlashesRef.current;
      const beams = fxBeamsRef.current;
      const waves = fxShockwavesRef.current;
      const bolts = fxLightningsRef.current;
      const parts = fxParticlesRef.current;
      const texts = fxTextsRef.current;
      const hasBoardFx =
        flashes.length > 0 ||
        beams.length > 0 ||
        waves.length > 0 ||
        bolts.length > 0 ||
        parts.length > 0 ||
        texts.length > 0;

      if (hasBoardFx || fxDirty) {
        ctx.clearRect(0, 0, width, height);
        fxDirty = hasBoardFx;
      }

      if (hasBoardFx) {
        const cellW = width / GRID_SIZE;
        const cellH = height / GRID_SIZE;

        // 1. Vivid radial espresso-bar accent flashes
        for (let i = flashes.length - 1; i >= 0; i--) {
          const f = flashes[i]!;
          f.life -= dt;
          if (f.life <= 0) {
            flashes.splice(i, 1);
            continue;
          }
          const t = f.life / f.maxLife;
          const cx = f.x * width;
          const cy = f.y * height;
          const rad = f.radius * width * (1.25 - t * 0.35);
          ctx.save();
          ctx.globalAlpha = t * 0.55;
          const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          rg.addColorStop(0, '#FFF8DF');
          rg.addColorStop(0.4, f.color);
          rg.addColorStop(1, 'rgba(255, 210, 120, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Line Blaster beams
        for (let i = beams.length - 1; i >= 0; i--) {
          const b = beams[i]!;
          b.life -= dt;
          if (b.life <= 0) {
            beams.splice(i, 1);
            continue;
          }
          const t = b.life / b.maxLife;
          ctx.save();
          ctx.globalAlpha = t;
          const thick = cellW * (0.3 + (1 - t) * 0.48);
          if (b.orientation === 'h') {
            const cy = (b.index + 0.5) * cellH;
            const grad = ctx.createLinearGradient(0, cy - thick, 0, cy + thick);
            grad.addColorStop(0, 'rgba(255,245,205,0)');
            grad.addColorStop(0.5, b.color);
            grad.addColorStop(1, 'rgba(255,245,205,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, cy - thick, width, thick * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, cy - thick * 0.24, width, thick * 0.48);
          } else {
            const cx = (b.index + 0.5) * cellW;
            const grad = ctx.createLinearGradient(cx - thick, 0, cx + thick, 0);
            grad.addColorStop(0, 'rgba(255,245,205,0)');
            grad.addColorStop(0.5, b.color);
            grad.addColorStop(1, 'rgba(255,245,205,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(cx - thick, 0, thick * 2, height);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx - thick * 0.24, 0, thick * 0.48, height);
          }
          ctx.restore();
        }

        // 3. Radiant double-ring combo shockwaves
        for (let i = waves.length - 1; i >= 0; i--) {
          const w = waves[i]!;
          w.life -= dt;
          if (w.life <= 0) {
            waves.splice(i, 1);
            continue;
          }
          const progress = 1 - w.life / w.maxLife;
          const eased = 1 - Math.pow(1 - progress, 2.2);
          const radius = w.maxRadius * eased;
          const cx = w.x * width;
          const cy = w.y * height;

          ctx.save();
          ctx.globalAlpha = (1 - progress) * 0.92;
          ctx.strokeStyle = w.color;
          ctx.lineWidth = 6 * (1 - progress) + 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * width, 0, Math.PI * 2);
          ctx.stroke();

          if (w.doubleRing) {
            const innerR = Math.max(0.01, radius * 0.68) * width;
            ctx.globalAlpha = (1 - progress) * 0.85;
            ctx.strokeStyle = '#FFF7D6';
            ctx.lineWidth = 3.5 * (1 - progress) + 1;
            ctx.beginPath();
            ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 4. Golden lightning bolts
        for (let i = bolts.length - 1; i >= 0; i--) {
          const l = bolts[i]!;
          l.life -= dt;
          if (l.life <= 0) {
            bolts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = l.life / l.maxLife;
          ctx.strokeStyle = '#FFE484';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          const sx = l.x1 * width;
          const sy = l.y1 * height;
          const ex = l.x2 * width;
          const ey = l.y2 * height;
          ctx.moveTo(sx, sy);
          const mx = (sx + ex) / 2 + (Math.random() - 0.5) * 26;
          const my = (sy + ey) / 2 + (Math.random() - 0.5) * 26;
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }

        // 5. Glittering tile clears: sparkle diamonds + drink droplets + warm steam puffs
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]!;
          p.life -= dt;
          if (p.life <= 0) {
            parts.splice(i, 1);
            continue;
          }
          p.x += p.vx * step60;
          p.y += p.vy * step60;
          if (p.shape === 'steam') {
            p.vy -= 0.00018 * step60;
          } else {
            p.vy += 0.00052 * step60;
          }
          const alpha = p.life / p.maxLife;
          ctx.save();
          const px = p.x * width;
          const py = p.y * height;

          if (p.shape === 'sparkle') {
            ctx.globalAlpha = Math.min(1, alpha * 1.2);
            ctx.fillStyle = p.color;
            const rOuter = p.size * (0.45 + alpha * 0.7);
            const rInner = rOuter * 0.34;
            ctx.translate(px, py);
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const r = k % 2 === 0 ? rOuter : rInner;
              const a = (k * Math.PI) / 4;
              if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'steam') {
            ctx.globalAlpha = alpha * 0.35;
            ctx.fillStyle = p.color;
            const puffR = p.size * (1.45 - alpha * 0.5);
            ctx.beginPath();
            ctx.arc(px, py, puffR, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(1, p.size * alpha), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 6. Floating score text
        for (let i = texts.length - 1; i >= 0; i--) {
          const ft = texts[i]!;
          ft.life -= dt;
          if (ft.life <= 0) {
            texts.splice(i, 1);
            continue;
          }
          ft.y -= 0.0022 * step60;
          const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.45);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = '800 18px "Fraunces", Georgia, serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(26, 17, 12, 0.92)';
          ctx.lineWidth = 4.2;
          ctx.strokeText(ft.text, ft.x * width, ft.y * height);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x * width, ft.y * height);
          ctx.restore();
        }
      }

      // 7. Viewport-spanning Bezier flying matched-item particles to Order Ticket HUD
      const flyers = flyingRef.current;
      const hasFlyers = flyers.length > 0;
      if (hasFlyers || flyDirty) {
        flyCtx.clearRect(0, 0, vw, vh);
        flyDirty = hasFlyers;
      }

      if (hasFlyers) {
        for (let i = flyers.length - 1; i >= 0; i--) {
          const fl = flyers[i]!;
          fl.elapsed += dt;
          const rawT = Math.min(1, fl.elapsed / fl.duration);
          // Ease-in-out cubic for snappy arc arrival
          const t =
            rawT < 0.5
              ? 2 * rawT * rawT
              : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          const pos = evalQuadBezier(t, fl.x0, fl.y0, fl.cx, fl.cy, fl.x1, fl.y1);

          flyCtx.save();
          // Glowing trail bead behind the flying drink
          const trailPos = evalQuadBezier(
            Math.max(0, t - 0.08),
            fl.x0,
            fl.y0,
            fl.cx,
            fl.cy,
            fl.x1,
            fl.y1
          );
          flyCtx.globalAlpha = 0.55 * (1 - rawT * 0.4);
          flyCtx.fillStyle = fl.color;
          flyCtx.beginPath();
          flyCtx.arc(trailPos.x, trailPos.y, 10 * (1 - rawT * 0.35), 0, Math.PI * 2);
          flyCtx.fill();

          // Main flying drink icon with warm glow ring (smaller golden sparkle for customer side-orders)
          const baseSize = fl.isCustomerSparkle ? 24 : 34;
          const size = baseSize * (1 - rawT * 0.25);
          flyCtx.globalAlpha = rawT > 0.88 ? Math.max(0.2, 1 - (rawT - 0.88) / 0.12) : 1;
          flyCtx.beginPath();
          flyCtx.arc(pos.x, pos.y, size * 0.56, 0, Math.PI * 2);
          flyCtx.fillStyle = fl.isCustomerSparkle
            ? 'rgba(255, 224, 125, 0.28)'
            : 'rgba(34, 21, 14, 0.78)';
          flyCtx.fill();
          flyCtx.lineWidth = fl.isCustomerSparkle ? 2.4 : 2.2;
          flyCtx.strokeStyle = fl.isCustomerSparkle ? '#FFE07D' : fl.color;
          flyCtx.stroke();

          if (fl.img && fl.img.complete && fl.img.naturalWidth > 0) {
            flyCtx.drawImage(fl.img, pos.x - size / 2, pos.y - size / 2, size, size);
          }
          flyCtx.restore();

          if (rawT >= 1) {
            flyers.splice(i, 1);
            if (!fl.isCustomerSparkle) {
              onTargetArriveRef.current?.(fl.target);
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(renderFx);
    };

    rafId = window.requestAnimationFrame(renderFx);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // ==================== FX SPAWN HELPERS (TIME IN SECONDS) ====================
  const spawnBurst = (
    r: number,
    c: number,
    colors: string[],
    glitterHeavy = false
  ) => {
    const cx = (c + 0.5) / GRID_SIZE;
    const cy = (r + 0.5) / GRID_SIZE;
    const count = glitterHeavy ? 14 : 10;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = 0.0042 + Math.random() * 0.0095;
      const shape: FxParticle['shape'] =
        i % 4 === 0 ? 'sparkle' : i % 5 === 0 ? 'steam' : 'droplet';
      const maxLife = shape === 'steam' ? 0.58 : 0.42 + Math.random() * 0.2;
      fxParticlesRef.current.push({
        x: cx,
        y: cy,
        vx: shape === 'steam' ? (Math.random() - 0.5) * 0.0025 : Math.cos(ang) * spd,
        vy: shape === 'steam' ? -0.0032 - Math.random() * 0.0025 : Math.sin(ang) * spd - 0.0025,
        size:
          shape === 'sparkle'
            ? 7.5 + Math.random() * 4.5
            : shape === 'steam'
              ? 8 + Math.random() * 5
              : 4 + Math.random() * 3.8,
        life: maxLife,
        maxLife,
        color:
          shape === 'sparkle'
            ? '#FFF7CF'
            : shape === 'steam'
              ? '#FFF5E1'
              : colors[i % colors.length]!,
        shape,
      });
    }
  };

  const spawnFlash = (r: number, c: number, radius = 0.24, color = '#FFCA6B') => {
    fxFlashesRef.current.push({
      x: (c + 0.5) / GRID_SIZE,
      y: (r + 0.5) / GRID_SIZE,
      radius,
      life: 0.32,
      maxLife: 0.32,
      color,
    });
  };

  const spawnBeam = (orientation: 'h' | 'v', index: number, color = '#FFD166') => {
    fxBeamsRef.current.push({ orientation, index, life: 0.32, maxLife: 0.32, color });
  };

  const spawnShockwave = (
    r: number,
    c: number,
    maxRadius = 0.3,
    color = '#FFCA6B',
    doubleRing = true
  ) => {
    fxShockwavesRef.current.push({
      x: (c + 0.5) / GRID_SIZE,
      y: (r + 0.5) / GRID_SIZE,
      maxRadius,
      life: 0.4,
      maxLife: 0.4,
      color,
      doubleRing,
    });
  };

  const spawnLightning = (r1: number, c1: number, r2: number, c2: number) => {
    fxLightningsRef.current.push({
      x1: (c1 + 0.5) / GRID_SIZE,
      y1: (r1 + 0.5) / GRID_SIZE,
      x2: (c2 + 0.5) / GRID_SIZE,
      y2: (r2 + 0.5) / GRID_SIZE,
      life: 0.28,
      maxLife: 0.28,
    });
  };

  const spawnFloatText = (r: number, c: number, text: string, color = '#FFF5D6') => {
    fxTextsRef.current.push({
      x: Math.min(0.88, Math.max(0.12, (c + 0.5) / GRID_SIZE)),
      y: Math.min(0.9, Math.max(0.12, (r + 0.4) / GRID_SIZE)),
      text,
      color,
      life: 0.76,
      maxLife: 0.76,
    });
  };

  const spawnFlyingObjective = (r: number, c: number, target: TargetKey) => {
    if (reducedMotionRef.current) {
      onTargetArriveRef.current?.(target);
      return;
    }
    const boardEl = boardRef.current;
    if (!boardEl) return;
    const badgeEl = document.querySelector<HTMLElement>(
      `[data-target-badge="${target}"]`
    );
    if (!badgeEl) return;

    const bRect = boardEl.getBoundingClientRect();
    const tRect = badgeEl.getBoundingClientRect();
    if (tRect.width === 0 || tRect.height === 0) return;

    const x0 = bRect.left + ((c + 0.5) / GRID_SIZE) * bRect.width;
    const y0 = bRect.top + ((r + 0.5) / GRID_SIZE) * bRect.height;
    const x1 = tRect.left + tRect.width * 0.32;
    const y1 = tRect.top + tRect.height * 0.5;
    const arcLift = Math.min(130, Math.max(55, Math.hypot(x1 - x0, y1 - y0) * 0.28));
    const cx = (x0 + x1) * 0.5 + (x1 < x0 ? -36 : 36);
    const cy = Math.min(y0, y1) - arcLift;

    flyingRef.current.push({
      target,
      x0,
      y0,
      cx,
      cy,
      x1,
      y1,
      elapsed: 0,
      duration: 0.48 + Math.random() * 0.12,
      color: target === 'ice' ? '#9BE2FC' : DRINKS[target].rimColor,
      img: iconImagesRef.current[target] ?? null,
    });
  };

  /** Arc a tiny golden drink sparkle from a matched board tile into a matching customer's speech bubble */
  const spawnCustomerOrderSparkle = (r: number, c: number, drink: DrinkType) => {
    if (reducedMotionRef.current) return;
    const boardEl = boardRef.current;
    if (!boardEl) return;
    const bubbleEl = document.querySelector<Element>(
      `[data-customer-order-drink="${drink}"]`
    );
    if (!bubbleEl) return;
    const bRect = boardEl.getBoundingClientRect();
    const tRect = bubbleEl.getBoundingClientRect();
    if (tRect.width === 0 || tRect.height === 0) return;

    const x0 = bRect.left + ((c + 0.5) / GRID_SIZE) * bRect.width;
    const y0 = bRect.top + ((r + 0.5) / GRID_SIZE) * bRect.height;
    const x1 = tRect.left + tRect.width * 0.5;
    const y1 = tRect.top + tRect.height * 0.5;
    const arcLift = Math.min(110, Math.max(42, Math.hypot(x1 - x0, y1 - y0) * 0.24));
    const cx = (x0 + x1) * 0.5 + (x1 < x0 ? -28 : 28);
    const cy = Math.min(y0, y1) - arcLift;

    flyingRef.current.push({
      target: drink,
      x0,
      y0,
      cx,
      cy,
      x1,
      y1,
      elapsed: 0,
      duration: 0.44 + Math.random() * 0.1,
      color: '#FFE07D',
      img: iconImagesRef.current[drink] ?? null,
      isCustomerSparkle: true,
    });
  };

  // Apply decoupled customer tip bonus (+500 score and optional +1 bonus move) without touching FSM state
  const lastCustomerBonusSeqRef = useRef(0);
  useEffect(() => {
    if (!customerBonus || customerBonus.seq <= lastCustomerBonusSeqRef.current) return;
    lastCustomerBonusSeqRef.current = customerBonus.seq;
    if (fsmRef.current === 'LEVEL_END') return;

    if (customerBonus.score > 0) {
      scoreRef.current += customerBonus.score;
    }
    if (customerBonus.moves > 0) {
      movesRef.current += customerBonus.moves;
    }
    if (goldenTipArmedRef.current) {
      goldenTipArmedRef.current = false;
      setGoldenTipArmed(false);
      onGoldenTipActivatedRef.current?.(false);
    }
    spawnShockwave(3.5, 3.5, 0.34, '#FFE07D', true);
    spawnFlash(3.5, 3.5, 0.28, '#FFD859');
    showComboBanner(
      customerBonus.moves > 0
        ? `Customer Tip! +${customerBonus.score} & +${customerBonus.moves} Move!`
        : `Customer Tip! +${customerBonus.score}!`,
      '#FFE88A'
    );
    emitHud();
  }, [customerBonus, emitHud, showComboBanner]);

  // ==================== CLEAN GRID GENERATION ====================
  const generateCleanGrid = useCallback((cfg: LevelConfig): Array<Array<Tile | null>> => {
    const iceSet = new Set(cfg.iceCoords.map(([r, c]) => cellKey(r, c)));
    const nextIceHp = new Map<string, number>();
    for (const [r, c] of cfg.iceCoords) {
      nextIceHp.set(cellKey(r, c), 1);
    }
    for (const [r, c] of cfg.doubleIceCoords ?? []) {
      nextIceHp.set(cellKey(r, c), 2);
    }
    iceHpRef.current = nextIceHp;

    const nextSpills = new Set((cfg.coffeeSpillCoords ?? []).map(([r, c]) => cellKey(r, c)));
    coffeeSpillRef.current = nextSpills;
    setCoffeeSpills(Array.from(nextSpills));

    for (let attempt = 0; attempt < 40; attempt++) {
      const g: Array<Array<Tile | null>> = Array.from({ length: GRID_SIZE }, () =>
        Array(GRID_SIZE).fill(null)
      );

      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const forbidden = new Set<DrinkType>();
          if (
            c >= 2 &&
            g[r][c - 1] &&
            g[r][c - 2] &&
            g[r][c - 1]!.type === g[r][c - 2]!.type
          ) {
            forbidden.add(g[r][c - 1]!.type);
          }
          if (
            r >= 2 &&
            g[r - 1][c] &&
            g[r - 2][c] &&
            g[r - 1][c]!.type === g[r - 2][c]!.type
          ) {
            forbidden.add(g[r - 1][c]!.type);
          }

          g[r][c] = {
            id: nextIdRef.current++,
            type: randomDrink(forbidden),
            special: 'none',
            row: r,
            col: c,
            iced: iceSet.has(cellKey(r, c)),
          };
        }
      }

      if (findMatchClusters(g).length === 0 && rankValidMoves(g).length > 0) {
        return g;
      }
    }

    return Array.from({ length: GRID_SIZE }, (_, r) =>
      Array.from({ length: GRID_SIZE }, (_, c) => ({
        id: nextIdRef.current++,
        type: DRINK_TYPES[(r * 2 + c) % DRINK_TYPES.length]!,
        special: 'none',
        row: r,
        col: c,
        iced: iceSet.has(cellKey(r, c)),
      }))
    );
  }, []);

  // ==================== SMART IDLE HINT TIMER (4.2s) ====================
  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintCells([]);
  }, []);

  const scheduleIdleHint = useCallback(
    (token: number) => {
      clearHintTimer();
      hintTimerRef.current = window.setTimeout(() => {
        if (isStale(token) || fsmRef.current !== 'IDLE') return;
        const remaining: Partial<Record<TargetKey, number>> = {};
        Object.entries(level.targets).forEach(([k, goal]) => {
          const key = k as TargetKey;
          const left = Math.max(0, (goal ?? 0) - (targetsRef.current[key] ?? 0));
          if (left > 0) remaining[key] = left;
        });

        const ranked = rankValidMoves(gridRef.current, remaining);
        if (ranked.length > 0) {
          const topScore = ranked[0]!.score;
          const bestPool = ranked.filter((m) => m.score >= topScore - 4);
          const pick = bestPool[Math.floor(Math.random() * bestPool.length)] ?? ranked[0]!;
          setHintCells([pick.a, pick.b]);
        }
      }, IDLE_HINT_MS);
    },
    [clearHintTimer, level.targets]
  );

  // ==================== OBJECTIVE & SCORE HELPERS ====================
  const recordTarget = (key: TargetKey, r?: number, c?: number) => {
    if (level.targets[key] === undefined) return;
    const prev = targetsRef.current[key] ?? 0;
    const goal = level.targets[key] ?? 0;
    if (prev < goal) {
      targetsRef.current[key] = prev + 1;
      lastBumpedRef.current = key;
      bumpSeqRef.current += 1;
      if (r !== undefined && c !== undefined) {
        spawnFlyingObjective(r, c, key);
      }
    }
  };

  const areObjectivesComplete = (): boolean => {
    for (const [k, goal] of Object.entries(level.targets)) {
      if (goal === undefined) continue;
      if ((targetsRef.current[k as TargetKey] ?? 0) < goal) {
        return false;
      }
    }
    return true;
  };

  const computeStars = (finalScore: number): number => {
    const [, s2, s3] = level.starThresholds;
    if (finalScore >= s3) return 3;
    if (finalScore >= s2) return 2;
    return 1;
  };

  /** Melts an iced cell (or cracks double-frost 2->1) without destroying the drink inside */
  const meltIceAt = (r: number, c: number): boolean => {
    const tile = gridRef.current[r]?.[c];
    if (!tile || !tile.iced) return false;
    const key = cellKey(r, c);
    const hp = iceHpRef.current.get(key) ?? 1;
    if (hp > 1) {
      iceHpRef.current.set(key, hp - 1);
      scoreRef.current += 60;
      sound.playIceMelt();
      spawnBurst(r, c, ['#E6F9FF', '#9BE0FA', '#FFFFFF'], false);
      spawnFlash(r, c, 0.16, '#9BE0FA');
      spawnFloatText(r, c, 'CRACK!', '#D6F5FF');
      tile.icedShake = true;
      scheduleTrackedTimeout(() => {
        tile.icedShake = false;
        syncTiles();
      }, 260);
      return true;
    }

    iceHpRef.current.delete(key);
    tile.iced = false;
    recordTarget('ice', r, c);
    scoreRef.current += 120;
    sound.playIceMelt();
    spawnBurst(r, c, ['#E6F9FF', '#9BE0FA', '#FFFFFF'], true);
    spawnFlash(r, c, 0.2, '#9BE0FA');
    spawnFloatText(r, c, 'ICE!', '#BCEFFF');
    return true;
  };

  /** Cleans a sticky coffee spill cell cleanly with a warm amber burst */
  const cleanSpillAt = (r: number, c: number): boolean => {
    const key = cellKey(r, c);
    if (!coffeeSpillRef.current.has(key)) return false;
    coffeeSpillRef.current.delete(key);
    setCoffeeSpills(Array.from(coffeeSpillRef.current));
    scoreRef.current += 80;
    spawnBurst(r, c, ['#B45309', '#F59E0B', '#FDE68A'], true);
    spawnFlash(r, c, 0.18, '#F59E0B');
    spawnFloatText(r, c, 'CLEANED!', '#FDE68A');
    return true;
  };

  /** Expands clearSet by firing any specials contained inside it, recursively */
  const expandSpecialActivations = (
    clearSet: Set<string>,
    skipArmedTransformSet: Set<string>
  ): {
    newlyArmedBombs: Tile[];
    meltedIce: number;
    firedSpecials: number;
  } => {
    const processedSpecials = new Set<string>();
    const newlyArmedBombs: Tile[] = [];
    let meltedIce = 0;
    let firedSpecials = 0;

    const queue = Array.from(clearSet);
    while (queue.length > 0) {
      const key = queue.shift()!;
      if (processedSpecials.has(key)) continue;
      const [r, c] = key.split(',').map(Number);
      const tile = gridRef.current[r]?.[c];
      if (!tile || tile.iced || tile.special === 'none') continue;

      processedSpecials.add(key);
      firedSpecials++;

      if (tile.special === 'line-h') {
        sound.playLineBlaster();
        spawnBeam('h', r, DRINKS[tile.type].rimColor);
        spawnFlash(r, c, 0.28, DRINKS[tile.type].rimColor);
        addShake(0.28);
        scoreRef.current += 160;
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const target = gridRef.current[r][cc];
          if (!target) continue;
          if (target.iced) {
            if (meltIceAt(r, cc)) meltedIce++;
          } else {
            const k = cellKey(r, cc);
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
        }
      } else if (tile.special === 'line-v') {
        sound.playLineBlaster();
        spawnBeam('v', c, DRINKS[tile.type].rimColor);
        spawnFlash(r, c, 0.28, DRINKS[tile.type].rimColor);
        addShake(0.28);
        scoreRef.current += 160;
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          const target = gridRef.current[rr][c];
          if (!target) continue;
          if (target.iced) {
            if (meltIceAt(rr, c)) meltedIce++;
          } else {
            const k = cellKey(rr, c);
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
        }
      } else if (tile.special === 'bomb') {
        sound.playBombBlast();
        spawnShockwave(r, c, 0.34, '#FFD166', true);
        spawnFlash(r, c, 0.34, '#FFAA4C');
        addShake(0.55);
        scoreRef.current += 220;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
            if (dr === 0 && dc === 0) continue;
            const target = gridRef.current[nr][nc];
            if (!target) continue;
            if (target.iced) {
              if (meltIceAt(nr, nc)) meltedIce++;
            } else {
              const k = cellKey(nr, nc);
              if (!clearSet.has(k)) {
                clearSet.add(k);
                queue.push(k);
              }
            }
          }
        }

        if (!tile.armedBomb && !skipArmedTransformSet.has(key)) {
          tile.armedBomb = true;
          clearSet.delete(key);
          newlyArmedBombs.push(tile);
        }
      } else if (tile.special === 'golden') {
        sound.playGoldenBean();
        spawnShockwave(r, c, 0.44, '#FFE58A', true);
        spawnFlash(r, c, 0.42, '#FFE082');
        addShake(0.62);
        const counts = new Map<DrinkType, number>();
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            const t = gridRef.current[rr][cc];
            if (t && !t.iced && t.special !== 'golden') {
              counts.set(t.type, (counts.get(t.type) ?? 0) + 1);
            }
          }
        }
        let bestType: DrinkType = 'matcha';
        let bestCount = -1;
        counts.forEach((cnt, tp) => {
          if (cnt > bestCount) {
            bestCount = cnt;
            bestType = tp;
          }
        });
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            const t = gridRef.current[rr][cc];
            if (t && t.type === bestType && !t.iced) {
              spawnLightning(r, c, rr, cc);
              const k = cellKey(rr, cc);
              if (!clearSet.has(k)) {
                clearSet.add(k);
                queue.push(k);
              }
            }
          }
        }
      }
    }

    return { newlyArmedBombs, meltedIce, firedSpecials };
  };

  /** Pop tiles in clearSet, spawn optional newly forged specials, apply gravity & refill */
  const executeClearAndGravity = async (
    clearSet: Set<string>,
    spawnSpecials: Array<{ r: number; c: number; type: DrinkType; special: SpecialType }>,
    token: number,
    comboMultiplier: number,
    skipArmedTransformSet: Set<string> = new Set()
  ): Promise<boolean> => {
    if (isStale(token)) return false;

    const { firedSpecials } = expandSpecialActivations(clearSet, skipArmedTransformSet);

    const spawnMap = new Map<
      string,
      { r: number; c: number; type: DrinkType; special: SpecialType }
    >();
    spawnSpecials.forEach((s) => spawnMap.set(cellKey(s.r, s.c), s));

    let poppedCount = 0;
    let avgR = 0;
    let avgC = 0;
    let accentColor = '#F6BD60';
    const matchedDrinkCounts: Partial<Record<DrinkType, number>> = {};
    let customerSparklesSpawned = 0;

    clearSet.forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const tile = gridRef.current[r]?.[c];
      if (!tile || tile.iced) return;
      cleanSpillAt(r, c);
      poppedCount++;
      avgR += r;
      avgC += c;
      tile.popping = true;
      accentColor = DRINKS[tile.type].rimColor;

      if (!tile.counted) {
        tile.counted = true;
        recordTarget(tile.type, r, c);
        matchedDrinkCounts[tile.type] = (matchedDrinkCounts[tile.type] ?? 0) + 1;
        if (customerSparklesSpawned < 4) {
          spawnCustomerOrderSparkle(r, c, tile.type);
          customerSparklesSpawned++;
        }
      }

      spawnBurst(
        r,
        c,
        DRINKS[tile.type].particleColors,
        comboMultiplier >= 2 || firedSpecials > 0 || spawnSpecials.length > 0
      );
    });

    if (Object.keys(matchedDrinkCounts).length > 0) {
      onDrinksMatchedRef.current?.(matchedDrinkCounts);
    }

    if (poppedCount > 0) {
      const centerR = avgR / poppedCount;
      const centerC = avgC / poppedCount;
      const scoreBonusPct = cafeStatsRef.current?.scoreBonusPct ?? 0;
      const basePts = poppedCount * 60 * (1 + (comboMultiplier - 1) * 0.45);
      const pts = Math.round(basePts * (1 + scoreBonusPct / 100));
      scoreRef.current += pts;

      if (scoreBonusPct > 0) {
        const extraPts = Math.max(0, pts - Math.round(basePts));
        if (extraPts > 0) {
          const petShare = Math.min(1, Math.max(0, petScoreBonusPctRef.current / scoreBonusPct));
          const petPts = Math.round(extraPts * petShare);
          petBonusPointsRef.current += petPts;
          decorBonusPointsRef.current += extraPts - petPts;
        }
      }

      if (fsmRef.current !== 'BONUS_RUSH') {
        const gain = computeBrewChargeGain(
          poppedCount,
          comboMultiplier,
          cafeStatsRef.current?.brewChargePct ?? 0
        );
        if (gain > 0) {
          brewChargeRef.current = Math.min(
            MAX_BREW_CHARGE,
            brewChargeRef.current + gain
          );
          setBrewCharge(brewChargeRef.current);
        }
      }

      // Double-ring shockwaves & vivid espresso-bar accent flash for big matches / cascades
      if (comboMultiplier >= 2 || poppedCount >= 4 || firedSpecials > 0) {
        spawnShockwave(
          centerR,
          centerC,
          Math.min(0.46, 0.22 + poppedCount * 0.025 + comboMultiplier * 0.04),
          accentColor,
          true
        );
        spawnFlash(centerR, centerC, 0.28 + comboMultiplier * 0.05, accentColor);
      }

      if (comboMultiplier >= 2) {
        addShake(Math.min(0.55, 0.2 + comboMultiplier * 0.1));
      }

      // Fever glow progression as cascades climb
      if (fsmRef.current !== 'BONUS_RUSH') {
        if (comboMultiplier >= 3) setFeverLevel(2);
        else if (comboMultiplier === 2) setFeverLevel(1);
      }

      // Trigger living café & NPC customer reactions
      const reactionIntensity =
        firedSpecials > 0 || spawnSpecials.length > 0 || comboMultiplier >= 3
          ? 3
          : comboMultiplier === 2 || poppedCount >= 4
            ? 2
            : 1;
      onMatchReactionRef.current?.({
        intensity: reactionIntensity,
        color: accentColor,
        comboCount: comboMultiplier,
      });

      spawnFloatText(
        centerR,
        centerC,
        comboMultiplier >= 2 ? `+${pts} ×${comboMultiplier}` : `+${pts}`,
        comboMultiplier >= 3 ? '#FFE08A' : '#FFF7E4'
      );
    }

    syncTiles();
    emitHud();

    await sleep(205);
    if (isStale(token)) return false;

    clearSet.forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const sp = spawnMap.get(key);
      if (sp) {
        gridRef.current[r][c] = {
          id: nextIdRef.current++,
          type: sp.type,
          special: sp.special,
          row: r,
          col: c,
          iced: false,
        };
      } else {
        const cur = gridRef.current[r][c];
        if (cur && !cur.iced && !cur.armedBomb) {
          gridRef.current[r][c] = null;
        }
      }
    });

    spawnSpecials.forEach((sp) => {
      if (!clearSet.has(cellKey(sp.r, sp.c))) {
        gridRef.current[sp.r][sp.c] = {
          id: nextIdRef.current++,
          type: sp.type,
          special: sp.special,
          row: sp.r,
          col: sp.c,
          iced: false,
        };
      }
    });

    setFsm('FALLING');
    setTransitionMode('instant');

    const spawnedTiles: Tile[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      let writeRow = GRID_SIZE - 1;
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        const tile = gridRef.current[r][c];
        if (tile) {
          tile.popping = false;
          if (r !== writeRow) {
            if (tile.iced) {
              const oldKey = cellKey(r, c);
              const hp = iceHpRef.current.get(oldKey);
              if (hp !== undefined) {
                iceHpRef.current.delete(oldKey);
                iceHpRef.current.set(cellKey(writeRow, c), hp);
              }
            }
            gridRef.current[writeRow][c] = tile;
            gridRef.current[r][c] = null;
            tile.row = writeRow;
            tile.col = c;
          }
          writeRow--;
        }
      }

      const emptyCount = writeRow + 1;
      for (let r = writeRow; r >= 0; r--) {
        const fresh: Tile = {
          id: nextIdRef.current++,
          type: randomDrink(),
          special: 'none',
          row: r,
          col: c,
          iced: false,
          spawnOffsetRows: emptyCount + 0.6,
        };
        gridRef.current[r][c] = fresh;
        spawnedTiles.push(fresh);
      }
    }

    syncTiles();
    await sleep(24);
    if (isStale(token)) return false;

    setTransitionMode('fall');
    spawnedTiles.forEach((t) => {
      t.spawnOffsetRows = 0;
    });
    syncTiles();

    await sleep(245);
    if (isStale(token)) return false;

    return true;
  };

  // ==================== CASCADE, SHUFFLE & LAST CALL RUSH ====================

  const runCascadeLoop = async (
    token: number,
    initialPivots: Array<{ r: number; c: number }> = []
  ): Promise<void> => {
    let pivots = initialPivots;

    while (!isStale(token)) {
      setFsm('RESOLVING');

      const armedBombs: Tile[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = gridRef.current[r][c];
          if (t && t.armedBomb) armedBombs.push(t);
        }
      }

      const clusters = findMatchClusters(gridRef.current, pivots);
      pivots = [];

      if (clusters.length === 0 && armedBombs.length === 0) {
        break;
      }

      comboRef.current += 1;
      const stepCombo = comboRef.current;

      const clearSet = new Set<string>();
      const spawnSpecials: Array<{
        r: number;
        c: number;
        type: DrinkType;
        special: SpecialType;
      }> = [];
      const skipArmedTransform = new Set<string>();
      let highestForged: SpecialType = 'none';

      if (clusters.length > 0) {
        sound.playMatchPop(stepCombo);
        const adjacentMelted = new Set<string>();

        for (const cl of clusters) {
          cl.cells.forEach((cell) => {
            clearSet.add(cellKey(cell.r, cell.c));
            cleanSpillAt(cell.r, cell.c);

            const neighbors = [
              [cell.r - 1, cell.c],
              [cell.r + 1, cell.c],
              [cell.r, cell.c - 1],
              [cell.r, cell.c + 1],
            ];
            for (const [nr, nc] of neighbors) {
              if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
              cleanSpillAt(nr, nc);
              const nKey = cellKey(nr, nc);
              if (adjacentMelted.has(nKey)) continue;
              if (gridRef.current[nr][nc]?.iced) {
                adjacentMelted.add(nKey);
                meltIceAt(nr, nc);
              }
            }
          });

          let forged: SpecialType = 'none';
          if (cl.maxHoriz >= 5 || cl.maxVert >= 5) {
            forged = 'golden';
          } else if (cl.hasIntersection) {
            forged = 'bomb';
          } else if (cl.maxHoriz === 4) {
            forged = 'line-h';
          } else if (cl.maxVert === 4) {
            forged = 'line-v';
          }

          if (forged !== 'none') {
            spawnSpecials.push({
              r: cl.pivot.r,
              c: cl.pivot.c,
              type: cl.type,
              special: forged,
            });
            if (forged === 'golden') {
              highestForged = 'golden';
              sound.playGoldenBean();
              spawnShockwave(cl.pivot.r, cl.pivot.c, 0.42, '#FFE08A', true);
              spawnFlash(cl.pivot.r, cl.pivot.c, 0.36, '#FFE08A');
              addShake(0.45);
              spawnFloatText(cl.pivot.r, cl.pivot.c, 'GOLDEN BEAN!', '#FFE08A');
            } else if (forged === 'bomb') {
              if (highestForged !== 'golden') highestForged = 'bomb';
              spawnShockwave(cl.pivot.r, cl.pivot.c, 0.34, '#FFC978', true);
              spawnFlash(cl.pivot.r, cl.pivot.c, 0.3, '#FFC978');
              spawnFloatText(cl.pivot.r, cl.pivot.c, 'CREAM BOMB!', '#FFC978');
            } else {
              if (highestForged === 'none') highestForged = forged;
              spawnShockwave(cl.pivot.r, cl.pivot.c, 0.28, '#FFF2B2', true);
              spawnFloatText(cl.pivot.r, cl.pivot.c, 'LINE BLASTER!', '#FFF2B2');
            }
          }
        }
      }

      // Celebratory floating combo banners
      if (highestForged === 'golden') {
        showComboBanner('Golden Roast!', '#FFE58A');
      } else if (highestForged === 'bomb') {
        showComboBanner('Cream Bomb!', '#FFBE76');
      } else if (highestForged === 'line-h' || highestForged === 'line-v') {
        showComboBanner('Espresso Burst!', '#FFF0B3');
      } else if (stepCombo >= 4) {
        showComboBanner(`Barista Blitz! ×${stepCombo}`, '#FFE082');
      } else if (stepCombo === 3) {
        showComboBanner('×3 Cascade!', '#FFD166');
      } else if (stepCombo === 2) {
        showComboBanner('Great Pour! ×2', '#FAF3E6');
      }

      for (const bomb of armedBombs) {
        const key = cellKey(bomb.row, bomb.col);
        skipArmedTransform.add(key);
        clearSet.add(key);
        bomb.armedBomb = false;
        addShake(0.58);
        spawnFloatText(bomb.row, bomb.col, 'DOUBLE BLAST!', '#FF9E64');
      }

      const ok = await executeClearAndGravity(
        clearSet,
        spawnSpecials,
        token,
        stepCombo,
        skipArmedTransform
      );
      if (!ok) return;
    }

    if (isStale(token)) return;
    await evaluatePostTurn(token);
  };

  /** Last Call Rush: converts every remaining move into random Line Blasters for bonus points */
  const runLastCallRush = async (token: number): Promise<void> => {
    setFsm('BONUS_RUSH');
    const startingMoves = movesRef.current;
    let bonusPoints = 0;

    if (startingMoves > 0) {
      setBannerText('Last Call Rush! Bonus Blasters!');
      sound.playWinFanfare();
      onMatchReactionRef.current?.({
        intensity: 3,
        color: '#FFD866',
        comboCount: 3,
      });
      await sleep(750);
      if (isStale(token)) return;
      setBannerText(null);

      for (let i = 0; i < startingMoves; i++) {
        if (isStale(token)) return;
        movesRef.current = Math.max(0, movesRef.current - 1);
        bonusPoints += 350;
        scoreRef.current += 350;
        emitHud();

        const candidates: Tile[] = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = gridRef.current[r][c];
            if (t && !t.iced && t.special === 'none') candidates.push(t);
          }
        }

        if (candidates.length > 0) {
          const picked = candidates[Math.floor(Math.random() * candidates.length)]!;
          picked.special = Math.random() > 0.5 ? 'line-h' : 'line-v';
          syncTiles();
          await sleep(130);
          if (isStale(token)) return;

          const clearSet = new Set<string>([cellKey(picked.row, picked.col)]);
          const scoreBefore = scoreRef.current;
          const ok = await executeClearAndGravity(clearSet, [], token, 2);
          if (!ok) return;
          bonusPoints += Math.max(0, scoreRef.current - scoreBefore);
        } else {
          await sleep(120);
        }
      }
    } else {
      sound.playWinFanfare();
    }

    if (isStale(token)) return;
    setFsm('LEVEL_END');
    const finalStars = computeStars(scoreRef.current);
    onLevelFinish({
      won: true,
      score: scoreRef.current,
      stars: finalStars,
      movesRemaining: startingMoves,
      bonusPoints,
      decorBonusPoints: decorBonusPointsRef.current,
      autoBrewBonusPoints: autoBrewBonusPointsRef.current,
      petBonusPoints: petBonusPointsRef.current,
      bonusMovesGranted: bonusMovesGrantedRef.current,
    });
  };

  /** Deadlock detector & zero-cost shuffle */
  const shuffleBoardForDeadlock = async (token: number): Promise<void> => {
    setFsm('SHUFFLING');
    setBannerText('Fresh Brew! Shuffling...');
    sound.playShuffle();
    await sleep(750);
    if (isStale(token)) return;

    const movableTiles: Tile[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = gridRef.current[r][c];
        if (t && !t.iced && t.special === 'none') movableTiles.push(t);
      }
    }

    let shuffledOk = false;
    for (let attempt = 0; attempt < 35; attempt++) {
      const types = movableTiles.map((t) => t.type);
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j]!, types[i]!];
      }
      movableTiles.forEach((t, idx) => {
        t.type = types[idx]!;
      });

      if (
        findMatchClusters(gridRef.current).length === 0 &&
        rankValidMoves(gridRef.current).length > 0
      ) {
        shuffledOk = true;
        break;
      }
    }

    if (!shuffledOk) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE - 2; c++) {
          const a = gridRef.current[r][c];
          const b = gridRef.current[r][c + 1];
          const d = gridRef.current[r][c + 2];
          if (a && b && d && !a.iced && !b.iced && !d.iced) {
            a.type = 'matcha';
            b.type = 'matcha';
            if (
              r + 1 < GRID_SIZE &&
              gridRef.current[r + 1][c + 2] &&
              !gridRef.current[r + 1][c + 2]!.iced
            ) {
              gridRef.current[r + 1][c + 2]!.type = 'matcha';
              break;
            }
          }
        }
      }
    }

    syncTiles();
    await sleep(320);
    if (isStale(token)) return;
    setBannerText(null);
  };

  const evaluatePostTurn = async (token: number): Promise<void> => {
    if (isStale(token)) return;

    if (areObjectivesComplete()) {
      await runLastCallRush(token);
      return;
    }

    if (movesRef.current <= 0) {
      setFsm('LEVEL_END');
      sound.playLoseChime();
      onLevelFinish({
        won: false,
        score: scoreRef.current,
        stars: 0,
        movesRemaining: 0,
        bonusPoints: 0,
        decorBonusPoints: decorBonusPointsRef.current,
        autoBrewBonusPoints: autoBrewBonusPointsRef.current,
        petBonusPoints: petBonusPointsRef.current,
        bonusMovesGranted: bonusMovesGrantedRef.current,
      });
      return;
    }

    if (rankValidMoves(gridRef.current).length === 0) {
      await shuffleBoardForDeadlock(token);
      if (isStale(token)) return;
    }

    if (pendingMoveForAutoBrewRef.current) {
      pendingMoveForAutoBrewRef.current = false;
      if (autoBrewLevelRef.current > 0) {
        autoBrewMovesRef.current += 1;
        if (shouldTriggerAutoBrew(autoBrewMovesRef.current, autoBrewLevelRef.current)) {
          autoBrewMovesRef.current = 0;
          const tier = getAutoBrewTier(autoBrewLevelRef.current);
          const incompleteDrinks = Object.entries(level.targets)
            .filter(
              ([k, goal]) =>
                k !== 'ice' &&
                goal !== undefined &&
                (targetsRef.current[k as TargetKey] ?? 0) < goal
            )
            .map(([k]) => k as DrinkType);
          const pourDrink =
            incompleteDrinks.length > 0
              ? incompleteDrinks[Math.floor(Math.random() * incompleteDrinks.length)]!
              : randomDrink();

          for (let cIdx = 0; cIdx < tier.cupsPoured; cIdx++) {
            recordTarget(pourDrink, 3, 3);
          }
          onDrinksMatchedRef.current?.({ [pourDrink]: tier.cupsPoured });
          const pourPts = tier.cupsPoured * 90;
          scoreRef.current += pourPts;
          autoBrewBonusPointsRef.current += pourPts;
          spawnBurst(3, 3, DRINKS[pourDrink].particleColors, true);
          spawnFloatText(3, 3, `AUTO-BREW +${tier.cupsPoured}!`, '#FFE07D');
          sound.playDecorEquip();

          let zappedIce = false;
          if (tier.zapsIce) {
            outer: for (let r = 0; r < GRID_SIZE; r++) {
              for (let c = 0; c < GRID_SIZE; c++) {
                if (gridRef.current[r]?.[c]?.iced) {
                  zappedIce = meltIceAt(r, c);
                  if (zappedIce) break outer;
                }
              }
            }
          }
          if (zappedIce) {
            syncTiles();
          }

          onAutoBrewPourRef.current?.({
            cupsPoured: tier.cupsPoured,
            zappedIce,
            drink: pourDrink,
          });
          emitHud();

          if (areObjectivesComplete()) {
            await runLastCallRush(token);
            return;
          }
        }
      }
    }

    comboRef.current = 0;
    setFsm('IDLE');
    scheduleIdleHint(token);
  };

  // ==================== SPECIAL + SPECIAL COMBO MATRIX ====================

  const runSpecialCombo = async (
    a: Tile,
    b: Tile,
    token: number
  ): Promise<void> => {
    setFsm('RESOLVING');
    comboRef.current = 1;
    setFeverLevel(2);

    const sA = a.special;
    const sB = b.special;
    const clearSet = new Set<string>();
    const skipArmed = new Set<string>();
    const cr = b.row;
    const cc = b.col;

    // 1. Golden Bean + Golden Bean -> Supernova Roastery Clear
    if (sA === 'golden' && sB === 'golden') {
      sound.playGoldenBean();
      sound.playBombBlast();
      addShake(0.95);
      showComboBanner('Roastery Supernova!', '#FFE680');
      spawnShockwave(cr, cc, 0.9, '#FFE08A', true);
      spawnFlash(cr, cc, 0.72, '#FFE08A');
      spawnFloatText(cr, cc, 'ROASTERY SUPERNOVA!', '#FFE08A');
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = gridRef.current[r][c];
          if (!t) continue;
          if (t.iced) {
            meltIceAt(r, c);
          } else {
            const k = cellKey(r, c);
            clearSet.add(k);
            skipArmed.add(k);
          }
        }
      }
      const ok = await executeClearAndGravity(clearSet, [], token, 3, skipArmed);
      if (ok) await runCascadeLoop(token);
      return;
    }

    // 2. Golden Bean + (Line Blaster | Whipped Cream Bomb | Normal Drink)
    if (sA === 'golden' || sB === 'golden') {
      const goldenTile = sA === 'golden' ? a : b;
      const otherTile = sA === 'golden' ? b : a;
      const targetColor = otherTile.type;

      sound.playGoldenBean();
      addShake(0.68);
      spawnShockwave(cr, cc, 0.5, '#FFE08A', true);
      spawnFlash(cr, cc, 0.48, DRINKS[targetColor].rimColor);
      clearSet.add(cellKey(goldenTile.row, goldenTile.col));
      clearSet.add(cellKey(otherTile.row, otherTile.col));

      if (otherTile.special === 'line-h' || otherTile.special === 'line-v') {
        showComboBanner('Espresso Storm!', '#FFE58A');
        spawnFloatText(cr, cc, 'ESPRESSO STORM!', '#FFE08A');
        const transformed: Tile[] = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = gridRef.current[r][c];
            if (t && !t.iced && t.type === targetColor && t.id !== goldenTile.id) {
              t.special = Math.random() > 0.5 ? 'line-h' : 'line-v';
              spawnLightning(goldenTile.row, goldenTile.col, r, c);
              transformed.push(t);
            }
          }
        }
        syncTiles();
        await sleep(340);
        if (isStale(token)) return;
        transformed.forEach((t) => clearSet.add(cellKey(t.row, t.col)));
      } else if (otherTile.special === 'bomb') {
        showComboBanner('Cream Avalanche!', '#FFC978');
        spawnFloatText(cr, cc, 'CREAM AVALANCHE!', '#FFC978');
        const transformed: Tile[] = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = gridRef.current[r][c];
            if (t && !t.iced && t.type === targetColor && t.id !== goldenTile.id) {
              t.special = 'bomb';
              spawnLightning(goldenTile.row, goldenTile.col, r, c);
              transformed.push(t);
            }
          }
        }
        syncTiles();
        await sleep(340);
        if (isStale(token)) return;
        transformed.forEach((t) => {
          const k = cellKey(t.row, t.col);
          clearSet.add(k);
          skipArmed.add(k);
        });
      } else {
        showComboBanner(`Golden Sweep: ${DRINKS[targetColor].shortName}!`, '#FFE58A');
        spawnFloatText(
          cr,
          cc,
          `ALL ${DRINKS[targetColor].shortName.toUpperCase()}!`,
          '#FFE08A'
        );
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = gridRef.current[r][c];
            if (!t || t.type !== targetColor) continue;
            spawnLightning(goldenTile.row, goldenTile.col, r, c);
            if (t.iced) {
              meltIceAt(r, c);
            } else {
              clearSet.add(cellKey(r, c));
            }
          }
        }
      }

      const ok = await executeClearAndGravity(clearSet, [], token, 2, skipArmed);
      if (ok) await runCascadeLoop(token);
      return;
    }

    // 3. Line Blaster + Whipped Cream Bomb -> 3-Row & 3-Column Mega Cross
    const isLineA = sA === 'line-h' || sA === 'line-v';
    const isLineB = sB === 'line-h' || sB === 'line-v';

    if ((isLineA && sB === 'bomb') || (isLineB && sA === 'bomb')) {
      sound.playLineBlaster();
      sound.playBombBlast();
      addShake(0.75);
      showComboBanner('Barista Blitz! 3×3 Cross!', '#FFE08A');
      spawnFloatText(cr, cc, 'MEGA 3×3 CROSS!', '#FFE08A');
      spawnShockwave(cr, cc, 0.52, '#FFCA6B', true);
      spawnFlash(cr, cc, 0.5, '#FFCA6B');
      for (let d = -1; d <= 1; d++) {
        const rr = cr + d;
        const cc2 = cc + d;
        if (rr >= 0 && rr < GRID_SIZE) {
          spawnBeam('h', rr, '#FFD166');
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = gridRef.current[rr][c];
            if (!t) continue;
            if (t.iced) meltIceAt(rr, c);
            else {
              const k = cellKey(rr, c);
              clearSet.add(k);
              skipArmed.add(k);
            }
          }
        }
        if (cc2 >= 0 && cc2 < GRID_SIZE) {
          spawnBeam('v', cc2, '#FFD166');
          for (let r = 0; r < GRID_SIZE; r++) {
            const t = gridRef.current[r][cc2];
            if (!t) continue;
            if (t.iced) meltIceAt(r, cc2);
            else {
              const k = cellKey(r, cc2);
              clearSet.add(k);
              skipArmed.add(k);
            }
          }
        }
      }
      const ok = await executeClearAndGravity(clearSet, [], token, 3, skipArmed);
      if (ok) await runCascadeLoop(token);
      return;
    }

    // 4. Line Blaster + Line Blaster -> Full Row & Column Cross
    if (isLineA && isLineB) {
      sound.playLineBlaster();
      addShake(0.45);
      showComboBanner('Espresso Cross!', '#FFF2B2');
      spawnFloatText(cr, cc, 'ESPRESSO CROSS!', '#FFF2B2');
      spawnShockwave(cr, cc, 0.38, '#FFD166', true);
      spawnBeam('h', cr, '#FFD166');
      spawnBeam('v', cc, '#FFD166');
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = gridRef.current[cr][c];
        if (t) {
          if (t.iced) meltIceAt(cr, c);
          else clearSet.add(cellKey(cr, c));
        }
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        const t = gridRef.current[r][cc];
        if (t) {
          if (t.iced) meltIceAt(r, cc);
          else clearSet.add(cellKey(r, cc));
        }
      }
      const ok = await executeClearAndGravity(clearSet, [], token, 2);
      if (ok) await runCascadeLoop(token);
      return;
    }

    // 5. Bomb + Bomb -> 5x5 Massive Cream Blast
    if (sA === 'bomb' && sB === 'bomb') {
      sound.playBombBlast();
      addShake(0.82);
      showComboBanner('5×5 Cream Blast!', '#FFCA6B');
      spawnShockwave(cr, cc, 0.56, '#FF9E64', true);
      spawnFlash(cr, cc, 0.54, '#FF9E64');
      spawnFloatText(cr, cc, '5×5 CREAM BLAST!', '#FFCA6B');
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
          const t = gridRef.current[nr][nc];
          if (!t) continue;
          if (t.iced) meltIceAt(nr, nc);
          else {
            const k = cellKey(nr, nc);
            clearSet.add(k);
            skipArmed.add(k);
          }
        }
      }
      const ok = await executeClearAndGravity(clearSet, [], token, 3, skipArmed);
      if (ok) await runCascadeLoop(token);
    }
  };

  // ==================== SWAP EXECUTION ====================

  const triggerIcedShake = useCallback(
    (tile: Tile) => {
      sound.playInvalidSwap();
      tile.icedShake = true;
      syncTiles();
      scheduleTrackedTimeout(() => {
        tile.icedShake = false;
        syncTiles();
      }, 280);
    },
    [sound, syncTiles, scheduleTrackedTimeout]
  );

  const attemptSwap = async (r1: number, c1: number, r2: number, c2: number) => {
    if (fsmRef.current !== 'IDLE') return;
    if (r2 < 0 || r2 >= GRID_SIZE || c2 < 0 || c2 >= GRID_SIZE) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    const a = gridRef.current[r1]?.[c1];
    const b = gridRef.current[r2]?.[c2];
    if (!a || !b) return;

    if (a.iced || b.iced) {
      triggerIcedShake(a.iced ? a : b);
      return;
    }

    const token = runTokenRef.current;
    clearHintTimer();
    setSelectedCell(null);
    setDragVisual(null);
    setFsm('SWAPPING');
    setTransitionMode('swap');
    sound.playSwap();

    gridRef.current[r1][c1] = b;
    gridRef.current[r2][c2] = a;
    a.row = r2;
    a.col = c2;
    b.row = r1;
    b.col = c1;
    syncTiles();

    await sleep(165);
    if (isStale(token)) return;

    const isSpecialCombo =
      (a.special !== 'none' && b.special !== 'none') ||
      a.special === 'golden' ||
      b.special === 'golden';

    if (isSpecialCombo) {
      movesRef.current = Math.max(0, movesRef.current - 1);
      pendingMoveForAutoBrewRef.current = true;
      emitHud();
      await runSpecialCombo(a, b, token);
      return;
    }

    const clusters = findMatchClusters(gridRef.current, [
      { r: r2, c: c2 },
      { r: r1, c: c1 },
    ]);

    if (clusters.length === 0) {
      // Crisp spring-back on invalid swap without costing a move
      sound.playInvalidSwap();
      setTransitionMode('bounce');
      gridRef.current[r1][c1] = a;
      gridRef.current[r2][c2] = b;
      a.row = r1;
      a.col = c1;
      b.row = r2;
      b.col = c2;
      syncTiles();

      await sleep(195);
      if (isStale(token)) return;
      setFsm('IDLE');
      scheduleIdleHint(token);
      return;
    }

    movesRef.current = Math.max(0, movesRef.current - 1);
    pendingMoveForAutoBrewRef.current = true;
    emitHud();
    await runCascadeLoop(token, [
      { r: r2, c: c2 },
      { r: r1, c: c1 },
    ]);
  };

  // ==================== INITIALIZE / RESET ON LEVEL OR RUNKEY ====================
  useEffect(() => {
    runTokenRef.current += 1;
    const token = runTokenRef.current;
    clearHintTimer();
    clearAllTrackedTimers();

    scoreRef.current = 0;
    const bonusMoves = cafeStatsRef.current?.bonusMoves ?? 0;
    movesRef.current = level.moves + bonusMoves;
    decorBonusPointsRef.current = 0;
    autoBrewBonusPointsRef.current = 0;
    petBonusPointsRef.current = 0;
    bonusMovesGrantedRef.current = bonusMoves;
    targetsRef.current = {};
    Object.keys(level.targets).forEach((k) => {
      targetsRef.current[k as TargetKey] = 0;
    });
    lastBumpedRef.current = null;
    comboRef.current = 0;
    shakeTraumaRef.current = 0;
    autoBrewMovesRef.current = 0;
    pendingMoveForAutoBrewRef.current = false;
    brewChargeRef.current = 0;
    setBrewCharge(0);
    goldenTipArmedRef.current = false;
    setGoldenTipArmed(false);
    onGoldenTipActivatedRef.current?.(false);

    fxParticlesRef.current = [];
    fxBeamsRef.current = [];
    fxShockwavesRef.current = [];
    fxFlashesRef.current = [];
    fxLightningsRef.current = [];
    fxTextsRef.current = [];
    flyingRef.current = [];

    gridRef.current = generateCleanGrid(level);
    setSelectedCell(null);
    setDragVisual(null);
    setBannerText(null);
    setComboBanner(null);
    setFeverLevel(0);
    setTransitionMode('instant');
    syncTiles();
    setFsm('IDLE');
    scheduleIdleHint(token);

    return () => {
      runTokenRef.current += 1;
      clearHintTimer();
      clearAllTrackedTimers();
    };
  }, [
    level,
    runKey,
    generateCleanGrid,
    syncTiles,
    setFsm,
    scheduleIdleHint,
    clearHintTimer,
    clearAllTrackedTimers,
  ]);

  // ==================== POINTER (TAP + TACTILE DRAG/SWIPE) HANDLERS ====================
  const getCellFromClientPoint = (
    clientX: number,
    clientY: number
  ): { r: number; c: number } | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const c = Math.min(
      GRID_SIZE - 1,
      Math.max(0, Math.floor((x / rect.width) * GRID_SIZE))
    );
    const r = Math.min(
      GRID_SIZE - 1,
      Math.max(0, Math.floor((y / rect.height) * GRID_SIZE))
    );
    return { r, c };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sound.unlock();
    if (fsmRef.current !== 'IDLE') return;
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;

    const tile = gridRef.current[cell.r]?.[cell.c];
    if (!tile) return;

    if (tile.iced) {
      triggerIcedShake(tile);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      row: cell.r,
      col: cell.c,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      swiped: false,
    };
    setDragVisual({ r: cell.r, c: cell.c, dx: 0, dy: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.swiped || fsmRef.current !== 'IDLE') return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const threshold = 20;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
      // Tactile tile follow along dominant drag axis before swap threshold triggers
      const clampOffset = (val: number) => Math.max(-14, Math.min(14, val * 0.65));
      if (Math.abs(dx) >= Math.abs(dy)) {
        setDragVisual({ r: drag.row, c: drag.col, dx: clampOffset(dx), dy: 0 });
      } else {
        setDragVisual({ r: drag.row, c: drag.col, dx: 0, dy: clampOffset(dy) });
      }
      return;
    }

    drag.swiped = true;
    setDragVisual(null);
    let nr = drag.row;
    let nc = drag.col;
    if (Math.abs(dx) > Math.abs(dy)) {
      nc += dx > 0 ? 1 : -1;
    } else {
      nr += dy > 0 ? 1 : -1;
    }

    void attemptSwap(drag.row, drag.col, nr, nc);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragVisual(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (drag.swiped || fsmRef.current !== 'IDLE') return;

    const { row, col } = drag;
    if (!selectedCell) {
      setSelectedCell({ r: row, c: col });
      return;
    }

    if (selectedCell.r === row && selectedCell.c === col) {
      setSelectedCell(null);
      return;
    }

    const dist = Math.abs(selectedCell.r - row) + Math.abs(selectedCell.c - col);
    if (dist === 1) {
      void attemptSwap(selectedCell.r, selectedCell.c, row, col);
    } else {
      setSelectedCell({ r: row, c: col });
    }
  };

  const tileTransition =
    transitionMode === 'instant'
      ? 'none'
      : transitionMode === 'fall'
        ? 'transform 235ms cubic-bezier(0.22, 0.88, 0.32, 1.04)'
        : transitionMode === 'bounce'
          ? 'transform 190ms cubic-bezier(0.34, 1.48, 0.64, 1)'
          : 'transform 160ms cubic-bezier(0.22, 0.9, 0.35, 1)';

  const unlockedAbilities = BARISTA_ABILITIES.filter((a) =>
    unlockedAbilityIds.includes(a.id)
  );

  const handleActivateAbility = async (abilityId: BaristaAbilityId) => {
    if (fsmRef.current !== 'IDLE') return;
    const ability = BARISTA_ABILITIES.find((a) => a.id === abilityId);
    if (!ability || brewChargeRef.current < ability.chargeCost) return;
    if (abilityId === 'golden-tip' && goldenTipArmedRef.current) return;

    let surgeCandidates: Tile[] = [];
    if (abilityId === 'espresso-surge') {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = gridRef.current[r]?.[c];
          if (t && !t.iced && t.special === 'none') surgeCandidates.push(t);
        }
      }
      if (surgeCandidates.length === 0) return;
    }

    sound.unlock();
    const token = runTokenRef.current;
    clearHintTimer();
    setSelectedCell(null);
    setDragVisual(null);

    brewChargeRef.current = Math.max(0, brewChargeRef.current - ability.chargeCost);
    setBrewCharge(brewChargeRef.current);

    if (abilityId === 'espresso-surge') {
      const picked =
        surgeCandidates[Math.floor(Math.random() * surgeCandidates.length)]!;
      picked.special = Math.random() > 0.5 ? 'line-h' : 'line-v';
      syncTiles();
      sound.playLineBlaster();
      spawnShockwave(picked.row, picked.col, 0.28, '#FFE08A', true);
      spawnFloatText(picked.row, picked.col, 'SURGE!', '#FFE08A');
      scheduleIdleHint(token);
      return;
    }

    if (abilityId === 'golden-tip') {
      goldenTipArmedRef.current = true;
      setGoldenTipArmed(true);
      onGoldenTipActivatedRef.current?.(true);
      scoreRef.current += 250;
      sound.playCustomerTip(true);
      spawnShockwave(3.5, 3.5, 0.34, '#FFE07D', true);
      spawnFloatText(3.5, 3.5, '2× TIP READY! +250', '#FFE07D');
      emitHud();
      scheduleIdleHint(token);
      return;
    }

    if (abilityId === 'free-shuffle') {
      await shuffleBoardForDeadlock(token);
      if (isStale(token)) return;
      setFsm('IDLE');
      scheduleIdleHint(token);
    }
  };

  const feverClass =
    feverLevel === 3
      ? 'bc-tray-fever-rush'
      : feverLevel === 2
        ? 'bc-tray-fever-2'
        : feverLevel === 1
          ? 'bc-tray-fever-1'
          : '';

  return (
    <div className="relative flex flex-col items-center justify-center gap-2 w-full h-full">
      {/* Viewport-spanning Canvas for Bezier Flying Matched Objective Particles */}
      <canvas
        ref={flyCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none z-40"
      />

      {/* Artisan Walnut Café Serving Tray Frame */}
      <div
        ref={trayRef}
        data-testid="match-board-tray"
        className={`relative p-2 sm:p-3 rounded-2xl shadow-2xl border-2 border-amber-200/30 transition-shadow duration-300 ${feverClass}`}
        style={{
          background:
            'linear-gradient(145deg, rgba(66, 42, 28, 0.92), rgba(32, 20, 13, 0.96))',
          boxShadow:
            '0 22px 56px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255, 224, 178, 0.22)',
          width: 'min(93vw, 52vh, 504px)',
          height: 'min(93vw, 52vh, 504px)',
        }}
      >
        {/* Interactive 8x8 Grid Surface */}
        <div
          ref={boardRef}
          data-testid="match-board-grid"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragVisual(null);
          }}
          className="relative w-full h-full rounded-xl overflow-hidden touch-none select-none cursor-pointer"
          style={{
            background: '#17100B',
            boxShadow: 'inset 0 3px 14px rgba(0,0,0,0.72)',
          }}
          role="grid"
          aria-label="Brew Crush 8 by 8 Match-3 Board"
        >
          {/* Checkerboard Café Slate Cells */}
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full pointer-events-none">
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
              const r = Math.floor(idx / GRID_SIZE);
              const c = idx % GRID_SIZE;
              const isDark = (r + c) % 2 === 0;
              return (
                <div
                  key={idx}
                  className="w-full h-full"
                  style={{
                    backgroundColor: isDark
                      ? 'rgba(255, 236, 210, 0.04)'
                      : 'rgba(255, 236, 210, 0.085)',
                  }}
                />
              );
            })}
          </div>

          {/* Animated High-Contrast Drink Tiles Layer (Cached Data-URI Sprites -> 0 Duplicate DOM IDs) */}
          {tiles.map((tile) => {
            const isSelected =
              selectedCell?.r === tile.row && selectedCell?.c === tile.col;
            const isDragging =
              dragVisual?.r === tile.row && dragVisual?.c === tile.col;
            const isHint = hintCells.some(
              (h) => h.r === tile.row && h.c === tile.col
            );
            const classes = [
              'bc-tile',
              `drink-${tile.type}`,
              isSelected ? 'selected' : '',
              isDragging ? 'dragging' : '',
              isHint ? 'hint' : '',
              tile.popping ? 'popping' : '',
              tile.icedShake ? 'iced-shake' : '',
              tile.special === 'line-h' ? 'special-line-h' : '',
              tile.special === 'line-v' ? 'special-line-v' : '',
              tile.special === 'bomb' ? 'special-bomb' : '',
              tile.armedBomb ? 'bomb-armed' : '',
              tile.special === 'golden' ? 'special-golden' : '',
            ]
              .filter(Boolean)
              .join(' ');

            const yRows = tile.row - (tile.spawnOffsetRows ?? 0);
            const drinkMeta = getDrinkMetaForLevel(level.id, tile.type, level.drinkSet);
            const imgSrc =
              tile.special === 'golden'
                ? GOLDEN_BEAN_DATA_URI
                : drinkMeta.dataUri;
            const imgAlt =
              tile.special === 'golden'
                ? 'Golden Roast Bean'
                : drinkMeta.name;
            const iceHp = tile.iced
              ? (iceHpRef.current.get(cellKey(tile.row, tile.col)) ?? 1)
              : 0;

            const baseTransform = `translate3d(${tile.col * 100}%, ${yRows * 100}%, 0)`;
            const fullTransform = isDragging
              ? `${baseTransform} translate3d(${dragVisual.dx}px, ${dragVisual.dy}px, 0)`
              : baseTransform;

            return (
              <div
                key={tile.id}
                data-tile-row={tile.row}
                data-tile-col={tile.col}
                data-tile-type={tile.type}
                data-tile-special={tile.special}
                data-tile-iced={tile.iced ? '1' : '0'}
                data-ice-hp={iceHp > 0 ? String(iceHp) : undefined}
                className={classes}
                style={{
                  transform: fullTransform,
                  transition: isDragging ? 'none' : tileTransition,
                }}
              >
                <div className="bc-tile-inner">
                  <img
                    src={imgSrc}
                    alt={imgAlt}
                    draggable={false}
                    className="bc-tile-img"
                  />
                  {tile.special !== 'none' && tile.special !== 'golden' && (
                    <div className="bc-special-badge">
                      {(tile.special === 'line-h' || tile.special === 'line-v') && (
                        <div className="bc-dir-arrows">
                          <span>{tile.special === 'line-h' ? '◂' : '▴'}</span>
                          <span>{tile.special === 'line-h' ? '▸' : '▾'}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {tile.iced && (
                    <div
                      className={`bc-ice-overlay${iceHp >= 2 ? ' bc-ice-double' : ''}`}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {/* Sticky Coffee Spill Overlays (cleared by matching on or adjacent to them) */}
          {coffeeSpills.map((key) => {
            const [sr, sc] = key.split(',').map(Number);
            return (
              <div
                key={`spill-${key}`}
                data-coffee-spill={key}
                className="bc-coffee-spill"
                style={{
                  top: `${(sr / GRID_SIZE) * 100}%`,
                  left: `${(sc / GRID_SIZE) * 100}%`,
                }}
              >
                <div className="bc-coffee-spill-inner" />
              </div>
            );
          })}

          {/* 60fps/120fps Delta-Time Particle, Flash, Beam, Shockwave & Float Text Overlay */}
          <canvas
            ref={fxCanvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          />

          {/* Floating Celebratory Combo Banner */}
          {comboBanner && !bannerText && (
            <div
              key={comboBanner.id}
              className="absolute top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-1.5 rounded-xl border border-amber-300/65 shadow-xl animate-combo-banner whitespace-nowrap"
              style={{
                background:
                  'linear-gradient(135deg, rgba(36, 20, 12, 0.94), rgba(74, 40, 18, 0.94))',
              }}
            >
              <span
                className="font-display text-base sm:text-lg font-bold tracking-tight"
                style={{ color: comboBanner.color }}
              >
                {comboBanner.text}
              </span>
            </div>
          )}

          {/* In-Board Status Banner (Deadlock Shuffle / Last Call Rush) */}
          {bannerText && (
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none px-4">
              <div
                className="px-6 py-3 rounded-xl border border-amber-300/60 shadow-2xl text-center"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(38, 22, 14, 0.94), rgba(66, 37, 20, 0.94))',
                }}
              >
                <p className="font-display text-xl sm:text-2xl font-bold tracking-tight text-amber-200">
                  {bannerText}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Slim Single-Row Brew Charge Meter + Unlocked Barista Abilities */}
      <div
        data-testid="brew-charge-bar"
        className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-[#24160F]/92 border border-amber-200/20 shadow-lg"
        style={{ width: 'min(93vw, 52vh, 504px)' }}
      >
        <div className="flex-1 min-w-[90px] flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px] font-bold">
            <span className="text-amber-200/90 uppercase tracking-wider">
              Brew Charge
            </span>
            <span className="font-mono-num text-amber-300">
              {brewCharge}/{MAX_BREW_CHARGE}
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/45 overflow-hidden border border-amber-200/15">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((brewCharge / MAX_BREW_CHARGE) * 100))}%`,
                background: 'linear-gradient(90deg, #D9822B, #FFE07D)',
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {unlockedAbilities.length > 0 ? (
            unlockedAbilities.map((ability) => {
              const isArmed = ability.id === 'golden-tip' && goldenTipArmed;
              const ready =
                !isArmed && isBoardIdle && brewCharge >= ability.chargeCost;
              return (
                <button
                  key={ability.id}
                  type="button"
                  disabled={!ready}
                  onClick={() => void handleActivateAbility(ability.id)}
                  title={`${ability.name} (${ability.chargeCost} Charge): ${ability.description}`}
                  className={`min-h-[44px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap flex items-center gap-1 ${
                    isArmed
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : ready
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#1A100A] border-amber-300 cursor-pointer shadow'
                        : 'bg-white/5 text-amber-100/40 border-white/10 cursor-not-allowed'
                  }`}
                >
                  <span>{ability.shortName}</span>
                  <span className="font-mono-num text-[10px] opacity-80">
                    {ability.chargeCost}⚡
                  </span>
                </button>
              );
            })
          ) : (
            <span className="min-h-[44px] inline-flex items-center px-2 text-[11px] text-amber-100/55 whitespace-nowrap">
              {autoBrewLevel > 0
                ? `Auto-Brew Lv ${autoBrewLevel}`
                : 'Unlock Abilities in Shop'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
