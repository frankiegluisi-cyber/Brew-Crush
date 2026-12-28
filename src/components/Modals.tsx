import React, { useRef, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  Paintbrush,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { DRINKS, GOLDEN_BEAN_DATA_URI, ICE_ICON_DATA_URI } from '../data/drinks';
import { getLevelById, LEVELS } from '../data/levels';
import type { LeaderboardEntry, LevelConfig, LevelEndSummary } from '../types/game';

/* ==================== RESULT MODAL ==================== */
interface ResultModalProps {
  summary: LevelEndSummary;
  availableStars: number;
  levelConfig?: LevelConfig;
  onStartDailyRush?: () => void;
  bestDailyScore?: number;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenDecorator: () => void;
  onBackToLobby: () => void;
}

export function ResultModal({
  summary,
  availableStars,
  levelConfig,
  onStartDailyRush,
  bestDailyScore,
  onNextLevel,
  onReplay,
  onOpenDecorator,
  onBackToLobby,
}: ResultModalProps) {
  const level = levelConfig ?? getLevelById(summary.levelId);
  const isDailyRush = Boolean(level.isDailyRush);
  const hasNextLevel = !isDailyRush && summary.levelId < LEVELS.length;
  const showDailyRushButton =
    summary.won && summary.levelId === LEVELS.length && Boolean(onStartDailyRush);

  const bonusParts: string[] = [];
  if ((summary.decorBonusPoints ?? 0) > 0) {
    bonusParts.push(`Decor +${summary.decorBonusPoints?.toLocaleString()}`);
  }
  if ((summary.autoBrewBonusPoints ?? 0) > 0) {
    bonusParts.push(`Auto-Brew +${summary.autoBrewBonusPoints?.toLocaleString()}`);
  }
  if ((summary.tipBonusPoints ?? 0) > 0) {
    bonusParts.push(`Tips +${summary.tipBonusPoints?.toLocaleString()}`);
  }
  if ((summary.petBonusPoints ?? 0) > 0) {
    bonusParts.push(`Pet +${summary.petBonusPoints?.toLocaleString()}`);
  }
  if ((summary.bonusMovesGranted ?? 0) > 0) {
    bonusParts.push(
      `+${summary.bonusMovesGranted} Move${summary.bonusMovesGranted === 1 ? '' : 's'}`
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FAF3E6] text-[#241812] shadow-2xl border border-amber-900/20 overflow-hidden">
        {/* Top Accent Header */}
        <div
          className="px-6 py-5 text-center"
          style={{
            background: summary.won
              ? 'linear-gradient(135deg, #3A2215, #5C351E)'
              : 'linear-gradient(135deg, #2D1F1B, #442A23)',
          }}
        >
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300/90 font-semibold">
            {isDailyRush ? level.subtitle : `Level ${level.id} · ${level.name}`}
          </p>
          <h2
            id="result-modal-title"
            className="font-display text-3xl font-bold text-[#FAF3E6] mt-1"
          >
            {summary.won ? 'Order Complete!' : 'Out of Moves'}
          </h2>

          {/* Star Rating Display */}
          <div className="flex items-center justify-center gap-3 mt-4">
            {[1, 2, 3].map((n) => {
              const lit = summary.won && n <= summary.stars;
              return (
                <Star
                  key={n}
                  className={`w-10 h-10 transition-transform ${
                    n === 2 ? '-translate-y-1.5 scale-110' : ''
                  } ${
                    lit
                      ? 'fill-amber-400 text-amber-300 drop-shadow-[0_0_12px_rgba(246,189,96,0.85)]'
                      : 'fill-white/10 text-white/25'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Receipt-Style Score Summary */}
        <div className="p-6 flex flex-col gap-4">
          <div className="rounded-xl bg-[#F1E4CD] border border-amber-900/15 p-4 flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#6C5749] font-medium">Final Score</span>
              <span className="font-mono-num text-xl font-extrabold text-[#241812]">
                {summary.score.toLocaleString()}
              </span>
            </div>
            {summary.won && summary.bonusPoints > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6C5749]">Last Call Rush Bonus</span>
                <span className="font-mono-num font-bold text-emerald-700">
                  +{summary.bonusPoints.toLocaleString()}
                </span>
              </div>
            )}
            {bonusParts.length > 0 && (
              <div
                data-testid="result-bonus-breakdown"
                className="flex flex-wrap items-center justify-between gap-1 text-[11px] pt-1 border-t border-amber-900/10 text-[#6C5749]"
              >
                <span className="font-semibold">Café Boosts</span>
                <span className="font-mono-num font-bold text-[#4A2F1E] text-right">
                  {bonusParts.join(' · ')}
                </span>
              </div>
            )}
            {isDailyRush && (bestDailyScore ?? 0) > 0 && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-900/10">
                <span className="text-[#6C5749] font-medium">Best Daily Rush</span>
                <span className="font-mono-num font-bold text-amber-800">
                  {(bestDailyScore ?? 0).toLocaleString()}
                </span>
              </div>
            )}
            {summary.isNewBestScore && summary.won && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 pt-1 border-t border-amber-900/10">
                <Award className="w-4 h-4 text-amber-600" />
                {isDailyRush
                  ? 'New Daily Rush Personal Best!'
                  : `New Personal Best for Level ${level.id}!`}
              </div>
            )}
          </div>

          {summary.won && (
            <div className="rounded-xl bg-emerald-950/10 border border-emerald-800/20 px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-[#241812]">
                {summary.newlyEarnedStars > 0 ? (
                  <>
                    <span className="font-bold text-emerald-800">
                      +{summary.newlyEarnedStars} New Star
                      {summary.newlyEarnedStars > 1 ? 's' : ''} Earned!
                    </span>{' '}
                    You have{' '}
                    <span className="font-mono-num font-bold">{availableStars} ★</span> to
                    spend in your Café.
                  </>
                ) : (
                  <>
                    You have{' '}
                    <span className="font-mono-num font-bold">{availableStars} ★</span> ready
                    to decorate your Café.
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenDecorator}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2A1B12] hover:bg-[#3F281B] text-amber-200 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
              >
                <Paintbrush className="w-3.5 h-3.5" />
                Decorate
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5 pt-1">
            {summary.won && hasNextLevel && (
              <button
                type="button"
                onClick={onNextLevel}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1D110A] font-bold text-base inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Next Shift: Level {summary.levelId + 1}
              </button>
            )}

            {showDailyRushButton && (
              <button
                type="button"
                data-testid="daily-rush-cta"
                onClick={onStartDailyRush}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1D110A] font-bold text-base inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Daily Rush Shift
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onReplay}
                className={`py-2.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  !summary.won || (!hasNextLevel && !showDailyRushButton)
                    ? 'bg-amber-500 hover:bg-amber-400 text-[#1D110A]'
                    : 'bg-[#E6D5B8] hover:bg-[#DAC5A2] text-[#241812]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {summary.won ? 'Replay' : 'Try Again'}
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="py-2.5 rounded-xl bg-[#2B1C13] hover:bg-[#3E281B] text-[#FAF3E6] font-bold text-sm cursor-pointer transition-colors"
              >
                Café Lobby
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== LEADERBOARD & SAVE MODAL ==================== */
interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  playerName: string;
  onUpdateName: (name: string) => void;
  onExportJSON: () => string;
  onImportJSON: (raw: string) => { ok: boolean; error?: string };
  onResetAll: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  entries,
  playerName,
  onUpdateName,
  onExportJSON,
  onImportJSON,
  onResetAll,
  onClose,
}: LeaderboardModalProps) {
  const [nameInput, setNameInput] = useState(playerName);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateName(nameInput);
    setFeedback({ type: 'ok', text: 'Barista name updated.' });
  };

  const handleDownloadExport = () => {
    const json = onExportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brew-crush-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'Save file exported as JSON.' });
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(onExportJSON());
      setCopied(true);
      setFeedback({ type: 'ok', text: 'Save JSON copied to clipboard.' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback({ type: 'err', text: 'Clipboard unavailable — use Download JSON instead.' });
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJSON(String(reader.result ?? ''));
      if (res.ok) {
        setFeedback({ type: 'ok', text: 'Save imported successfully!' });
        setShowImportBox(false);
      } else {
        setFeedback({ type: 'err', text: res.error ?? 'Import failed.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const res = onImportJSON(importText);
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Save imported successfully!' });
      setImportText('');
      setShowImportBox(false);
    } else {
      setFeedback({ type: 'err', text: res.error ?? 'Import failed.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#22150E] text-[#FAF3E6] border border-amber-200/20 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200/15 bg-[#2A1A11]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 id="leaderboard-modal-title" className="font-display text-xl font-bold">
              Barista Leaderboard &amp; Save Data
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100/75 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto cafe-scroll flex flex-col gap-5">
          {/* Barista Profile Input */}
          <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="barista-name-input" className="text-xs font-semibold text-amber-200/80 uppercase tracking-wider">
              Barista Name
            </label>
            <input
              id="barista-name-input"
              type="text"
              maxLength={22}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[#160E09] border border-amber-200/25 text-sm text-[#FAF3E6] focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1C110A] text-xs font-bold cursor-pointer transition-colors"
            >
              Update
            </button>
          </form>

          {/* Leaderboard Table */}
          <div className="rounded-xl border border-amber-200/15 overflow-hidden bg-[#1A100B]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-amber-200/15 text-[11px] uppercase tracking-wider text-amber-200/65 bg-white/[0.03]">
                  <th className="py-2.5 px-3.5">#</th>
                  <th className="py-2.5 px-3.5">Barista</th>
                  <th className="py-2.5 px-3.5 text-right">Highest Lv</th>
                  <th className="py-2.5 px-3.5 text-right">Stars</th>
                  <th className="py-2.5 px-3.5 text-right">Total Score</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={`border-b border-amber-200/10 last:border-b-0 ${
                      entry.isPlayer ? 'bg-amber-500/15 font-semibold' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3.5 font-mono-num text-amber-300/90">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span>{entry.name}</span>
                      {entry.isPlayer && (
                        <span className="ml-2 text-[11px] text-amber-300 font-bold">
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono-num text-amber-100/80">
                      Lv {entry.highestLevel}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono-num text-amber-300">
                      {entry.totalStars} ★
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono-num font-bold text-[#FAF3E6]">
                      {entry.totalScore.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Save Export / Import / Reset Controls */}
          <div className="rounded-xl bg-[#2A1A11] border border-amber-200/15 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
                Local Save Backup (JSON)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadExport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyExport()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowImportBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import JSON
                </button>
              </div>
            </div>

            {showImportBox && (
              <div className="flex flex-col gap-2 pt-2 border-t border-amber-200/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-amber-100/70">
                    Paste exported JSON below or choose a `.json` file:
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
                  >
                    Choose File
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='{"version": 2, "playerName": "...", ...}'
                  className="w-full rounded-lg bg-[#160E09] border border-amber-200/20 p-2.5 font-mono text-xs text-amber-100 focus:outline-none focus:border-amber-400"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handlePasteImport}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1D110A] text-xs font-bold cursor-pointer"
                  >
                    Apply Save JSON
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <p
                className={`text-xs font-medium ${
                  feedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-amber-200/10">
              <span className="text-[11px] text-amber-100/55">
                Stored locally in your browser · Cloud sync hooks ready
              </span>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      setFeedback({ type: 'ok', text: 'All local progress reset.' });
                    }}
                    className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1 rounded-md bg-white/10 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-xs text-rose-300/80 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Reset Save
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== BARISTA GUIDE MODAL ==================== */
interface GuideModalProps {
  onClose: () => void;
}

export function GuideModal({ onClose }: GuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#22150E] text-[#FAF3E6] border border-amber-200/20 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200/15 bg-[#2A1A11]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 id="guide-modal-title" className="font-display text-xl font-bold">
              Barista Brew Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100/75 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto cafe-scroll flex flex-col gap-4 text-sm">
          <p className="text-amber-100/80 leading-relaxed">
            Swap adjacent coffeehouse drinks by clicking or dragging. Match 3 or more to fulfill
            the café order before moves run out. Earn 1–3 Stars per level and spend them in the{' '}
            <span className="text-amber-300 font-semibold">Café Decorator Shop</span>!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#2B1B12] border border-amber-200/15 flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-[#1A100A] p-1 border border-amber-300/50 flex items-center justify-center">
                <img src={DRINKS.matcha.dataUri} alt="Emerald Matcha" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-bold text-amber-200 text-xs uppercase tracking-wider">
                  Match 4 · Line Blaster
                </h3>
                <p className="text-xs text-amber-100/75 mt-1">
                  Glowing espresso stripes clear an entire row or column in one fizzy blast.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#2B1B12] border border-amber-200/15 flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-[#1A100A] p-1 border border-orange-300/60 flex items-center justify-center">
                <img src={DRINKS.caramel.dataUri} alt="Caramel Swirl Freeze" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-bold text-amber-200 text-xs uppercase tracking-wider">
                  L or T Shape · Cream Bomb
                </h3>
                <p className="text-xs text-amber-100/75 mt-1">
                  Blasts a 3×3 area immediately, settles with gravity, then detonates a second time!
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#2B1B12] border border-amber-200/15 flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-[#1A100A] p-1 border border-amber-400/70 flex items-center justify-center">
                <img src={GOLDEN_BEAN_DATA_URI} alt="Golden Roast Bean" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-bold text-amber-200 text-xs uppercase tracking-wider">
                  Match 5 Line · Golden Bean
                </h3>
                <p className="text-xs text-amber-100/75 mt-1">
                  Swap with any drink to clear every cup of that type on the entire board.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#2B1B12] border border-amber-200/15 flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-[#1A100A] p-1 border border-sky-300/60 flex items-center justify-center">
                <img src={ICE_ICON_DATA_URI} alt="Frosted Ice Cube" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-bold text-sky-200 text-xs uppercase tracking-wider">
                  Tier 2 · Frosted Ice Cubes
                </h3>
                <p className="text-xs text-amber-100/75 mt-1">
                  Make a match next to an iced drink—or blast it with a special—to melt the ice first.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#1A100B] border border-amber-200/15 p-3.5">
            <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider mb-1.5">
              Special + Special Mega Combos
            </h3>
            <ul className="text-xs text-amber-100/80 space-y-1">
              <li>• <strong className="text-amber-100">Line + Bomb:</strong> Sweeps a massive 3-row &amp; 3-column cross.</li>
              <li>• <strong className="text-amber-100">Golden Bean + Line Blaster:</strong> Turns every drink of that color into a Line Blaster and fires them all.</li>
              <li>• <strong className="text-amber-100">Golden Bean + Golden Bean:</strong> Supernova Roastery Clear wipes the entire 8×8 tray!</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
