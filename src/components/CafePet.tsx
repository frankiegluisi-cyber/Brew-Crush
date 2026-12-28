import { useEffect, useId, useRef, useState } from 'react';
import {
  DEFAULT_PET_ACCESSORY_ID,
  DEFAULT_PET_BED_ID,
  DEFAULT_PET_OUTFIT_ID,
  getPetSpeciesById,
  type PetId,
} from '../data/petCatalog';
import type { VisibleGuestPosition } from './CafeCustomers';

export interface CafePetProps {
  activePetId: PetId | null | undefined;
  outfitId?: string | null;
  accessoryId?: string | null;
  bedId?: string | null;
  moodActive?: boolean;
  reactionSeq?: number;
  celebrateSeq?: number;
  compactMode?: boolean;
  stageLayout?: 'lobby' | 'strip' | 'backdrop';
  onClickPet?: () => void;
  getGuests?: () => VisibleGuestPosition[];
  onConsoleGuest?: (slotIndex: number) => void;
  onPositionChange?: (pos: { x: number; y: number }) => void;
}

export const PET_STAGE_COORDS: Record<
  'lobby' | 'strip' | 'backdrop',
  { x: number; y: number; scale: number }
> = {
  lobby: { x: 724, y: 344, scale: 1 },
  backdrop: { x: 718, y: 348, scale: 1 },
  strip: { x: 412, y: 354, scale: 0.88 },
};

type RoamState = 'atBed' | 'walkingToGuest' | 'consoling' | 'returningToBed';

