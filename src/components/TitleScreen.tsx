import { Volume2, VolumeX, Play, Trophy } from 'lucide-react';
import {
  CATEGORIES,
  DIFFICULTIES,
  getCategoryWordCount,
  TOTAL_WORD_COUNT,
  type DifficultyId,
  type WordCategoryId,
} from '../data/wordBank';

const TITLE_KEYART_URL = '/src/assets/images/macabre_title_keyart_1796724414313.jpg';

interface TitleScreenProps {
  difficulty: DifficultyId;
  category: WordCategoryId;
  muted: boolean;
  bestStreak: number;
  totalWins: number;
  onSelectDifficulty: (d: DifficultyId) => void;
  onSelectCategory: (c: WordCategoryId) => void;
  onToggleMute: () => void;
  onOpenLeaderboard: () => void;
  onStart: () => void;
}

export function TitleScreen({
  difficulty,
  category,
  muted,
  bestStreak,
  totalWins,
  onSelectDifficulty,
  onSelectCategory,
  onToggleMute,
  onOpenLeaderboard,
  onStart,
}: TitleScreenProps) {
  const activePoolCount = getCategoryWordCount(category, difficulty);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#07080b]">
      {/* Illustrated Key-Art Backdrop with slow ambient drift */}
      <img
        src={TITLE_KEYART_URL}
        alt="Patibolo gotico nella nebbia sotto la luna piena"
        referrerPolicy="no-referrer"
        className="animate-backdrop-pan pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-85"
      />

      {/* Measured left-weighted scrim keeping 35-45% calm negative space */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07080b]/96 via-[#07080b]/82 to-[#07080b]/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080b]/95 via-transparent to-[#07080b]/60"
      />

      {/* Top-right utility actions */}
      <div className="absolute right-6 top-6 z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-stone-700/60 bg-[#111318]/85 px-3.5 text-xs font-medium text-stone-200 transition-colors duration-150 hover:border-stone-500 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap"
        >
          <Trophy className="h-4 w-4 text-amber-400" />
          Classifica
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-700/60 bg-[#111318]/85 text-stone-300 transition-colors duration-150 hover:border-stone-500 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Left-aligned main menu column */}
      <main className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-8 sm:px-12 sm:py-10 lg:px-16">
        <div />

        <div className="max-w-xl space-y-7">
          {/* Bespoke SVG Title Lockup */}
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <svg
                viewBox="0 0 36 44"
                className="h-9 w-8 shrink-0 text-red-700"
                aria-hidden="true"
              >
                <path
                  d="M6 42 V4 H28 M6 13 L15 4 M24 4 V16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="square"
                />
                <ellipse
                  cx="24"
                  cy="22"
                  rx="4.2"
                  ry="6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <line
                  x1="2"
                  y1="42"
                  x2="18"
                  y2="42"
                  stroke="currentColor"
                  strokeWidth="2.4"
                />
              </svg>
              <span className="text-xs font-medium tracking-[0.22em] text-stone-400">
                IL PATIBOLO
              </span>
            </div>

            <h1 className="font-display text-balance text-4xl font-bold tracking-wider text-[#efeae0] sm:text-5xl lg:text-6xl">
              L&rsquo;IMPICCATO
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-stone-300/90 sm:text-base">
              Indovina la parola segreta prima che il corpo completi la condanna.
              Ogni errore stringe il cappio.
            </p>
          </div>

          {/* Interactive Difficulty Segmented Control */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>Difficoltà</span>
              <span className="text-stone-400">
                {DIFFICULTIES[difficulty].description}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-stone-800/90 bg-[#101217]/90 p-1">
              {(Object.keys(DIFFICULTIES) as DifficultyId[]).map((diffId) => {
                const active = difficulty === diffId;
                return (
                  <button
                    key={diffId}
                    type="button"
                    onClick={() => onSelectDifficulty(diffId)}
                    className={`min-h-[42px] rounded-md px-3 py-2 text-xs font-semibold tracking-wide transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:text-sm ${
                      active
                        ? 'bg-red-900/80 text-stone-100 shadow-sm'
                        : 'text-stone-400 hover:bg-stone-800/60 hover:text-stone-200'
                    }`}
                  >
                    {DIFFICULTIES[diffId].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Category Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>Archivio lessicale</span>
              <span className="font-mono-tabular text-stone-300">
                {activePoolCount.toLocaleString('it-IT')} parole pronte
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`min-h-[40px] truncate rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                      active
                        ? 'border-stone-500/80 bg-stone-800/85 text-stone-100'
                        : 'border-stone-800/80 bg-[#101217]/75 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                    }`}
                    title={cat.shortDesc}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Start CTA + Unboxed Metadata */}
          <div className="flex flex-wrap items-center gap-5 pt-1">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-red-800 px-7 py-3 text-sm font-semibold tracking-wide text-stone-100 transition-all duration-150 hover:bg-red-700 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              Inizia Partita
            </button>

            <div className="flex items-center gap-2.5 text-xs text-stone-400">
              <span className="font-mono-tabular">
                {TOTAL_WORD_COUNT.toLocaleString('it-IT')} parole totali
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                Miglior serie: {bestStreak}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Vittorie: {totalWins}</span>
            </div>
          </div>
        </div>

        {/* Single flat control-hint line */}
        <footer className="text-xs text-stone-500">
          Tastiera A–Z · ? Indizio · Invio Avvia / Nuova parola · Esc Pausa
        </footer>
      </main>
    </div>
  );
}
