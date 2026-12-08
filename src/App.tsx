import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Pause, RotateCcw, Volume2, VolumeX, Check, X, Trophy } from 'lucide-react';
import {
  DIFFICULTIES,
  pickRandomWord,
  type DifficultyId,
  type WordCategoryId,
  type WordEntry,
} from './data/wordBank';
import { GallowsStage } from './components/GallowsStage';
import { TitleScreen } from './components/TitleScreen';
import { GameOverModal, PauseModal } from './components/GameModals';
import { LeaderboardModal, type LeaderboardEntry } from './components/LeaderboardModal';
import { soundFx } from './utils/soundFx';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

const ARENA_BACKDROP_URL = '/src/assets/images/macabre_gallows_backdrop_1796724415193.jpg';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
] as const;

const STORAGE_KEY = 'impiccato_patibolo_stats_v1';
const LEADERBOARD_KEY = 'impiccato_patibolo_leaderboard_v1';

interface SavedStats {
  bestStreak: number;
  totalWins: number;
  totalGames: number;
  muted: boolean;
  difficulty: DifficultyId;
  category: WordCategoryId;
  lastPlayerName: string;
}

function loadStats(): SavedStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedStats>;
      return {
        bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
        totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
        totalGames: typeof parsed.totalGames === 'number' ? parsed.totalGames : 0,
        muted: Boolean(parsed.muted),
        difficulty: parsed.difficulty && parsed.difficulty in DIFFICULTIES ? parsed.difficulty : 'CLASSICO',
        category: parsed.category ?? 'TUTTE',
        lastPlayerName: typeof parsed.lastPlayerName === 'string' ? parsed.lastPlayerName : '',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    bestStreak: 0,
    totalWins: 0,
    totalGames: 0,
    muted: false,
    difficulty: 'CLASSICO',
    category: 'TUTTE',
    lastPlayerName: '',
  };
}

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function computeRoundPoints(
  wordLength: number,
  difficulty: DifficultyId,
  errors: number,
  maxErrors: number,
  hintsUsed: number
): number {
  const mult = difficulty === 'SPIETATO' ? 2.2 : difficulty === 'CLASSICO' ? 1.5 : 1;
  const base = wordLength * 15 * mult;
  const accuracyBonus = Math.max(0, maxErrors - errors) * 20;
  const hintPenalty = hintsUsed * 15;
  return Math.max(20, Math.round(base + accuracyBonus - hintPenalty));
}

