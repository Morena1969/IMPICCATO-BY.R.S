import { useState, type FormEvent } from 'react';
import { RotateCcw, Home, Play, SkipForward, Trophy, Check } from 'lucide-react';

interface EndModalProps {
  outcome: 'WON' | 'LOST';
  word: string;
  categoryLabel: string;
  errors: number;
  maxErrors: number;
  streak: number;
  bestStreak: number;
  scoreToSave: number;
  streakToSave: number;
  scoreSaved: boolean;
  defaultPlayerName: string;
  onSaveScore: (playerName: string) => void;
  onOpenLeaderboard: () => void;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export function GameOverModal({
  outcome,
  word,
  categoryLabel,
  errors,
  maxErrors,
  streak,
  bestStreak,
  scoreToSave,
  streakToSave,
  scoreSaved,
  defaultPlayerName,
  onSaveScore,
  onOpenLeaderboard,
  onPlayAgain,
  onBackToMenu,
}: EndModalProps) {
  const isWon = outcome === 'WON';
  const [nameInput, setNameInput] = useState(defaultPlayerName);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean || scoreSaved || scoreToSave <= 0) return;
    onSaveScore(clean);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-stone-800 bg-[#101217] p-6 shadow-2xl sm:p-8">
        <div className="space-y-5 text-center">
          <div className="space-y-1.5">
            <p
              className={`text-xs font-semibold tracking-[0.2em] ${
                isWon ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {isWon ? 'GRAZIA CONCESSA' : 'SENTENZA ESEGUITA'}
            </p>
            <h2
              id="gameover-title"
              className="font-display text-3xl font-bold tracking-wider text-stone-100"
            >
              {isWon ? 'SOPRAVVISSUTO' : 'CONDANNATO'}
            </h2>
          </div>

          {/* Revealed secret word */}
          <div className="rounded-lg border border-stone-800/90 bg-[#090a0d] px-4 py-4">
            <p className="text-xs text-stone-400">{categoryLabel}</p>
            <p className="font-display mt-1.5 text-2xl font-bold tracking-[0.18em] text-[#efeae0] break-all">
              {word}
            </p>
          </div>

          {/* Clean unboxed metrics */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-stone-400">
            <span className="font-mono-tabular">
              Errori: {errors}/{maxErrors}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Serie: {streak}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Record: {bestStreak}</span>
            {scoreToSave > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-amber-300">
                  Punti: {scoreToSave.toLocaleString('it-IT')}
                </span>
              </>
            )}
          </div>

          {/* Player Name Entry to Save in Classifica */}
          {scoreToSave > 0 && (
            <div className="rounded-lg border border-stone-800/90 bg-[#0b0c10] p-3.5 text-left">
              {scoreSaved ? (
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-emerald-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4" />
                    Salvato in classifica ({scoreToSave.toLocaleString('it-IT')} pt · serie {streakToSave})
                  </span>
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="text-amber-300 underline underline-offset-2 hover:text-amber-200 whitespace-nowrap"
                  >
                    Vedi
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-2">
                  <label
                    htmlFor="player-name-input"
                    className="block text-xs font-medium text-stone-300"
                  >
                    Registra il tuo punteggio in classifica ({scoreToSave.toLocaleString('it-IT')} pt)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={24}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Inserisci il tuo nome..."
                      className="min-h-[42px] flex-1 rounded-md border border-stone-700 bg-[#12151c] px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!nameInput.trim()}
                      className="min-h-[42px] rounded-md bg-amber-600 px-4 py-2 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      Salva
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-red-800 px-5 py-2.5 text-sm font-semibold text-stone-100 transition-colors duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Gioca Ancora
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-transparent px-4 py-2.5 text-sm font-medium text-stone-200 transition-colors duration-150 hover:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              Classifica
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-stone-800 bg-transparent px-4 py-2.5 text-sm font-medium text-stone-300 transition-colors duration-150 hover:border-stone-600 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
            >
              <Home className="h-4 w-4" />
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  onResume: () => void;
  onNewWord: () => void;
  onOpenLeaderboard: () => void;
  onBackToMenu: () => void;
}

export function PauseModal({
  onResume,
  onNewWord,
  onOpenLeaderboard,
  onBackToMenu,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-sm rounded-xl border border-stone-800 bg-[#101217] p-6 shadow-2xl sm:p-7">
        <div className="space-y-5 text-center">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-[0.2em] text-stone-400">
              SOSPENSIONE
            </p>
            <h2
              id="pause-title"
              className="font-display text-2xl font-bold tracking-wider text-stone-100"
            >
              Gioco in Pausa
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-red-800 px-5 py-2.5 text-sm font-semibold text-stone-100 transition-colors duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              Riprendi
            </button>
            <button
              type="button"
              onClick={onNewWord}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-900/60 px-5 py-2.5 text-sm font-medium text-stone-200 transition-colors duration-150 hover:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
            >
              <SkipForward className="h-4 w-4" />
              Cambia Parola
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-900/60 px-5 py-2.5 text-sm font-medium text-stone-200 transition-colors duration-150 hover:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              Classifica
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-stone-800 bg-transparent px-5 py-2.5 text-sm font-medium text-stone-400 transition-colors duration-150 hover:border-stone-600 hover:text-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
            >
              <Home className="h-4 w-4" />
              Torna al Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
