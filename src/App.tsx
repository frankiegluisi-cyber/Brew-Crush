import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coffee,
  Lock,
  Maximize2,
  Minimize2,
  Music,
  Paintbrush,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Star,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SoundEngine } from './audio/SoundEngine';
import type {
  CustomerOrderFulfilledEvent,
  MatchedDrinkBatchEvent,
} from './components/CafeCustomers';
import { CafeLobbyScene } from './components/CafeLobbyScene';
import { DecoratorShop } from './components/DecoratorShop';
import { MatchBoard } from './components/MatchBoard';
import { GuideModal, LeaderboardModal, ResultModal } from './components/Modals';
import { ThemeBackground } from './components/ThemeBackground';
import {
  getDrinkMetaForLevel,
  getTargetIconDataUriForLevel,
} from './data/drinkSets';
import {
  DAILY_RUSH_LEVEL_ID,
  getDailyRushLevel,
  getLevelById,
  LEVELS,
} from './data/levels';
import {
  getPetItemById,
  getPetSpeciesById,
  isValidPetSpeciesId,
  type PetId,
} from './data/petCatalog';
import { getSatisfactionItemById } from './data/satisfactionCatalog';
import { computeActiveCafeStats } from './game/decorStats';
import { computePetBonusStats } from './game/petStats';
import { LeaderboardService } from './services/LeaderboardService';
import type {
  AppView,
  AudioSettings,
  DecorCategory,
  DrinkType,
  LevelEndSummary,
  LiveHudState,
  NpcSignal,
  SaveData,
  SeatingArrangement,
  TargetKey,
  ThemeName,
} from './types/game';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => LeaderboardService.load());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const soundRef = useRef<SoundEngine | null>(null);
  if (!soundRef.current) {
    soundRef.current = new SoundEngine(save.audio);
  }
  const sound = soundRef.current;

  const [view, setView] = useState<AppView>('lobby');
  const [decoratorInitialCategory, setDecoratorInitialCategory] =
    useState<DecorCategory>('espressoBar');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [runKey, setRunKey] = useState<number>(1);
  const [currentTrackName, setCurrentTrackName] = useState<string>(() =>
    sound.getCurrentTrackName()
  );

  const [hud, setHud] = useState<LiveHudState>(() => {
    const lv = getLevelById(1);
    return {
      movesLeft: lv.moves,
      score: 0,
      targetsCollected: {},
      lastBumpedTarget: null,
      bumpSeq: 0,
      fsmState: 'IDLE',
      comboCount: 0,
    };
  });

  const [levelEndSummary, setLevelEndSummary] = useState<LevelEndSummary | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showAudioMixer, setShowAudioMixer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Live café & NPC customer reaction state driven by MatchBoard matches/combos
  const [cafeReaction, setCafeReaction] = useState<{
    seq: number;
    intensity: number;
    color: string;
  }>({ seq: 0, intensity: 1, color: '#F6BD60' });

  // Live customer bonus drink order events & fulfilled tip bonuses
  const [matchedDrinkEvent, setMatchedDrinkEvent] =
    useState<MatchedDrinkBatchEvent | null>(null);
  const [customerBonus, setCustomerBonus] = useState<{
    seq: number;
    score: number;
    moves: number;
  } | null>(null);
  const [npcSignal, setNpcSignal] = useState<NpcSignal | null>(null);
  const [goldenTipActive, setGoldenTipActive] = useState(false);
  const [petCelebrateSeq, setPetCelebrateSeq] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? Boolean(
          document.fullscreenElement ||
            (document as Document & { webkitFullscreenElement?: Element | null })
              .webkitFullscreenElement
        )
      : false
  );
  const autoFullscreenAttemptedRef = useRef(false);

  const runTipBonusRef = useRef(0);
  const runAutoBrewBonusRef = useRef(0);
  const runBonusMovesRef = useRef(0);

  const emitNpcSignal = useCallback(
    (kind: NpcSignal['kind'], label?: string) => {
      setNpcSignal((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        kind,
        label,
      }));
    },
    []
  );

  // Track wide desktop landscape (>= 1024px) vs portrait/tablet Café Counter Strip stage
  const [isDesktopStage, setIsDesktopStage] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktopStage(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Arrival pulse sequence per Order Ticket target badge when flying objective lands
  const [arrivePulse, setArrivePulse] = useState<{
    target: TargetKey | null;
    seq: number;
  }>({ target: null, seq: 0 });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const requestAppFullscreen = useCallback(
    async (isAutoAttempt: boolean) => {
      try {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null;
        };
        if (document.fullscreenElement || doc.webkitFullscreenElement) return;
        const el = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        };
        const fn = el.requestFullscreen ?? el.webkitRequestFullscreen;
        if (typeof fn !== 'function') {
          showToast('Fullscreen is not supported in this browser.');
          return;
        }
        await fn.call(el);
      } catch {
        showToast(
          isAutoAttempt
            ? 'Fullscreen was blocked — tap the expand button anytime.'
            : 'Fullscreen was blocked by your browser.'
        );
      }
    },
    [showToast]
  );

  const handleToggleFullscreen = useCallback(async () => {
    sound.unlock();
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        const exitFn = document.exitFullscreen ?? doc.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          await exitFn.call(document);
        }
      } else {
        await requestAppFullscreen(false);
      }
    } catch {
      showToast('Could not toggle fullscreen.');
    }
  }, [sound, requestAppFullscreen, showToast]);

  // Mirror view/modal state onto body for clean inspection & support ?autostart=1
  useEffect(() => {
    document.body.dataset.state = levelEndSummary ? 'gameover' : view;
  }, [view, levelEndSummary]);

  const handleMatchReaction = useCallback(
    (reaction: { intensity: number; color: string; comboCount: number }) => {
      setCafeReaction((prev) => ({
        seq: prev.seq + 1,
        intensity: reaction.intensity,
        color: reaction.color,
      }));
    },
    []
  );

  const handleTargetArrive = useCallback((target: TargetKey) => {
    setArrivePulse((prev) => ({ target, seq: prev.seq + 1 }));
  }, []);

  const handleDrinksMatched = useCallback(
    (counts: Partial<Record<DrinkType, number>>) => {
      setMatchedDrinkEvent((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        counts,
      }));
    },
    []
  );

  const handleCustomerOrderFulfilled = useCallback(
    (event: CustomerOrderFulfilledEvent) => {
      const heartsEarned = event.heartsEarned ?? (event.isGoldenTip ? 2 : 1);
      sound.playCustomerTip(event.bonusMove > 0);
      runTipBonusRef.current += event.bonusScore;
      runBonusMovesRef.current += event.bonusMove;
      setSave((prev) => LeaderboardService.awardSatisfactionHearts(prev, heartsEarned));
      showToast(
        event.isGoldenTip
          ? `Golden Tip! +${heartsEarned} Guest Love Hearts ♥`
          : `Order served! +${heartsEarned} Guest Love Heart ♥`
      );
      setCustomerBonus((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        score: event.bonusScore,
        moves: event.bonusMove,
      }));
      setCafeReaction((prev) => ({
        seq: prev.seq + 1,
        intensity: 3,
        color: '#FFE07D',
      }));
    },
    [sound, showToast]
  );

  // Unlock Web Audio cleanly on first user interaction anywhere in app & dispose on unmount
  useEffect(() => {
    const handleFirstGesture = () => {
      sound.unlock();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      sound.dispose();
    };
  }, [sound]);

  const todayRushKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const activeLevel = useMemo(
    () =>
      activeLevelId === DAILY_RUSH_LEVEL_ID
        ? getDailyRushLevel(todayRushKey)
        : getLevelById(activeLevelId),
    [activeLevelId, todayRushKey]
  );
  const totalStarsEarned = useMemo(
    () => LeaderboardService.getTotalStarsEarned(save),
    [save]
  );
  const maxStars = LeaderboardService.getMaxPossibleStars();
  const spentStars = useMemo(() => LeaderboardService.getSpentStars(save), [save]);
  const availableStars = useMemo(
    () => LeaderboardService.getAvailableStars(save),
    [save]
  );
  const totalScore = useMemo(() => LeaderboardService.getTotalScore(save), [save]);
  const sortedLeaderboard = useMemo(
    () => LeaderboardService.getSortedLeaderboard(save),
    [save]
  );
  const petBonusStats = useMemo(
    () => computePetBonusStats(save),
    [
      save.activePetId,
      save.petOutfitId,
      save.petAccessoryId,
      save.petBedId,
      save.petMoodShift,
    ]
  );
  const activeCafeStats = useMemo(
    () =>
      computeActiveCafeStats(
        save.cafeLayout,
        save.ownedDecorIds,
        save.autoBrewLevel ?? 0,
        petBonusStats
      ),
    [save.cafeLayout, save.ownedDecorIds, save.autoBrewLevel, petBonusStats]
  );
  const activePetId: PetId | null = isValidPetSpeciesId(save.activePetId)
    ? save.activePetId
    : null;

  // Next recommended playable level for quick-play CTA
  const nextPlayableLevelId = useMemo(() => {
    for (const lvl of LEVELS) {
      if (!save.levelProgress[lvl.id]?.completed) return lvl.id;
    }
    return LEVELS[LEVELS.length - 1].id;
  }, [save.levelProgress]);

  const activeTheme: ThemeName = view === 'playing' ? activeLevel.theme : 'lobby';

  // Audio Settings Updater
  const updateAudioSettings = (partial: Partial<AudioSettings>) => {
    sound.unlock();
    const nextAudio: AudioSettings = { ...save.audio, ...partial };
    sound.updateSettings(nextAudio);
    setSave((prev) => LeaderboardService.updateAudio(prev, nextAudio));
  };

  const handleCycleTrack = () => {
    sound.unlock();
    const name = sound.cycleTrackForNewLevel();
    setCurrentTrackName(name);
    showToast(`Now Playing: ${name}`);
  };

  // Start or Replay Level (automatically cycles lo-fi music track 1 -> 2 -> 3 -> 1)
  const startLevel = useCallback(
    (levelId: number, options?: { fromUserGesture?: boolean }) => {
      sound.unlock();
      if (options?.fromUserGesture !== false && !autoFullscreenAttemptedRef.current) {
        autoFullscreenAttemptedRef.current = true;
        void requestAppFullscreen(true);
      }
      const nextTrack = sound.cycleTrackForNewLevel();
      setCurrentTrackName(nextTrack);
      setActiveLevelId(levelId);
      setLevelEndSummary(null);
      setGoldenTipActive(false);
      runTipBonusRef.current = 0;
      runAutoBrewBonusRef.current = 0;
      runBonusMovesRef.current = activeCafeStats.bonusMoves;
      const cfg =
        levelId === DAILY_RUSH_LEVEL_ID
          ? getDailyRushLevel(todayRushKey)
          : getLevelById(levelId);
      setHud({
        movesLeft: cfg.moves + activeCafeStats.bonusMoves,
        score: 0,
        targetsCollected: {},
        lastBumpedTarget: null,
        bumpSeq: 0,
        fsmState: 'IDLE',
        comboCount: 0,
      });
      setRunKey((k) => k + 1);
      setView('playing');
    },
    [sound, activeCafeStats.bonusMoves, todayRushKey, requestAppFullscreen]
  );

  // Support ?autostart=1 (and optional ?level=N) for instant launch into active gameplay
  const autostartRanRef = useRef(false);
  useEffect(() => {
    if (autostartRanRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartRanRef.current = true;
      const lvlParam = Number(params.get('level'));
      const targetLvl =
        Number.isFinite(lvlParam) && lvlParam >= 1 && lvlParam <= LEVELS.length
          ? lvlParam
          : 1;
      startLevel(targetLvl, { fromUserGesture: false });
    }
  }, [startLevel]);

  const handleLevelFinish = useCallback(
    (result: {
      won: boolean;
      score: number;
      stars: number;
      movesRemaining: number;
      bonusPoints: number;
      decorBonusPoints?: number;
      autoBrewBonusPoints?: number;
      petBonusPoints?: number;
      bonusMovesGranted?: number;
    }) => {
      const breakdown = {
        decorBonusPoints: result.decorBonusPoints ?? 0,
        autoBrewBonusPoints:
          result.autoBrewBonusPoints ?? runAutoBrewBonusRef.current,
        tipBonusPoints: runTipBonusRef.current,
        petBonusPoints: result.petBonusPoints ?? 0,
        bonusMovesGranted:
          result.bonusMovesGranted ?? runBonusMovesRef.current,
      };

      if (result.won) {
        if (activeLevelId === DAILY_RUSH_LEVEL_ID) {
          const dailyRec = LeaderboardService.recordDailyRushScore(
            saveRef.current,
            todayRushKey,
            result.score
          );
          const finalSave =
            (dailyRec.nextSave.petMoodShift ?? 0) > 0
              ? LeaderboardService.consumePetMoodShift(dailyRec.nextSave)
              : dailyRec.nextSave;
          setSave(finalSave);
          setLevelEndSummary({
            won: true,
            levelId: activeLevelId,
            score: result.score,
            stars: result.stars,
            previousBestStars: 0,
            newlyEarnedStars: 0,
            movesRemaining: result.movesRemaining,
            bonusPoints: result.bonusPoints,
            isNewBestScore: dailyRec.isNewBestDaily,
            ...breakdown,
          });
          return;
        }

        const rec = LeaderboardService.recordLevelCompletion(
          saveRef.current,
          activeLevelId,
          result.score,
          result.stars
        );
        const finalSave =
          (rec.nextSave.petMoodShift ?? 0) > 0
            ? LeaderboardService.consumePetMoodShift(rec.nextSave)
            : rec.nextSave;
        setSave(finalSave);
        setLevelEndSummary({
          won: true,
          levelId: activeLevelId,
          score: result.score,
          stars: result.stars,
          previousBestStars: rec.previousBestStars,
          newlyEarnedStars: rec.newlyEarnedStars,
          movesRemaining: result.movesRemaining,
          bonusPoints: result.bonusPoints,
          isNewBestScore: rec.isNewBestScore,
          ...breakdown,
        });
      } else {
        if ((saveRef.current.petMoodShift ?? 0) > 0) {
          setSave(LeaderboardService.consumePetMoodShift(saveRef.current));
        }
        setLevelEndSummary({
          won: false,
          levelId: activeLevelId,
          score: result.score,
          stars: 0,
          previousBestStars: saveRef.current.levelProgress[activeLevelId]?.stars ?? 0,
          newlyEarnedStars: 0,
          movesRemaining: 0,
          bonusPoints: 0,
          isNewBestScore: false,
          ...breakdown,
        });
      }
    },
    [activeLevelId, todayRushKey]
  );

  // Café Decorator Actions
  const openDecoratorAt = (category: DecorCategory = 'espressoBar') => {
    sound.unlock();
    sound.playDecorEquip();
    setDecoratorInitialCategory(category);
    setLevelEndSummary(null);
    setView('decorator');
  };

  const handlePurchaseDecor = (decorId: string) => {
    sound.unlock();
    const res = LeaderboardService.purchaseDecor(save, decorId);
    if (!res.ok) {
      showToast(res.reason ?? 'Not enough Stars yet!');
      sound.playInvalidSwap();
      return;
    }
    sound.playDecorPurchase();
    setSave(res.nextSave);
    emitNpcSignal('purchase', 'New Decor!');
    showToast('Unlocked & placed in your café!');
  };

  const handlePurchaseAutoBrew = () => {
    sound.unlock();
    const res = LeaderboardService.purchaseAutoBrewUpgrade(save);
    if (!res.ok) {
      showToast(res.reason ?? 'Not enough Stars yet!');
      sound.playInvalidSwap();
      return;
    }
    sound.playDecorPurchase();
    setSave(res.nextSave);
    emitNpcSignal('purchase', `Auto-Brew Lv ${res.nextSave.autoBrewLevel ?? 0}`);
    showToast(`Auto-Brew Station upgraded to Lv ${res.nextSave.autoBrewLevel ?? 0}!`);
  };

  const handlePurchaseAbility = (abilityId: string) => {
    sound.unlock();
    const res = LeaderboardService.purchaseAbility(save, abilityId);
    if (!res.ok) {
      showToast(res.reason ?? 'Not enough Stars yet!');
      sound.playInvalidSwap();
      return;
    }
    sound.playDecorPurchase();
    setSave(res.nextSave);
    emitNpcSignal('purchase', 'Ability Unlocked!');
    showToast('Barista ability unlocked!');
  };

  const handleAutoBrewPour = useCallback(
    (info: { cupsPoured: number; zappedIce: boolean; drink?: DrinkType }) => {
      runAutoBrewBonusRef.current += info.cupsPoured * 90;
      emitNpcSignal('autobrew', `Auto-Brew +${info.cupsPoured}`);
      setCafeReaction((prev) => ({
        seq: prev.seq + 1,
        intensity: info.zappedIce ? 3 : 2,
        color: '#FFE07D',
      }));
    },
    [emitNpcSignal]
  );

  const handleSelectPetSpecies = (petId: PetId) => {
    sound.unlock();
    const wasOwned = (save.ownedPetIds ?? []).includes(petId);
    const res = LeaderboardService.purchaseOrEquipPetSpecies(save, petId);
    if (!res.ok) {
      showToast(res.reason ?? 'Not enough Stars yet!');
      sound.playInvalidSwap();
      return;
    }
    if (wasOwned) sound.playDecorEquip();
    else sound.playDecorPurchase();
    setSave(res.nextSave);
    setPetCelebrateSeq((s) => s + 1);
    const species = getPetSpeciesById(petId);
    emitNpcSignal('pet', species ? `${species.name}!` : 'New Pet!');
    showToast(
      wasOwned
        ? `${species?.name ?? 'Companion'} is now greeting guests!`
        : `Adopted ${species?.name ?? 'Companion'}!`
    );
  };

  const handleSelectPetItem = (itemId: string) => {
    sound.unlock();
    const item = getPetItemById(itemId);
    const wasOwned =
      item?.cost === 0 || (save.ownedPetIds ?? []).includes(itemId);
    const res = LeaderboardService.purchaseOrEquipPetItem(save, itemId);
    if (!res.ok) {
      showToast(res.reason ?? 'Not enough Stars yet!');
      sound.playInvalidSwap();
      return;
    }
    if (wasOwned) sound.playDecorEquip();
    else sound.playDecorPurchase();
    setSave(res.nextSave);
    setPetCelebrateSeq((s) => s + 1);
    emitNpcSignal('pet', item ? item.name : 'Pet Style!');
    showToast(
      wasOwned
        ? `Equipped ${item?.name ?? 'pet style'}!`
        : `Unlocked & equipped ${item?.name ?? 'pet style'}!`
    );
  };

  const handleTriggerPetCheer = () => {
    sound.unlock();
    if (!activePetId) {
      showToast('Adopt a Café Pet in the Decorator Shop first!');
      return;
    }
    const nextSave = LeaderboardService.triggerPetCheer(save);
    sound.playDecorEquip();
    setSave(nextSave);
    setPetCelebrateSeq((s) => s + 1);
    emitNpcSignal('pet', 'Pet Boost!');
    showToast('Pet Mood Boost active for your next shift!');
  };

  const handleEquipDecor = (decorId: string) => {
    sound.unlock();
    sound.playDecorEquip();
    setSave((prev) => LeaderboardService.equipDecor(prev, decorId));
  };

  const handleSetArrangement = (arr: SeatingArrangement) => {
    sound.unlock();
    sound.playDecorEquip();
    setSave((prev) => LeaderboardService.setSeatingArrangement(prev, arr));
  };

  const handleResetDecor = () => {
    sound.unlock();
    sound.playDecorEquip();
    setSave((prev) => LeaderboardService.resetDecor(prev));
    showToast('All spent Stars refunded to your balance.');
  };

  const handleSelectSatisfactionItem = (itemId: string) => {
    sound.unlock();
    const item = getSatisfactionItemById(itemId);
    const res = LeaderboardService.purchaseOrToggleSatisfactionItem(save, itemId);
    if (!res.ok) {
      showToast(res.reason ?? 'Need more Guest Love Hearts!');
      sound.playInvalidSwap();
      return;
    }
    if (res.action === 'unlocked') sound.playDecorPurchase();
    else sound.playDecorEquip();
    setSave(res.nextSave);
    if (res.action !== 'removed') {
      emitNpcSignal('admire', item?.name ?? 'Guest Love!');
    }
    showToast(
      res.action === 'unlocked'
        ? `Unlocked & placed ${item?.name ?? 'item'}!`
        : res.action === 'placed'
          ? `Placed ${item?.name ?? 'item'} in your café!`
          : `Tucked ${item?.name ?? 'item'} away.`
    );
  };

  // Star threshold progress percent in Playing HUD
  const starProgressPct = Math.min(
    100,
    Math.round((hud.score / activeLevel.starThresholds[2]) * 100)
  );

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden text-[#FAF3E6]">
      {/* Living Coffee Shop Studio Backdrop (Full-bleed on desktop landscape; warm café floor beneath portrait strip) */}
      {view === 'playing' && isDesktopStage && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          aria-hidden="true"
        >
          <CafeLobbyScene
            layout={save.cafeLayout}
            playerName={save.playerName}
            interactive={false}
            compactMode
            stageLayout="backdrop"
            theme={activeLevel.theme}
            reactionSeq={cafeReaction.seq}
            reactionIntensity={cafeReaction.intensity}
            reactionColor={cafeReaction.color}
            enableOrders
            orderResetKey={runKey}
            matchedDrinkEvent={matchedDrinkEvent}
            onOrderFulfilled={handleCustomerOrderFulfilled}
            activeStats={activeCafeStats}
            npcSignal={npcSignal}
            goldenTipActive={goldenTipActive}
            vipGoldenMode={activeLevel.twist === 'vip-golden'}
            levelId={activeLevel.id}
            activePetId={activePetId}
            petOutfitId={save.petOutfitId}
            petAccessoryId={save.petAccessoryId}
            petBedId={save.petBedId}
            petMoodActive={petBonusStats.petMoodActive}
            petCelebrateSeq={petCelebrateSeq}
            equippedSatisfactionIds={save.equippedSatisfactionIds ?? []}
          />
        </div>
      )}

      {view === 'playing' && !isDesktopStage && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(180deg, #2D1B12 0%, #3E2618 38%, #4F311D 72%, #2B190F 100%)',
          }}
        />
      )}

      {/* Atmospheric Theme Layer (opaque in lobby/decorator; subtle light scrim + weather particles during play) */}
      <ThemeBackground theme={activeTheme} overlayMode={view === 'playing'} />

      {/* ==================== TOP BAR (SECTION 1: COZY 390px-SAFE PILL NAV) ==================== */}
      <header className="relative z-30 shrink-0 min-h-[56px] py-1.5 px-2 sm:px-5 flex items-center justify-between gap-1 sm:gap-3 bg-[#1A110C]/90 backdrop-blur-md border-b border-amber-200/15">
        {/* Left: Non-shrinking Brand Wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              setLevelEndSummary(null);
              setView('lobby');
            }}
            className="min-h-[44px] shrink-0 flex items-center gap-1.5 sm:gap-2 text-left cursor-pointer group whitespace-nowrap rounded-full pr-1"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-inner text-[#1B100A]">
              <Coffee className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span className="font-display text-[13px] sm:text-lg font-bold tracking-tight text-[#FAF3E6] group-hover:text-amber-300 transition-colors whitespace-nowrap">
              Brew Crush
            </span>
          </button>

          {view === 'playing' && (
            <span className="hidden xl:inline-block text-xs text-amber-200/75 border-l border-amber-200/20 pl-3 truncate max-w-[200px]">
              Level {activeLevel.id} · {activeLevel.name}
            </span>
          )}
        </div>

        {/* Right: Cozy Rounded Pill Controls (>= 44px touch targets, zero clipping at 390px) */}
        <div className="flex-1 min-w-0 flex items-center overflow-x-auto no-scrollbar">
          <div className="ml-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            {view !== 'lobby' && (
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  setLevelEndSummary(null);
                  setView('lobby');
                }}
                aria-label="Back to Café Lobby"
                title="Back to Café Lobby"
                className="min-w-[44px] min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-full bg-white/8 hover:bg-white/14 border border-amber-200/18 text-xs font-semibold text-amber-100 cursor-pointer transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline xl:hidden">Lobby</span>
                <span className="hidden xl:inline">Café Lobby</span>
              </button>
            )}

            {view === 'playing' && (
              <button
                type="button"
                onClick={() => startLevel(activeLevelId)}
                aria-label="Restart Level"
                className="min-w-[44px] min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-full bg-white/8 hover:bg-white/14 border border-amber-200/18 text-xs font-semibold text-amber-100 cursor-pointer transition-colors whitespace-nowrap"
                title="Restart Level"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">Restart</span>
              </button>
            )}

            {view !== 'decorator' && (
              <button
                type="button"
                onClick={() => openDecoratorAt('espressoBar')}
                aria-label={`Open Decorator Shop (${availableStars} Stars)`}
                className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-full bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/40 text-xs font-semibold text-amber-100 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Paintbrush className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-300" />
                <span className="hidden lg:inline">Decorator</span>
                <span className="font-mono-num text-amber-200 font-bold">
                  {availableStars}★
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.unlock();
                setShowLeaderboard(true);
              }}
              aria-label="Leaderboard & Save"
              className={`${view === 'playing' ? 'hidden sm:inline-flex' : 'inline-flex'} min-w-[44px] min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-full bg-white/8 hover:bg-white/14 border border-amber-200/18 text-xs font-semibold text-amber-100 cursor-pointer transition-colors whitespace-nowrap`}
              title="Leaderboard & Save"
            >
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden xl:inline">Scores</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.unlock();
                setShowGuide(true);
              }}
              aria-label="Barista Guide"
              className={`${view === 'playing' ? 'hidden sm:inline-flex' : 'inline-flex'} min-w-[44px] min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-full bg-white/8 hover:bg-white/14 border border-amber-200/18 text-xs font-semibold text-amber-100 cursor-pointer transition-colors whitespace-nowrap`}
              title="Barista Guide"
            >
              <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="hidden xl:inline">Guide</span>
            </button>

            {/* Independent Music Mute + SFX Mute (tablet/desktop; also inside mixer on phone) */}
            <div className="shrink-0 flex items-center gap-1 sm:pl-1.5 sm:border-l sm:border-amber-200/15">
              <button
                type="button"
                onClick={() =>
                  updateAudioSettings({ musicMuted: !save.audio.musicMuted })
                }
                aria-label={save.audio.musicMuted ? 'Unmute Music' : 'Mute Music'}
                title={save.audio.musicMuted ? 'Unmute Lo-Fi Music' : 'Mute Lo-Fi Music'}
                className={`hidden md:inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  save.audio.musicMuted
                    ? 'bg-white/5 border-white/10 text-amber-100/40'
                    : 'bg-amber-500/18 border-amber-400/35 text-amber-300'
                }`}
              >
                <Music className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  updateAudioSettings({ sfxMuted: !save.audio.sfxMuted })
                }
                aria-label={save.audio.sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
                title={save.audio.sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                className={`hidden md:inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  save.audio.sfxMuted
                    ? 'bg-white/5 border-white/10 text-amber-100/40'
                    : 'bg-amber-500/18 border-amber-400/35 text-amber-300'
                }`}
              >
                {save.audio.sfxMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  setShowAudioMixer((v) => !v);
                }}
                aria-label="Audio volume mixer"
                title="Audio Volume & Track Controls"
                className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  showAudioMixer
                    ? 'bg-amber-500 text-[#1A110C] border-amber-400'
                    : 'bg-white/8 border-amber-200/18 text-amber-100/85 hover:bg-white/14'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-testid="fullscreen-toggle"
                onClick={() => void handleToggleFullscreen()}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullscreen ? 'Minimize / Exit Fullscreen' : 'Maximize / Fullscreen'}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-white/8 hover:bg-white/14 border border-amber-200/18 text-amber-100 cursor-pointer transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Audio Volume & Lo-Fi Track Popover (outside scrollable flex row so never clipped) */}
        {showAudioMixer && (
          <div className="absolute right-3 top-[60px] w-64 rounded-2xl bg-[#24160F] border border-amber-200/25 shadow-2xl p-4 z-50 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-200">Lo-Fi Radio</span>
              <button
                type="button"
                onClick={handleCycleTrack}
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Next Track
              </button>
            </div>
            <div className="text-xs text-amber-100/75 -mt-1.5 truncate">
              Track {sound.getCurrentTrackNumber()}/3 · {currentTrackName}
            </div>

            <div className="grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() =>
                  updateAudioSettings({ musicMuted: !save.audio.musicMuted })
                }
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                  save.audio.musicMuted
                    ? 'bg-white/5 border-white/10 text-amber-100/50'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                {save.audio.musicMuted ? 'Music Off' : 'Music On'}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateAudioSettings({ sfxMuted: !save.audio.sfxMuted })
                }
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                  save.audio.sfxMuted
                    ? 'bg-white/5 border-white/10 text-amber-100/50'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                }`}
              >
                {save.audio.sfxMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                {save.audio.sfxMuted ? 'SFX Off' : 'SFX On'}
              </button>
            </div>

            <label className="flex flex-col gap-1 text-xs">
              <div className="flex justify-between text-amber-100/80">
                <span>Music Volume</span>
                <span className="font-mono-num">
                  {save.audio.musicMuted
                    ? 'Muted'
                    : `${Math.round(save.audio.musicVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(save.audio.musicVolume * 100)}
                onChange={(e) =>
                  updateAudioSettings({
                    musicMuted: false,
                    musicVolume: Number(e.target.value) / 100,
                  })
                }
                className="accent-amber-400 cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <div className="flex justify-between text-amber-100/80">
                <span>SFX Volume</span>
                <span className="font-mono-num">
                  {save.audio.sfxMuted
                    ? 'Muted'
                    : `${Math.round(save.audio.sfxVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(save.audio.sfxVolume * 100)}
                onChange={(e) =>
                  updateAudioSettings({
                    sfxMuted: false,
                    sfxVolume: Number(e.target.value) / 100,
                  })
                }
                className="accent-amber-400 cursor-pointer"
              />
            </label>
          </div>
        )}
      </header>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <main className="relative z-10 flex-1 overflow-y-auto cafe-scroll">
        {/* ---------- VIEW 1: PERSONALIZED COFFEE SHOP LOBBY ---------- */}
        {view === 'lobby' && (
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
            {/* Hero Coffeehouse Interior Showcase */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8">
                <CafeLobbyScene
                  layout={save.cafeLayout}
                  playerName={save.playerName}
                  interactive
                  onSelectSlot={(slot) => openDecoratorAt(slot)}
                  activeStats={activeCafeStats}
                  npcSignal={npcSignal}
                  activePetId={activePetId}
                  petOutfitId={save.petOutfitId}
                  petAccessoryId={save.petAccessoryId}
                  petBedId={save.petBedId}
                  petMoodActive={petBonusStats.petMoodActive}
                  petCelebrateSeq={petCelebrateSeq}
                  onClickPet={handleTriggerPetCheer}
                  equippedSatisfactionIds={save.equippedSatisfactionIds ?? []}
                />
              </div>

              {/* Right: Barista Welcome Card */}
              <div className="lg:col-span-4 rounded-2xl bg-[#24160F]/90 border border-amber-200/18 p-5 flex flex-col justify-between gap-4 shadow-xl">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-amber-300/80 font-semibold">
                    Artisanal Match-3 Coffeehouse
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF3E6] mt-1 leading-tight">
                    {save.playerName}&apos;s Café
                  </h1>
                  <p className="text-xs sm:text-sm text-amber-100/75 mt-2 leading-relaxed">
                    Match handcrafted espresso drinks across {LEVELS.length} atmospheric shifts. Spend
                    your earned Stars to furnish and style your own coffee shop—click any
                    part of your café interior to customize it.
                  </p>
                </div>

                {/* Clean Typographic Metrics Row (zero-pill discipline) */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-amber-200/15 text-center">
                  <div>
                    <div className="font-mono-num text-lg font-bold text-amber-300">
                      {totalStarsEarned}/{maxStars}
                    </div>
                    <div className="text-[11px] text-amber-100/60">Total Stars</div>
                  </div>
                  <div className="border-x border-amber-200/15">
                    <div className="font-mono-num text-lg font-bold text-emerald-300">
                      {availableStars} ★
                    </div>
                    <div className="text-[11px] text-amber-100/60">To Spend</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-lg font-bold text-[#FAF3E6]">
                      {totalScore.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-amber-100/60">Total Score</div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => startLevel(nextPlayableLevelId)}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1A100A] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Brew Level {nextPlayableLevelId}: {getLevelById(nextPlayableLevelId).name}
                  </button>
                  <button
                    type="button"
                    onClick={() => openDecoratorAt('espressoBar')}
                    className="w-full py-2.5 rounded-xl bg-[#FAF3E6] hover:bg-amber-100 text-[#22150D] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Paintbrush className="w-4 h-4" />
                    Open Café Decorator Shop
                  </button>
                </div>
              </div>
            </section>

            {/* 25-Level Specialty Menu Grid */}
            <section className="flex flex-col gap-3.5 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#FAF3E6]">
                    {LEVELS.length}-Level Roastery Menu
                  </h2>
                  <p className="text-xs text-amber-100/65">
                    Tier 1 (Levels 1–4): Combo Mastery · Tier 2 (Levels 5–{LEVELS.length}): Frosted Ice, Spills &amp; VIPs
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.unlock();
                    const nextUnlock = !save.unlockAll;
                    setSave((prev) => LeaderboardService.setUnlockAll(prev, nextUnlock));
                    showToast(
                      nextUnlock
                        ? `All ${LEVELS.length} levels unlocked for open play.`
                        : 'Sequential progression restored.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-amber-200/15 text-xs font-medium text-amber-100/85 cursor-pointer transition-colors"
                >
                  {save.unlockAll ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-300/75" />
                  )}
                  {save.unlockAll ? 'All Levels Unlocked' : 'Unlock All Levels'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {LEVELS.map((lvl) => {
                  const unlocked = LeaderboardService.isLevelUnlocked(save, lvl.id);
                  const prog = save.levelProgress[lvl.id];
                  const earnedStars = prog?.stars ?? 0;

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => startLevel(lvl.id)}
                      className={`group text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                        unlocked
                          ? 'bg-[#261810]/90 hover:bg-[#311F15] border-amber-200/20 hover:border-amber-300/60 cursor-pointer shadow-md hover:-translate-y-0.5'
                          : 'bg-[#1A110C]/65 border-white/10 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
                            Level {lvl.id} · Tier {lvl.tier}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= earnedStars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-amber-100/20'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#FAF3E6] mt-1 group-hover:text-amber-200 transition-colors">
                          {lvl.name}
                        </h3>
                        <p className="text-xs text-amber-100/60">{lvl.subtitle}</p>

                        {/* Exact Target Preview Row */}
                        <div className="flex flex-wrap items-center gap-2.5 mt-3">
                          {Object.entries(lvl.targets).map(([key, goal]) => {
                            const targetKey = key as TargetKey;
                            const iconUri = getTargetIconDataUriForLevel(lvl.id, targetKey);
                            const label =
                              targetKey === 'ice'
                                ? 'Frosted Ice'
                                : getDrinkMetaForLevel(lvl.id, targetKey).shortName;
                            return (
                              <div
                                key={key}
                                className="inline-flex items-center gap-1 text-xs font-mono-num font-bold text-amber-100/90"
                              >
                                <img
                                  src={iconUri}
                                  alt={label}
                                  className="w-6 h-6 object-contain inline-block"
                                />
                                <span>{goal}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-amber-200/10 text-xs">
                        <span className="font-mono-num text-amber-100/70">
                          {lvl.moves} moves
                        </span>
                        {unlocked ? (
                          <span className="font-semibold text-amber-300 group-hover:translate-x-0.5 transition-transform">
                            {prog?.bestScore
                              ? `Best ${prog.bestScore.toLocaleString()}`
                              : 'Play Shift →'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-100/50">
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ---------- VIEW 2: CAFÉ DECORATOR SHOP ---------- */}
        {view === 'decorator' && (
          <DecoratorShop
            layout={save.cafeLayout}
            ownedDecorIds={save.ownedDecorIds}
            playerName={save.playerName}
            availableStars={availableStars}
            totalStarsEarned={totalStarsEarned}
            spentStars={spentStars}
            autoBrewLevel={save.autoBrewLevel ?? 0}
            unlockedAbilityIds={save.unlockedAbilityIds ?? []}
            npcSignal={npcSignal}
            initialCategory={decoratorInitialCategory}
            ownedPetIds={save.ownedPetIds ?? []}
            activePetId={activePetId}
            petOutfitId={save.petOutfitId}
            petAccessoryId={save.petAccessoryId}
            petBedId={save.petBedId}
            petMoodShift={save.petMoodShift ?? 0}
            petCelebrateSeq={petCelebrateSeq}
            satisfactionHearts={save.satisfactionHearts ?? 0}
            ownedSatisfactionIds={save.ownedSatisfactionIds ?? []}
            equippedSatisfactionIds={save.equippedSatisfactionIds ?? []}
            onSelectSatisfactionItem={handleSelectSatisfactionItem}
            onSelectPetSpecies={handleSelectPetSpecies}
            onSelectPetItem={handleSelectPetItem}
            onTriggerPetCheer={handleTriggerPetCheer}
            onPurchase={handlePurchaseDecor}
            onEquip={handleEquipDecor}
            onSetArrangement={handleSetArrangement}
            onPurchaseAutoBrew={handlePurchaseAutoBrew}
            onPurchaseAbility={handlePurchaseAbility}
            onResetDecor={handleResetDecor}
            onBackToLobby={() => setView('lobby')}
          />
        )}

        {/* ---------- VIEW 3: ACTIVE MATCH-3 GAMEPLAY (COMPACT GOAL BANNER + VISIBLE CAFÉ STAGE) ---------- */}
        {view === 'playing' && (
          <div className="w-full h-full max-w-5xl mx-auto px-2.5 sm:px-5 py-2.5 sm:py-3.5 flex flex-col items-center justify-between gap-2.5 sm:gap-3">
            {/* SECTION 2: Cozy Single-Row Frosted Goal Banner with generous breathing room */}
            <aside
              data-testid="goal-banner"
              className="w-full max-w-[820px] shrink-0 mt-1 mb-0.5 rounded-3xl bg-[#fff9ee]/92 backdrop-blur-md text-[#241812] shadow-lg border border-amber-900/20 px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3"
            >
              {/* 1. Compact Level Pill + Short Title */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
                <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-[#2A1910] text-amber-200 font-mono-num text-[10px] sm:text-xs font-extrabold tracking-wide shrink-0">
                  L{activeLevel.id}
                </span>
                <span className="hidden md:inline font-display text-xs sm:text-sm font-bold text-[#241812] truncate max-w-[110px] lg:max-w-[155px]">
                  {activeLevel.name}
                </span>
              </div>

              {/* 2. Drink Goal Icon(s) + X/Y Counters (including Frosted Ice when present) */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {Object.entries(activeLevel.targets).map(([key, goal]) => {
                  const targetKey = key as TargetKey;
                  const collected = Math.min(
                    goal ?? 0,
                    hud.targetsCollected[targetKey] ?? 0
                  );
                  const done = collected >= (goal ?? 0);
                  const isArriving =
                    arrivePulse.target === targetKey && arrivePulse.seq > 0;
                  const iconUri = getTargetIconDataUriForLevel(
                    activeLevel.id,
                    targetKey,
                    activeLevel.drinkSet
                  );
                  const label =
                    targetKey === 'ice'
                      ? 'Frosted Ice'
                      : getDrinkMetaForLevel(
                          activeLevel.id,
                          targetKey,
                          activeLevel.drinkSet
                        ).shortName;

                  return (
                    <div
                      key={isArriving ? `${targetKey}-${arrivePulse.seq}` : targetKey}
                      data-target-badge={targetKey}
                      title={`${label}: ${collected}/${goal}`}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-2xl border transition-transform ${
                        done
                          ? 'bg-emerald-100/95 border-emerald-600/45'
                          : 'bg-[#F3E6D1]/90 border-amber-900/15'
                      } ${isArriving ? 'animate-badge-arrive' : ''}`}
                    >
                      <img
                        src={iconUri}
                        alt={label}
                        className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 object-contain"
                      />
                      <span className="font-mono-num text-xs sm:text-sm font-extrabold tabular-nums">
                        {done ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-800">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            {goal}/{goal}
                          </span>
                        ) : (
                          <span className="text-[#2E1B10]">
                            {collected}/{goal}
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* 3. Score + Compact 3-Star Progress Bar */}
              <div className="flex-1 min-w-[74px] max-w-[160px] flex flex-col justify-center gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span
                    data-testid="hud-score"
                    className="font-mono-num text-xs sm:text-sm font-extrabold text-[#241812] leading-none tabular-nums"
                  >
                    {hud.score.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-0.5 shrink-0">
                    {[0, 1, 2].map((idx) => {
                      const reached = hud.score >= activeLevel.starThresholds[idx];
                      return (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            reached
                              ? 'fill-amber-500 text-amber-600'
                              : 'text-amber-900/25'
                          }`}
                        />
                      );
                    })}
                  </span>
                </div>
                <div className="relative h-1.5 rounded-full bg-[#DFCDAE] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${starProgressPct}%`,
                      background: 'linear-gradient(90deg, #D9822B, #F6BD60)',
                    }}
                  />
                </div>
              </div>

              {/* 4. Bold Rounded Moves Badge */}
              <div
                className={`shrink-0 px-2.5 sm:px-3 py-1 rounded-2xl text-center border flex flex-col items-center justify-center min-w-[50px] sm:min-w-[58px] ${
                  hud.movesLeft <= 5
                    ? 'bg-rose-600 text-white border-rose-700 animate-pulse-low'
                    : 'bg-[#251710] text-[#FAF3E6] border-amber-950'
                }`}
              >
                <div
                  data-testid="hud-moves-left"
                  className="font-mono-num text-base sm:text-xl font-extrabold leading-none tabular-nums"
                >
                  {hud.movesLeft}
                </div>
                <div className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold opacity-85 leading-none mt-0.5">
                  Moves
                </div>
              </div>
            </aside>

            {/* SECTION 3: Visible Café Counter Strip (Tablet Portrait & Phone — unobstructed stage above board!) */}
            {!isDesktopStage && (
              <div
                data-testid="cafe-counter-strip"
                className="relative w-full max-w-[700px] flex-1 min-h-[168px] max-h-[296px] rounded-2xl overflow-hidden border border-amber-200/25 shadow-xl"
              >
                <CafeLobbyScene
                  layout={save.cafeLayout}
                  playerName={save.playerName}
                  interactive={false}
                  compactMode
                  stageLayout="strip"
                  theme={activeLevel.theme}
                  reactionSeq={cafeReaction.seq}
                  reactionIntensity={cafeReaction.intensity}
                  reactionColor={cafeReaction.color}
                  enableOrders
                  orderResetKey={runKey}
                  matchedDrinkEvent={matchedDrinkEvent}
                  onOrderFulfilled={handleCustomerOrderFulfilled}
                  activeStats={activeCafeStats}
                  npcSignal={npcSignal}
                  goldenTipActive={goldenTipActive}
                  vipGoldenMode={activeLevel.twist === 'vip-golden'}
                  levelId={activeLevel.id}
                  activePetId={activePetId}
                  petOutfitId={save.petOutfitId}
                  petAccessoryId={save.petAccessoryId}
                  petBedId={save.petBedId}
                  petMoodActive={petBonusStats.petMoodActive}
                  petCelebrateSeq={petCelebrateSeq}
                  equippedSatisfactionIds={save.equippedSatisfactionIds ?? []}
                />
              </div>
            )}

            {/* Open Café Studio Headroom on Desktop Landscape so chalkboard & lights shine above board */}
            {isDesktopStage && (
              <div
                data-testid="cafe-counter-strip"
                className="w-full flex-1 min-h-[28px] max-h-[115px] pointer-events-none"
                aria-hidden="true"
              />
            )}

            {/* Centered 8x8 Match-3 Board Framing the Living Café */}
            <div className="shrink-0 flex items-center justify-center pb-0.5 sm:pb-1">
              <MatchBoard
                level={activeLevel}
                runKey={runKey}
                sound={sound}
                onHudChange={setHud}
                onMatchReaction={handleMatchReaction}
                onTargetArrive={handleTargetArrive}
                onDrinksMatched={handleDrinksMatched}
                customerBonus={customerBonus}
                cafeStats={activeCafeStats}
                autoBrewLevel={save.autoBrewLevel ?? 0}
                unlockedAbilityIds={save.unlockedAbilityIds ?? []}
                onAutoBrewPour={handleAutoBrewPour}
                onGoldenTipActivated={setGoldenTipActive}
                petScoreBonusPct={petBonusStats.scoreBonusPct}
                onLevelFinish={handleLevelFinish}
              />
            </div>
          </div>
        )}
      </main>

      {/* ==================== MODALS ==================== */}
      {levelEndSummary && (
        <ResultModal
          summary={levelEndSummary}
          availableStars={availableStars}
          levelConfig={activeLevel}
          onStartDailyRush={() => startLevel(DAILY_RUSH_LEVEL_ID)}
          bestDailyScore={save.bestDailyScore ?? 0}
          onNextLevel={() => startLevel(Math.min(LEVELS.length, levelEndSummary.levelId + 1))}
          onReplay={() => startLevel(levelEndSummary.levelId)}
          onOpenDecorator={() => openDecoratorAt('espressoBar')}
          onBackToLobby={() => {
            setLevelEndSummary(null);
            setView('lobby');
          }}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={sortedLeaderboard}
          playerName={save.playerName}
          onUpdateName={(name) =>
            setSave((prev) => LeaderboardService.updatePlayerName(prev, name))
          }
          onExportJSON={() => LeaderboardService.exportJSON(save)}
          onImportJSON={(raw) => {
            const res = LeaderboardService.importJSON(raw);
            if (res.ok && res.save) {
              setSave(res.save);
              sound.updateSettings(res.save.audio);
            }
            return { ok: res.ok, error: res.error };
          }}
          onResetAll={() => {
            const fresh = LeaderboardService.resetAll();
            setSave(fresh);
            sound.updateSettings(fresh.audio);
          }}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {/* Subtle Toast Banner */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#251710]/95 border border-amber-300/45 text-amber-100 text-xs font-semibold shadow-2xl pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}