export default function App() {
  const initialStats = useMemo(() => loadStats(), []);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<DifficultyId>(initialStats.difficulty);
  const [category, setCategory] = useState<WordCategoryId>(initialStats.category);
  const [muted, setMuted] = useState<boolean>(initialStats.muted);

  const [streak, setStreak] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [bestStreak, setBestStreak] = useState(initialStats.bestStreak);
  const [totalWins, setTotalWins] = useState(initialStats.totalWins);
  const [totalGames, setTotalGames] = useState(initialStats.totalGames);

  const [lastPlayerName, setLastPlayerName] = useState(initialStats.lastPlayerName);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const [scoreToSave, setScoreToSave] = useState(0);
  const [streakToSave, setStreakToSave] = useState(0);
  const [scoreSaved, setScoreSaved] = useState(false);

  const [currentEntry, setCurrentEntry] = useState<WordEntry>(() =>
    pickRandomWord(initialStats.category, initialStats.difficulty, new Set())
  );
  const [guessedLetters, setGuessedLetters] = useState<Set<string>>(() => new Set());
  const [hintsLeft, setHintsLeft] = useState<number>(DIFFICULTIES[initialStats.difficulty].initialHints);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('Scegli una lettera per iniziare.');
  const [justErrored, setJustErrored] = useState(false);

  const usedWordsRef = useRef<Set<string>>(new Set());
  const errorFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundFx.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    try {
      const payload: SavedStats = {
        bestStreak,
        totalWins,
        totalGames,
        muted,
        difficulty,
        category,
        lastPlayerName,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [bestStreak, totalWins, totalGames, muted, difficulty, category, lastPlayerName]);

  useEffect(() => {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard));
    } catch {
      // Ignore storage write errors
    }
  }, [leaderboard]);

  const diffConfig = DIFFICULTIES[difficulty];
  const wordLetters = useMemo(() => currentEntry.word.split(''), [currentEntry.word]);

  const wrongLetters = useMemo(
    () => Array.from(guessedLetters).filter((l) => !currentEntry.word.includes(l)),
    [guessedLetters, currentEntry.word]
  );

  const errors = wrongLetters.length;
  const isLost = errors >= diffConfig.maxErrors;
  const isWon = useMemo(
    () => wordLetters.length > 0 && wordLetters.every((l) => guessedLetters.has(l)),
    [wordLetters, guessedLetters]
  );

  const startNewRound = useCallback(
    (nextCat: WordCategoryId = category, nextDiff: DifficultyId = difficulty) => {
      if (errorFlashTimerRef.current) {
        window.clearTimeout(errorFlashTimerRef.current);
      }
      const next = pickRandomWord(nextCat, nextDiff, usedWordsRef.current);
      usedWordsRef.current.add(next.word);
      if (usedWordsRef.current.size > 1500) {
        usedWordsRef.current.clear();
        usedWordsRef.current.add(next.word);
      }
      setCurrentEntry(next);
      setGuessedLetters(new Set());
      setHintsLeft(DIFFICULTIES[nextDiff].initialHints);
      setFeedbackMsg('Indovina la parola prima che la corda si chiuda.');
      setJustErrored(false);
      setScoreSaved(false);
      setGameState('PLAYING');
    },
    [category, difficulty]
  );

  const handleSaveScore = useCallback(
    (playerName: string) => {
      const cleanName = playerName.trim().slice(0, 24);
      if (!cleanName || scoreToSave <= 0 || scoreSaved) return;
      setLastPlayerName(cleanName);

      const newEntry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanName,
        score: scoreToSave,
        streak: streakToSave,
        difficulty,
        word: currentEntry.word,
        dateIso: new Date().toISOString(),
      };

      setLeaderboard((prev) =>
        [...prev, newEntry]
          .sort((a, b) => b.score - a.score || b.streak - a.streak)
          .slice(0, 15)
      );
      setScoreSaved(true);
    },
    [scoreToSave, streakToSave, scoreSaved, difficulty, currentEntry.word]
  );

  const handleGuessLetter = useCallback(
    (rawLetter: string) => {
      if (gameState !== 'PLAYING' || isWon || isLost || showLeaderboard) return;
      const letter = rawLetter.toUpperCase();
      if (!/^[A-Z]$/.test(letter) || guessedLetters.has(letter)) return;

      const nextGuessed = new Set(guessedLetters);
      nextGuessed.add(letter);
      setGuessedLetters(nextGuessed);

      const inWord = currentEntry.word.includes(letter);

      if (inWord) {
        const occurrences = wordLetters.filter((l) => l === letter).length;
        const wonNow = wordLetters.every((l) => nextGuessed.has(l));

        if (wonNow) {
          soundFx.playVictory();
          const hintsUsed = diffConfig.initialHints - hintsLeft;
          const pts = computeRoundPoints(
            wordLetters.length,
            difficulty,
            wrongLetters.length,
            diffConfig.maxErrors,
            hintsUsed
          );
          const nextScore = sessionScore + pts;
          const nextStreak = streak + 1;
          setSessionScore(nextScore);
          setStreak(nextStreak);
          setScoreToSave(nextScore);
          setStreakToSave(nextStreak);
          setScoreSaved(false);
          setBestStreak((prev) => Math.max(prev, nextStreak));
          setTotalWins((prev) => prev + 1);
          setTotalGames((prev) => prev + 1);
          setFeedbackMsg('Parola completata! Ti sei salvato dal patibolo.');
          setGameState('GAME_OVER');
        } else {
          soundFx.playCorrect();
          setFeedbackMsg(
            occurrences > 1
              ? `Lettera ${letter} presente (${occurrences} volte).`
              : `Lettera ${letter} corretta.`
          );
        }
      } else {
        const nextErrors = wrongLetters.length + 1;
        setJustErrored(true);
        if (errorFlashTimerRef.current) {
          window.clearTimeout(errorFlashTimerRef.current);
        }
        errorFlashTimerRef.current = window.setTimeout(() => {
          setJustErrored(false);
        }, 680);

        if (nextErrors >= diffConfig.maxErrors) {
          soundFx.playDefeat();
          setScoreToSave(sessionScore);
          setStreakToSave(streak);
          setScoreSaved(false);
          setSessionScore(0);
          setStreak(0);
          setTotalGames((prev) => prev + 1);
          setFeedbackMsg('Nessun tentativo rimasto. La sentenza è compiuta.');
          setGameState('GAME_OVER');
        } else {
          const bodyStage = diffConfig.maxErrors === 7 ? nextErrors - 1 : nextErrors;
          soundFx.playWrong(bodyStage);
          const remaining = diffConfig.maxErrors - nextErrors;
          setFeedbackMsg(
            `Errore (${letter}) — ${remaining} ${remaining === 1 ? 'tentativo rimasto' : 'tentativi rimasti'}.`
          );
        }
      }
    },
    [
      gameState,
      isWon,
      isLost,
      showLeaderboard,
      guessedLetters,
      currentEntry.word,
      wordLetters,
      streak,
      sessionScore,
      hintsLeft,
      difficulty,
      wrongLetters.length,
      diffConfig.maxErrors,
      diffConfig.initialHints,
    ]
  );

  const handleUseHint = useCallback(() => {
    if (gameState !== 'PLAYING' || hintsLeft <= 0 || isWon || isLost || showLeaderboard) return;
    const unrevealed = Array.from(
      new Set(wordLetters.filter((l) => !guessedLetters.has(l)))
    );
    if (unrevealed.length === 0) return;

    const picked = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    const nextGuessed = new Set(guessedLetters);
    nextGuessed.add(picked);
    const nextHintsLeft = hintsLeft - 1;
    setGuessedLetters(nextGuessed);
    setHintsLeft(nextHintsLeft);

    const wonNow = wordLetters.every((l) => nextGuessed.has(l));
    if (wonNow) {
      soundFx.playVictory();
      const hintsUsed = diffConfig.initialHints - nextHintsLeft;
      const pts = computeRoundPoints(
        wordLetters.length,
        difficulty,
        wrongLetters.length,
        diffConfig.maxErrors,
        hintsUsed
      );
      const nextScore = sessionScore + pts;
      const nextStreak = streak + 1;
      setSessionScore(nextScore);
      setStreak(nextStreak);
      setScoreToSave(nextScore);
      setStreakToSave(nextStreak);
      setScoreSaved(false);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setTotalWins((prev) => prev + 1);
      setTotalGames((prev) => prev + 1);
      setFeedbackMsg(`Indizio (${picked}) — parola completata!`);
      setGameState('GAME_OVER');
    } else {
      soundFx.playHint();
      setFeedbackMsg(`Indizio rivelato: lettera ${picked}.`);
    }
  }, [
    gameState,
    hintsLeft,
    isWon,
    isLost,
    showLeaderboard,
    wordLetters,
    guessedLetters,
    streak,
    sessionScore,
    difficulty,
    wrongLetters.length,
    diffConfig.initialHints,
    diffConfig.maxErrors,
  ]);

  // Global physical keyboard handler (ignores typing inside name input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (showLeaderboard) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowLeaderboard(false);
        }
        return;
      }

      if (gameState === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startNewRound();
        }
        return;
      }

      if (gameState === 'PAUSED') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setGameState('PLAYING');
        }
        return;
      }

      if (gameState === 'GAME_OVER') {
        if (e.key === 'Enter') {
          e.preventDefault();
          startNewRound();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setGameState('TITLE_MENU');
        }
        return;
      }

      // PLAYING state
      if (e.key === 'Escape') {
        e.preventDefault();
        setGameState('PAUSED');
        return;
      }
      if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        handleUseHint();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        startNewRound();
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleGuessLetter(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, showLeaderboard, startNewRound, handleGuessLetter, handleUseHint]);

  const slotSizeClass =
    wordLetters.length >= 13
      ? 'h-10 w-8 text-lg sm:h-12 sm:w-10 sm:text-2xl'
      : wordLetters.length >= 10
        ? 'h-11 w-9 text-xl sm:h-14 sm:w-11 sm:text-2xl'
        : 'h-12 w-10 text-xl sm:h-16 sm:w-13 sm:text-3xl';

  return (
    <>
      {gameState === 'TITLE_MENU' ? (
        <TitleScreen
          difficulty={difficulty}
          category={category}
          muted={muted}
          bestStreak={bestStreak}
          totalWins={totalWins}
          onSelectDifficulty={setDifficulty}
          onSelectCategory={setCategory}
          onToggleMute={() => setMuted((m) => !m)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onStart={() => startNewRound(category, difficulty)}
        />
      ) : (
        <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#08090c] text-[#e7e2d8]">
          {/* Macabre Gothic Courtyard Backdrop */}
          <img
            src={ARENA_BACKDROP_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07080b]/85 via-[#090a0e]/70 to-[#07080b]/92"
          />

          {/* Subtle drifting mist layers */}
          <div
            aria-hidden="true"
            className="animate-fog-a pointer-events-none absolute -inset-x-20 bottom-0 h-56 opacity-35"
            style={{
              background:
                'radial-gradient(ellipse at 30% 100%, rgba(148, 163, 184, 0.22), transparent 65%), radial-gradient(ellipse at 75% 100%, rgba(100, 116, 139, 0.18), transparent 60%)',
            }}
          />
          <div
            aria-hidden="true"
            className="animate-fog-b pointer-events-none absolute -inset-x-24 bottom-0 h-44 opacity-25"
            style={{
              background:
                'radial-gradient(ellipse at 55% 100%, rgba(203, 213, 225, 0.16), transparent 62%)',
            }}
          />

          {/* Brief crimson impact vignette on wrong guess */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
              justErrored ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              boxShadow: 'inset 0 0 110px rgba(185, 28, 28, 0.42)',
            }}
          />

          {/* Unobtrusive Top HUD Bar */}
          <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-stone-800/70 bg-[#090a0e]/75 px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-2 text-xs text-stone-400 sm:text-sm">
              <span className="truncate font-medium text-stone-200">
                {currentEntry.categoryLabel}
              </span>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <span className="hidden whitespace-nowrap sm:inline">
                {diffConfig.label}
              </span>
              <span aria-hidden="true" className="hidden text-stone-600 sm:inline">
                ·
              </span>
              <span className="font-mono-tabular whitespace-nowrap">
                {wordLetters.length} lettere
              </span>
            </div>

            <div className="hidden items-center gap-3 md:flex" aria-label={`Errori ${errors} su ${diffConfig.maxErrors}`}>
              <span className="font-mono-tabular text-xs text-stone-300">
                Errori {errors}/{diffConfig.maxErrors}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: diffConfig.maxErrors }).map((_, idx) => {
                  const filled = idx < errors;
                  return (
                    <span
                      key={idx}
                      className={`h-2 w-5 rounded-xs transition-colors duration-150 ${
                        filled ? 'bg-red-600' : 'bg-stone-800'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono-tabular mr-1 hidden text-xs text-stone-300 sm:inline">
                Serie: {streak} · {sessionScore.toLocaleString('it-IT')} pt
              </span>

              <button
                type="button"
                onClick={handleUseHint}
                disabled={hintsLeft <= 0 || isWon || isLost}
                title="Rivela una lettera (?)"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-700/80 bg-[#12141a] px-3 text-xs font-medium text-amber-300 transition-colors duration-150 hover:border-amber-500/60 hover:bg-[#191b23] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Indizio ({hintsLeft})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLeaderboard(true)}
                title="Classifica"
                aria-label="Classifica"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-800 bg-[#12141a] text-amber-400 transition-colors duration-150 hover:border-stone-600 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
              >
                <Trophy className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => startNewRound()}
                title="Nuova parola (Invio)"
                aria-label="Nuova parola"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-800 bg-[#12141a] text-stone-300 transition-colors duration-150 hover:border-stone-600 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-800 bg-[#12141a] text-stone-300 transition-colors duration-150 hover:border-stone-600 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setGameState('PAUSED')}
                aria-label="Pausa (Esc)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-800 bg-[#12141a] text-stone-300 transition-colors duration-150 hover:border-stone-600 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Main Playfield */}
          <main className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-3 px-4 py-3 sm:px-8 sm:py-5 lg:grid-cols-[42%_58%] lg:gap-8 lg:px-12">
            <section
              aria-label="Patibolo"
              className="relative flex min-h-[220px] items-center justify-center rounded-xl border border-stone-800/60 bg-[#0b0c10]/55 p-3 sm:p-4 lg:min-h-0"
            >
              <GallowsStage
                errors={errors}
                maxErrors={diffConfig.maxErrors}
                isLost={isLost}
                isWon={isWon}
                justErrored={justErrored}
              />
            </section>

            <section
              aria-label="Parola e tastiera"
              className="flex min-h-0 flex-col items-center justify-between gap-4 py-1 sm:py-3"
            >
              <div className="flex w-full flex-1 flex-col items-center justify-center gap-4">
                <div
                  className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2.5"
                  aria-label="Parola segreta"
                >
                  {wordLetters.map((letter, idx) => {
                    const revealed = guessedLetters.has(letter);
                    const missedReveal = isLost && !revealed;

                    return (
                      <div
                        key={`${currentEntry.word}-${idx}`}
                        className={`flex items-center justify-center rounded-md border-b-2 transition-colors duration-150 ${slotSizeClass} ${
                          revealed
                            ? 'border-stone-400 bg-[#151820]/85 text-[#f3efe6]'
                            : missedReveal
                              ? 'border-red-600/80 bg-red-950/40 text-red-400'
                              : 'border-stone-700 bg-[#0f1116]/75 text-transparent'
                        }`}
                      >
                        {(revealed || missedReveal) && (
                          <span className="font-display animate-letter-reveal font-bold">
                            {letter}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col items-center gap-1.5 text-center">
                  <p className="text-xs font-medium text-stone-300 sm:text-sm">
                    {feedbackMsg}
                  </p>
                  {wrongLetters.length > 0 && (
                    <div className="flex items-center gap-2 text-xs text-red-400/90">
                      <span className="text-stone-500">Lettere errate:</span>
                      <span className="font-mono-tabular tracking-widest line-through">
                        {wrongLetters.join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive QWERTY Keyboard */}
              <div className="w-full max-w-2xl space-y-2 pb-1">
                {KEYBOARD_ROWS.map((row, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="flex items-center justify-center gap-1.5 sm:gap-2"
                  >
                    {row.map((letter) => {
                      const isGuessed = guessedLetters.has(letter);
                      const isCorrect = isGuessed && currentEntry.word.includes(letter);
                      const isWrong = isGuessed && !isCorrect;

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isGuessed || isWon || isLost}
                          onClick={() => handleGuessLetter(letter)}
                          aria-label={`Lettera ${letter}${
                            isCorrect ? ' corretta' : isWrong ? ' errata' : ''
                          }`}
                          className={`relative flex min-h-[44px] min-w-[30px] flex-1 max-w-[54px] items-center justify-center rounded-lg border text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:min-h-[50px] sm:text-base ${
                            isCorrect
                              ? 'border-emerald-700/70 bg-emerald-950/55 text-emerald-300 cursor-default'
                              : isWrong
                                ? 'border-red-900/50 bg-[#100c0d]/70 text-stone-600 cursor-not-allowed'
                                : 'border-stone-700/70 bg-[#14171f]/90 text-stone-100 hover:border-stone-500 hover:bg-[#1c202b] active:scale-95'
                          }`}
                        >
                          <span className={isWrong ? 'line-through decoration-red-700/80' : ''}>
                            {letter}
                          </span>
                          {isCorrect && (
                            <Check
                              aria-hidden="true"
                              className="absolute right-1 top-1 h-2.5 w-2.5 text-emerald-400"
                            />
                          )}
                          {isWrong && (
                            <X
                              aria-hidden="true"
                              className="absolute right-1 top-1 h-2.5 w-2.5 text-red-700/80"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          </main>

          {gameState === 'PAUSED' && (
            <PauseModal
              onResume={() => setGameState('PLAYING')}
              onNewWord={() => startNewRound()}
              onOpenLeaderboard={() => setShowLeaderboard(true)}
              onBackToMenu={() => setGameState('TITLE_MENU')}
            />
          )}

          {gameState === 'GAME_OVER' && (
            <GameOverModal
              outcome={isWon ? 'WON' : 'LOST'}
              word={currentEntry.word}
              categoryLabel={currentEntry.categoryLabel}
              errors={errors}
              maxErrors={diffConfig.maxErrors}
              streak={streak}
              bestStreak={bestStreak}
              scoreToSave={scoreToSave}
              streakToSave={streakToSave}
              scoreSaved={scoreSaved}
              defaultPlayerName={lastPlayerName}
              onSaveScore={handleSaveScore}
              onOpenLeaderboard={() => setShowLeaderboard(true)}
              onPlayAgain={() => startNewRound()}
              onBackToMenu={() => setGameState('TITLE_MENU')}
            />
          )}
        </div>
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={leaderboard}
          onClose={() => setShowLeaderboard(false)}
          onClear={() => setLeaderboard([])}
        />
      )}
    </>
  );
}