export function CafePet({
  activePetId,
  outfitId,
  accessoryId,
  bedId,
  moodActive = false,
  reactionSeq = 0,
  celebrateSeq = 0,
  compactMode = false,
  stageLayout = compactMode ? 'backdrop' : 'lobby',
  onClickPet,
  getGuests,
  onConsoleGuest,
  onPositionChange,
}: CafePetProps) {
  const [hopping, setHopping] = useState(false);
  const [consoling, setConsoling] = useState(false);
  const hopTimerRef = useRef<number | null>(null);
  const lastReactionSeqRef = useRef(reactionSeq);
  const lastCelebrateSeqRef = useRef(celebrateSeq);

  const bedPos = PET_STAGE_COORDS[stageLayout];
  const petGroupRef = useRef<SVGGElement | null>(null);
  const facingGroupRef = useRef<SVGGElement | null>(null);

  const getGuestsRef = useRef(getGuests);
  getGuestsRef.current = getGuests;
  const onConsoleGuestRef = useRef(onConsoleGuest);
  onConsoleGuestRef.current = onConsoleGuest;
  const onPositionChangeRef = useRef(onPositionChange);
  onPositionChangeRef.current = onPositionChange;

  const roamRef = useRef<{
    state: RoamState;
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    targetSlot: number | null;
    facing: 1 | -1;
    walkPhase: number;
    restTimer: number;
    consoleTimer: number;
    lastEmittedX: number;
    lastEmittedY: number;
    cooldowns: Record<number, number>;
  }>({
    state: 'atBed',
    x: bedPos.x,
    y: bedPos.y,
    targetX: bedPos.x,
    targetY: bedPos.y,
    targetSlot: null,
    facing: 1,
    walkPhase: 0,
    restTimer: 2.6,
    consoleTimer: 0,
    lastEmittedX: bedPos.x,
    lastEmittedY: bedPos.y,
    cooldowns: {},
  });

  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `pet-${uid}-${name}`;

  const triggerHop = () => {
    setHopping(true);
    if (hopTimerRef.current !== null) {
      window.clearTimeout(hopTimerRef.current);
    }
    hopTimerRef.current = window.setTimeout(() => {
      setHopping(false);
      hopTimerRef.current = null;
    }, 760);
  };

  useEffect(() => {
    if (reactionSeq > lastReactionSeqRef.current) {
      lastReactionSeqRef.current = reactionSeq;
      if (activePetId) triggerHop();
    }
  }, [reactionSeq, activePetId]);

  useEffect(() => {
    if (celebrateSeq > lastCelebrateSeqRef.current) {
      lastCelebrateSeqRef.current = celebrateSeq;
      if (activePetId) triggerHop();
    }
  }, [celebrateSeq, activePetId]);

  useEffect(() => {
    return () => {
      if (hopTimerRef.current !== null) {
        window.clearTimeout(hopTimerRef.current);
      }
    };
  }, []);

  // Roam smoothly between bed anchor and visible guests to console waiting patrons
  useEffect(() => {
    const anchor = PET_STAGE_COORDS[stageLayout];
    const roam = roamRef.current;
    roam.state = 'atBed';
    roam.x = anchor.x;
    roam.y = anchor.y;
    roam.targetX = anchor.x;
    roam.targetY = anchor.y;
    roam.targetSlot = null;
    roam.facing = 1;
    roam.restTimer = 2.6 + Math.random() * 1.2;
    roam.consoleTimer = 0;
    roam.lastEmittedX = anchor.x;
    roam.lastEmittedY = anchor.y;
    setConsoling(false);

    if (petGroupRef.current) {
      petGroupRef.current.setAttribute(
        'transform',
        `translate(${anchor.x}, ${anchor.y}) scale(${anchor.scale})`
      );
    }
    if (facingGroupRef.current) {
      facingGroupRef.current.setAttribute('transform', 'scale(1, 1)');
    }
    onPositionChangeRef.current?.({ x: anchor.x, y: anchor.y });

    if (!activePetId || typeof window === 'undefined') return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = mq.matches;
    const onMotionChange = () => {
      prefersReduced = mq.matches;
      if (prefersReduced) {
        roam.state = 'atBed';
        roam.x = anchor.x;
        roam.y = anchor.y;
        roam.facing = 1;
        roam.targetSlot = null;
        setConsoling(false);
        if (petGroupRef.current) {
          petGroupRef.current.setAttribute(
            'transform',
            `translate(${anchor.x}, ${anchor.y}) scale(${anchor.scale})`
          );
        }
        if (facingGroupRef.current) {
          facingGroupRef.current.setAttribute('transform', 'scale(1, 1)');
        }
        onPositionChangeRef.current?.({ x: anchor.x, y: anchor.y });
      }
    };
    mq.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();
    const walkSpeed = 72;

    const pickNextGuest = (requireLowPatience: boolean): VisibleGuestPosition | null => {
      const guests = getGuestsRef.current?.() ?? [];
      const eligible = guests.filter((g) => {
        if (g.phase !== 'paused') return false;
        if ((roam.cooldowns[g.slotIndex] ?? 0) > 0) return false;
        if (requireLowPatience && !(g.hasActiveOrder && g.patienceRatio < 0.65)) {
          return false;
        }
        return true;
      });
      if (eligible.length === 0) return null;
      eligible.sort((a, b) => {
        if (a.hasActiveOrder !== b.hasActiveOrder) {
          return a.hasActiveOrder ? -1 : 1;
        }
        return a.patienceRatio - b.patienceRatio;
      });
      return eligible[0] ?? null;
    };

    const targetSpotForGuest = (g: VisibleGuestPosition) => ({
      x: Math.max(44, Math.min(756, g.x + (g.x > 400 ? 34 : -34))),
      y: Math.max(316, Math.min(362, g.y + 18)),
    });

    const emitPosition = (force = false) => {
      const dist = Math.hypot(roam.x - roam.lastEmittedX, roam.y - roam.lastEmittedY);
      if (force || dist >= 6) {
        roam.lastEmittedX = roam.x;
        roam.lastEmittedY = roam.y;
        onPositionChangeRef.current?.({ x: roam.x, y: roam.y });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      for (const key of Object.keys(roam.cooldowns)) {
        const slot = Number(key);
        const nextVal = Math.max(0, (roam.cooldowns[slot] ?? 0) - dt);
        if (nextVal <= 0) delete roam.cooldowns[slot];
        else roam.cooldowns[slot] = nextVal;
      }

      if (!prefersReduced) {
        let trotBob = 0;

        if (roam.state === 'atBed') {
          roam.restTimer -= dt;
          const guests = getGuestsRef.current?.() ?? [];
          const hasNeedyGuest = guests.some(
            (g) =>
              g.phase === 'paused' &&
              g.hasActiveOrder &&
              g.patienceRatio < 0.72 &&
              (roam.cooldowns[g.slotIndex] ?? 0) <= 0
          );
          if (hasNeedyGuest && roam.restTimer > 1.2) {
            roam.restTimer = 1.2;
          }
          if (roam.restTimer <= 0) {
            const target = pickNextGuest(false);
            if (target) {
              const spot = targetSpotForGuest(target);
              roam.targetSlot = target.slotIndex;
              roam.targetX = spot.x;
              roam.targetY = spot.y;
              roam.state = 'walkingToGuest';
            } else {
              roam.restTimer = 1.6;
            }
          }
        } else if (roam.state === 'walkingToGuest') {
          const guests = getGuestsRef.current?.() ?? [];
          const liveGuest = guests.find((g) => g.slotIndex === roam.targetSlot);
          if (!liveGuest || liveGuest.phase === 'leaving') {
            roam.targetSlot = null;
            roam.targetX = anchor.x;
            roam.targetY = anchor.y;
            roam.state = 'returningToBed';
          } else {
            if (liveGuest.phase === 'paused') {
              const spot = targetSpotForGuest(liveGuest);
              roam.targetX = spot.x;
              roam.targetY = spot.y;
            }
            const dx = roam.targetX - roam.x;
            const dy = roam.targetY - roam.y;
            const dist = Math.hypot(dx, dy);
            const step = walkSpeed * dt;
            if (dist <= step) {
              roam.x = roam.targetX;
              roam.y = roam.targetY;
              roam.facing = liveGuest.x >= roam.x ? 1 : -1;
              roam.state = 'consoling';
              roam.consoleTimer = 1.5;
              roam.cooldowns[liveGuest.slotIndex] = 8;
              setConsoling(true);
              triggerHop();
              onConsoleGuestRef.current?.(liveGuest.slotIndex);
              emitPosition(true);
            } else {
              if (Math.abs(dx) > 1) roam.facing = dx >= 0 ? 1 : -1;
              roam.x += (dx / dist) * step;
              roam.y += (dy / dist) * step;
              roam.walkPhase += dt * 11.5;
              trotBob = -Math.abs(Math.sin(roam.walkPhase)) * 3.2;
              emitPosition(false);
            }
          }
        } else if (roam.state === 'consoling') {
          roam.consoleTimer -= dt;
          if (roam.consoleTimer <= 0) {
            setConsoling(false);
            const nextGuest = pickNextGuest(true);
            if (nextGuest) {
              const spot = targetSpotForGuest(nextGuest);
              roam.targetSlot = nextGuest.slotIndex;
              roam.targetX = spot.x;
              roam.targetY = spot.y;
              roam.state = 'walkingToGuest';
            } else {
              roam.targetSlot = null;
              roam.targetX = anchor.x;
              roam.targetY = anchor.y;
              roam.state = 'returningToBed';
            }
          }
        } else if (roam.state === 'returningToBed') {
          const dx = anchor.x - roam.x;
          const dy = anchor.y - roam.y;
          const dist = Math.hypot(dx, dy);
          const step = walkSpeed * dt;
          if (dist <= step) {
            roam.x = anchor.x;
            roam.y = anchor.y;
            roam.facing = 1;
            roam.state = 'atBed';
            roam.restTimer = 2.4 + Math.random() * 1.6;
            emitPosition(true);
          } else {
            if (Math.abs(dx) > 1) roam.facing = dx >= 0 ? 1 : -1;
            roam.x += (dx / dist) * step;
            roam.y += (dy / dist) * step;
            roam.walkPhase += dt * 11.5;
            trotBob = -Math.abs(Math.sin(roam.walkPhase)) * 3.2;
            emitPosition(false);
          }
        }

        if (petGroupRef.current) {
          petGroupRef.current.setAttribute(
            'transform',
            `translate(${roam.x.toFixed(2)}, ${(roam.y + trotBob).toFixed(2)}) scale(${anchor.scale})`
          );
        }
        if (facingGroupRef.current) {
          facingGroupRef.current.setAttribute('transform', `scale(${roam.facing}, 1)`);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [activePetId, stageLayout]);

  if (!activePetId) return null;

  const species = getPetSpeciesById(activePetId);
  if (!species) return null;

  const resolvedOutfit = outfitId || DEFAULT_PET_OUTFIT_ID;
  const resolvedAccessory = accessoryId || DEFAULT_PET_ACCESSORY_ID;
  const resolvedBed = bedId || DEFAULT_PET_BED_ID;
  const interactive = !compactMode && Boolean(onClickPet);
  const petHappy = hopping || consoling;

  return (
    <>
      <defs>
        <radialGradient id={id('mood-aura')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.6" />
          <stop offset="65%" stopColor="#FF9BB8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFE08A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('throne-velvet')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A82D4F" />
          <stop offset="100%" stopColor="#69162D" />
        </linearGradient>
        <linearGradient id={id('latte-cup')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FAF2E4" />
          <stop offset="100%" stopColor="#D7C3A5" />
        </linearGradient>
      </defs>

      {/* ==================== STATIONARY BED ANCHOR ==================== */}
      <g
        transform={`translate(${bedPos.x}, ${bedPos.y}) scale(${bedPos.scale})`}
        style={{ pointerEvents: 'none' }}
      >
        {/* BED LAYER */}
        {resolvedBed === 'bed-basket' && (
          <g data-pet-bed="bed-basket">
            <ellipse cx="0" cy="5" rx="30" ry="10" fill="#B57B45" stroke="#5A3718" strokeWidth="2" />
          <path
            d="M-28 2 Q0 12 28 2 L25 11 Q0 18 -25 11 Z"
            fill="#9A6434"
            stroke="#4A2B11"
            strokeWidth="1.8"
          />
          <line x1="-16" y1="6" x2="-14" y2="12" stroke="#5A3718" strokeWidth="1.3" />
          <line x1="0" y1="8" x2="0" y2="14" stroke="#5A3718" strokeWidth="1.3" />
          <line x1="16" y1="6" x2="14" y2="12" stroke="#5A3718" strokeWidth="1.3" />
          <ellipse cx="0" cy="3" rx="24" ry="7" fill="#F5E8D0" stroke="#C9B28E" strokeWidth="1.2" />
        </g>
      )}

      {resolvedBed === 'bed-latte' && (
        <g data-pet-bed="bed-latte">
          <path
            d="M24 -4 C34 -4 34 8 24 8"
            fill="none"
            stroke="#FAF2E4"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M-28 -4 L28 -4 L23 12 Q0 18 -23 12 Z"
            fill={`url(#${id('latte-cup')})`}
            stroke="#593B25"
            strokeWidth="2"
          />
          <ellipse cx="0" cy="-4" rx="28" ry="8" fill="#E8C69B" stroke="#593B25" strokeWidth="1.8" />
          <ellipse cx="0" cy="-3.5" rx="23" ry="6" fill="#FFF8EC" />
          <path
            d="M0 0 C-5 -3 -7 -6 -3.5 -7.5 C-1.5 -8.5 0 -7 0 -5.5 C0 -7 1.5 -8.5 3.5 -7.5 C7 -6 5 -3 0 0 Z"
            fill="#C77B42"
            fillOpacity="0.6"
          />
        </g>
      )}

      {resolvedBed === 'bed-box' && (
        <g data-pet-bed="bed-box">
          <polygon
            points="-30,-4 30,-4 26,13 -26,13"
            fill="#BA8853"
            stroke="#5E3D1C"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="-30,-4 -36,-10 24,-10 30,-4"
            fill="#D4A36E"
            stroke="#5E3D1C"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="-23" y="-3" width="46" height="8" rx="3" fill="#E5CEAC" />
          <text
            x="0"
            y="8.5"
            textAnchor="middle"
            fill="#4A2C14"
            fontSize="6"
            fontWeight="800"
            letterSpacing="1.2"
          >
            ROASTERY
          </text>
        </g>
      )}

      {resolvedBed === 'bed-throne' && (
        <g data-pet-bed="bed-throne">
          <ellipse
            cx="0"
            cy="3"
            rx="33"
            ry="11"
            fill={`url(#${id('throne-velvet')})`}
            stroke="#F4C75E"
            strokeWidth="2.2"
          />
          <ellipse cx="0" cy="0" rx="26" ry="7.5" fill="#C43B61" stroke="#F6D57A" strokeWidth="1.2" />
          <circle cx="-28" cy="7" r="3" fill="#F4C75E" />
          <circle cx="28" cy="7" r="3" fill="#F4C75E" />
          <circle cx="0" cy="11" r="2.8" fill="#F4C75E" />
        </g>
      )}
      </g>

      {/* ==================== ROAMING PET COMPANION ==================== */}
      <g
        ref={petGroupRef}
        data-testid="cafe-pet"
        data-pet-id={activePetId}
        transform={`translate(${bedPos.x}, ${bedPos.y}) scale(${bedPos.scale})`}
        className={interactive ? 'cursor-pointer' : undefined}
        style={interactive ? undefined : { pointerEvents: 'none' }}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? `Cheer ${species.name}` : undefined}
        onClick={
          interactive
            ? (e) => {
                e.stopPropagation();
                triggerHop();
                onPositionChangeRef.current?.({
                  x: roamRef.current.x,
                  y: roamRef.current.y,
                });
                onClickPet?.();
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerHop();
                  onPositionChangeRef.current?.({
                    x: roamRef.current.x,
                    y: roamRef.current.y,
                  });
                  onClickPet?.();
                }
              }
            : undefined
        }
      >
        {/* Floor shadow & optional warm mood aura */}
        <ellipse cx="0" cy="8" rx="22" ry="6" fill="#120905" fillOpacity="0.38" />
        {moodActive && (
          <ellipse
            cx="0"
            cy="-12"
            rx="44"
            ry="28"
            fill={`url(#${id('mood-aura')})`}
            pointerEvents="none"
          />
        )}

        <g ref={facingGroupRef} transform="scale(1, 1)">
          {/* PET SILHOUETTE + OUTFIT + ACCESSORY */}
          <g className={hopping ? 'bc-pet-hop' : consoling ? 'bc-pet-nuzzle' : 'bc-pet-breathe'}>
        {/* Species 1: Mochi the Calico Cat */}
        {activePetId === 'cat' && (
          <g>
            {/* Swishing Calico Tail */}
            <path
              className="bc-pet-tail"
              d="M15 -6 Q27 -16 24 -27"
              fill="none"
              stroke="#FFF6E8"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              className="bc-pet-tail"
              d="M21 -16 Q26 -22 24 -27"
              fill="none"
              stroke="#E68A3E"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Sitting Body */}
            <ellipse cx="0" cy="-12" rx="15.5" ry="14.5" fill="#FFF7EB" stroke="#362218" strokeWidth="1.9" />
            {/* Calico Coat Patches */}
            <path d="M-12 -18 C-6 -20 -4 -11 -11 -7 C-14 -10 -14 -15 -12 -18 Z" fill="#E68A3E" />
            <path d="M6 -14 C12 -16 14 -8 9 -4 C5 -6 4 -11 6 -14 Z" fill="#4A2F23" />
            {/* Paws */}
            <ellipse cx="-6" cy="-1" rx="4.5" ry="3" fill="#FFF7EB" stroke="#362218" strokeWidth="1.5" />
            <ellipse cx="6" cy="-1" rx="4.5" ry="3" fill="#FFF7EB" stroke="#362218" strokeWidth="1.5" />
            {/* Pointed Ears */}
            <polygon points="-14,-30 -16,-43 -4,-35" fill="#E68A3E" stroke="#362218" strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="14,-30 16,-43 4,-35" fill="#4A2F23" stroke="#362218" strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="-12,-32 -13,-39 -6,-35" fill="#FFB3C1" />
            <polygon points="12,-32 13,-39 6,-35" fill="#FFB3C1" />
            {/* Head */}
            <circle cx="0" cy="-27" r="14.5" fill="#FFF7EB" stroke="#362218" strokeWidth="1.9" />
            <path d="M-12 -33 C-7 -41 2 -40 4 -34 C-2 -31 -8 -31 -12 -33 Z" fill="#E68A3E" />
            {/* Eyes, Nose & Whiskers */}
            {petHappy ? (
              <g fill="none" stroke="#2D1B12" strokeWidth="1.7" strokeLinecap="round">
                <path d="M-7 -28 Q-5 -31 -3 -28" />
                <path d="M3 -28 Q5 -31 7 -28" />
              </g>
            ) : (
              <g>
                <circle cx="-5.2" cy="-27.5" r="1.8" fill="#2D1B12" />
                <circle cx="5.2" cy="-27.5" r="1.8" fill="#2D1B12" />
                <circle cx="-4.6" cy="-28.1" r="0.6" fill="#FFFFFF" />
                <circle cx="5.8" cy="-28.1" r="0.6" fill="#FFFFFF" />
              </g>
            )}
            <polygon points="-2,-24 2,-24 0,-21.8" fill="#F2849B" />
            <path d="M-3 -21 Q0 -19.2 3 -21" fill="none" stroke="#362218" strokeWidth="1.3" strokeLinecap="round" />
            <g stroke="#5A3E30" strokeWidth="1" strokeLinecap="round">
              <line x1="-9" y1="-24" x2="-17" y2="-25" />
              <line x1="-9" y1="-22" x2="-17" y2="-21.5" />
              <line x1="9" y1="-24" x2="17" y2="-25" />
              <line x1="9" y1="-22" x2="17" y2="-21.5" />
            </g>
          </g>
        )}

        {/* Species 2: Biscuit the Corgi */}
        {activePetId === 'dog' && (
          <g>
            {/* Wagging Stubby Tail */}
            <ellipse
              className="bc-pet-tail"
              cx="16"
              cy="-12"
              rx="6"
              ry="4"
              fill="#E5A254"
              stroke="#3D2414"
              strokeWidth="1.6"
            />
            {/* Body */}
            <ellipse cx="0" cy="-12" rx="16.5" ry="14" fill="#E5A254" stroke="#3D2414" strokeWidth="1.9" />
            {/* Cream Chest */}
            <ellipse cx="0" cy="-10" rx="8.5" ry="10.5" fill="#FFF7E8" />
            {/* Paws */}
            <ellipse cx="-6.5" cy="-1" rx="4.8" ry="3" fill="#FFF7E8" stroke="#3D2414" strokeWidth="1.5" />
            <ellipse cx="6.5" cy="-1" rx="4.8" ry="3" fill="#FFF7E8" stroke="#3D2414" strokeWidth="1.5" />
            {/* Upright Corgi Ears */}
            <path d="M-13 -31 L-17 -45 L-5 -37 Z" fill="#E5A254" stroke="#3D2414" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M13 -31 L17 -45 L5 -37 Z" fill="#E5A254" stroke="#3D2414" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M-12 -33 L-14 -41 L-7 -36 Z" fill="#F7B2BD" />
            <path d="M12 -33 L14 -41 L7 -36 Z" fill="#F7B2BD" />
            {/* Head + White Blaze */}
            <circle cx="0" cy="-27" r="14.5" fill="#E5A254" stroke="#3D2414" strokeWidth="1.9" />
            <ellipse cx="0" cy="-22.5" rx="8" ry="6.2" fill="#FFF7E8" />
            <path d="M-2.2 -39 L2.2 -39 L3 -28 L-3 -28 Z" fill="#FFF7E8" />
            {/* Eyes, Nose & Happy Tongue */}
            {petHappy ? (
              <g fill="none" stroke="#2D1B12" strokeWidth="1.7" strokeLinecap="round">
                <path d="M-7.5 -28.5 Q-5.5 -31.5 -3.5 -28.5" />
                <path d="M3.5 -28.5 Q5.5 -31.5 7.5 -28.5" />
              </g>
            ) : (
              <g>
                <circle cx="-5.5" cy="-28.5" r="1.9" fill="#2A170D" />
                <circle cx="5.5" cy="-28.5" r="1.9" fill="#2A170D" />
                <circle cx="-4.9" cy="-29.1" r="0.65" fill="#FFFFFF" />
                <circle cx="6.1" cy="-29.1" r="0.65" fill="#FFFFFF" />
              </g>
            )}
            <ellipse cx="0" cy="-24.2" rx="3" ry="2.1" fill="#2A170D" />
            <path d="M-3.2 -21 Q0 -19 3.2 -21" fill="none" stroke="#2A170D" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M-2 -20 L2 -20 L1.6 -16.8 Q0 -15.4 -1.6 -16.8 Z" fill="#FF7E98" />
          </g>
        )}

        {/* Species 3: Bongo the Barista Monkey */}
        {activePetId === 'monkey' && (
          <g>
            {/* Curling Animated Tail */}
            <path
              className="bc-pet-tail"
              d="M14 -6 Q27 -10 26 -22 Q25 -29 20 -27"
              fill="none"
              stroke="#7A492B"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Body */}
            <ellipse cx="0" cy="-12" rx="14.5" ry="14" fill="#7A492B" stroke="#2D190D" strokeWidth="1.9" />
            <ellipse cx="0" cy="-11" rx="8.5" ry="10" fill="#F0CFA8" />
            {/* Paws */}
            <ellipse cx="-6.5" cy="-1" rx="4.5" ry="2.8" fill="#F0CFA8" stroke="#2D190D" strokeWidth="1.5" />
            <ellipse cx="6.5" cy="-1" rx="4.5" ry="2.8" fill="#F0CFA8" stroke="#2D190D" strokeWidth="1.5" />
            {/* Round Side Ears */}
            <circle cx="-15" cy="-28" r="5.5" fill="#7A492B" stroke="#2D190D" strokeWidth="1.7" />
            <circle cx="-15" cy="-28" r="3" fill="#F0CFA8" />
            <circle cx="15" cy="-28" r="5.5" fill="#7A492B" stroke="#2D190D" strokeWidth="1.7" />
            <circle cx="15" cy="-28" r="3" fill="#F0CFA8" />
            {/* Head + Tan Mask */}
            <circle cx="0" cy="-27" r="14" fill="#7A492B" stroke="#2D190D" strokeWidth="1.9" />
            <ellipse cx="0" cy="-22.5" rx="10.5" ry="7.2" fill="#F0CFA8" />
            <circle cx="-4.2" cy="-28.5" r="5.2" fill="#F0CFA8" />
            <circle cx="4.2" cy="-28.5" r="5.2" fill="#F0CFA8" />
            {/* Eyes & Smile */}
            {petHappy ? (
              <g fill="none" stroke="#24130A" strokeWidth="1.7" strokeLinecap="round">
                <path d="M-6.5 -28.5 Q-4.5 -31.5 -2.5 -28.5" />
                <path d="M2.5 -28.5 Q4.5 -31.5 6.5 -28.5" />
              </g>
            ) : (
              <g>
                <circle cx="-4.5" cy="-28.5" r="1.8" fill="#24130A" />
                <circle cx="4.5" cy="-28.5" r="1.8" fill="#24130A" />
                <circle cx="-3.9" cy="-29.1" r="0.6" fill="#FFFFFF" />
                <circle cx="5.1" cy="-29.1" r="0.6" fill="#FFFFFF" />
              </g>
            )}
            <circle cx="-1.5" cy="-24" r="0.9" fill="#4A2B18" />
            <circle cx="1.5" cy="-24" r="0.9" fill="#4A2B18" />
            <path d="M-4.5 -21 Q0 -17.5 4.5 -21" fill="none" stroke="#2D190D" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {/* ==================== OUTFIT LAYER ==================== */}
        {resolvedOutfit === 'outfit-apron' && (
          <g data-pet-outfit="outfit-apron">
            <path
              d="M-9 -17 L9 -17 L11 -3 L-11 -3 Z"
              fill="#F5EAD6"
              stroke="#5A3921"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <line x1="-10" y1="-17" x2="10" y2="-17" stroke="#7A4F2F" strokeWidth="2.2" />
            <circle cx="5.5" cy="-12" r="2" fill="#E6B450" stroke="#7A4F2F" strokeWidth="0.8" />
          </g>
        )}

        {resolvedOutfit === 'outfit-sweater' && (
          <g data-pet-outfit="outfit-sweater">
            <path
              d="M-13.5 -16 C-10 -19 10 -19 13.5 -16 L14 -5 C8 -3 -8 -3 -14 -5 Z"
              fill="#E7D8C1"
              stroke="#6E543C"
              strokeWidth="1.5"
            />
            <line x1="-6" y1="-16" x2="-6" y2="-5" stroke="#CBB597" strokeWidth="1.4" strokeDasharray="2 1.5" />
            <line x1="0" y1="-17" x2="0" y2="-4" stroke="#CBB597" strokeWidth="1.4" strokeDasharray="2 1.5" />
            <line x1="6" y1="-16" x2="6" y2="-5" stroke="#CBB597" strokeWidth="1.4" strokeDasharray="2 1.5" />
          </g>
        )}

        {resolvedOutfit === 'outfit-bandana' && (
          <g data-pet-outfit="outfit-bandana">
            <path
              d="M-11 -17 L11 -17 L0 -6 Z"
              fill="#C93B46"
              stroke="#5E151B"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="-3" cy="-14" r="1.1" fill="#FCE8D5" />
            <circle cx="3" cy="-14" r="1.1" fill="#FCE8D5" />
            <circle cx="0" cy="-10.5" r="1.1" fill="#FCE8D5" />
          </g>
        )}

        {/* ==================== ACCESSORY LAYER ==================== */}
        {resolvedAccessory === 'acc-glasses' && (
          <g data-pet-accessory="acc-glasses" fill="none" stroke="#4A2A16" strokeWidth="1.6">
            <circle cx="-5.2" cy="-28" r="4.1" fill="rgba(255,255,255,0.18)" />
            <circle cx="5.2" cy="-28" r="4.1" fill="rgba(255,255,255,0.18)" />
            <line x1="-1.1" y1="-28" x2="1.1" y2="-28" />
          </g>
        )}

        {resolvedAccessory === 'acc-bowtie' && (
          <g data-pet-accessory="acc-bowtie">
            <polygon points="-7,-18 -1,-15 -7,-12" fill="#237A57" stroke="#0F3D2A" strokeWidth="1.1" />
            <polygon points="7,-18 1,-15 7,-12" fill="#237A57" stroke="#0F3D2A" strokeWidth="1.1" />
            <circle cx="0" cy="-15" r="2" fill="#32A877" stroke="#0F3D2A" strokeWidth="1.1" />
          </g>
        )}

        {resolvedAccessory === 'acc-chefhat' && (
          <g data-pet-accessory="acc-chefhat">
            <path
              d="M-8 -40 C-13 -48 -5 -54 0 -51 C5 -54 13 -48 8 -40 Z"
              fill="#FFFDF8"
              stroke="#4A3525"
              strokeWidth="1.5"
            />
            <rect x="-8" y="-42" width="16" height="4.5" rx="1.5" fill="#F2E6D4" stroke="#4A3525" strokeWidth="1.3" />
          </g>
        )}

        {resolvedAccessory === 'acc-sprout' && (
          <g data-pet-accessory="acc-sprout">
            <path d="M0 -40 Q0 -48 1 -50" fill="none" stroke="#36804A" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="-3.5" cy="-49" rx="4.2" ry="2.4" transform="rotate(-28 -3.5 -49)" fill="#58C472" stroke="#225730" strokeWidth="1" />
            <ellipse cx="4.5" cy="-49.5" rx="4.2" ry="2.4" transform="rotate(24 4.5 -49.5)" fill="#70D988" stroke="#225730" strokeWidth="1" />
          </g>
        )}
      </g>
      </g>

      {/* ==================== HEART / SPARKLE BURST ==================== */}
      {(petHappy || moodActive) && (
        <g className={petHappy ? 'bc-pet-burst' : 'animate-float-gentle'} pointerEvents="none">
          <path
            d="M0 -56 C-4.2 -59 -6 -62.2 -3.2 -64.2 C-1.5 -65.4 0 -64 0 -62.6 C0 -64 1.5 -65.4 3.2 -64.2 C6 -62.2 4.2 -59 0 -56 Z"
            fill="#FF7499"
            stroke="#FFF4F7"
            strokeWidth="0.9"
          />
          {petHappy && (
            <>
              <path
                d="M-16 -48 L-14.5 -44.5 L-11 -43 L-14.5 -41.5 L-16 -38 L-17.5 -41.5 L-21 -43 L-17.5 -44.5 Z"
                fill="#FFE07D"
              />
              <path
                d="M16 -52 L17.2 -49 L20 -47.8 L17.2 -46.5 L16 -43.5 L14.8 -46.5 L12 -47.8 L14.8 -49 Z"
                fill="#FFE07D"
              />
            </>
          )}
        </g>
      )}
      </g>
    </>
  );
}
