import { MACABRO_WORDS } from './words/macabroMistero';
import { NATURA_WORDS } from './words/naturaAnimali';
import { SCIENZA_WORDS } from './words/corpoScienza';
import { STORIA_ARTE_WORDS } from './words/storiaArte';
import { VITA_OGGETTI_WORDS } from './words/vitaOggetti';
import { AZIONI_CONCETTI_WORDS } from './words/azioniConcetti';

export type WordCategoryId =
  | 'TUTTE'
  | 'MACABRO'
  | 'NATURA'
  | 'SCIENZA'
  | 'STORIA'
  | 'VITA'
  | 'AZIONI';

export type DifficultyId = 'FACILE' | 'CLASSICO' | 'SPIETATO';

export interface WordEntry {
  word: string;
  category: Exclude<WordCategoryId, 'TUTTE'>;
  categoryLabel: string;
}

export interface CategoryMeta {
  id: WordCategoryId;
  label: string;
  shortDesc: string;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
  maxErrors: number;
  initialHints: number;
  minLen: number;
  maxLen: number;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  { id: 'TUTTE', label: 'Tutte', shortDesc: 'Intero archivio lessicale' },
  { id: 'MACABRO', label: 'Macabro & Mistero', shortDesc: 'Ombre, gotico, enigmi' },
  { id: 'NATURA', label: 'Natura & Animali', shortDesc: 'Flora, fauna, paesaggi' },
  { id: 'SCIENZA', label: 'Corpo & Scienza', shortDesc: 'Anatomia, fisica, cosmo' },
  { id: 'STORIA', label: 'Storia & Arte', shortDesc: 'Mitologia, musica, storia' },
  { id: 'VITA', label: 'Oggetti & Vita', shortDesc: 'Mestieri, casa, strumenti' },
  { id: 'AZIONI', label: 'Azioni & Concetti', shortDesc: 'Verbi, emozioni, idee' },
];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  FACILE: {
    id: 'FACILE',
    label: 'Facile',
    description: '4–7 lettere · 7 errori · 2 indizi',
    maxErrors: 7,
    initialHints: 2,
    minLen: 4,
    maxLen: 7,
  },
  CLASSICO: {
    id: 'CLASSICO',
    label: 'Classico',
    description: '5–10 lettere · 6 errori · 1 indizio',
    maxErrors: 6,
    initialHints: 1,
    minLen: 5,
    maxLen: 10,
  },
  SPIETATO: {
    id: 'SPIETATO',
    label: 'Spietato',
    description: '8–15 lettere · 6 errori · 0 indizi',
    maxErrors: 6,
    initialHints: 0,
    minLen: 8,
    maxLen: 15,
  },
};

const RAW_SOURCES: Array<{
  category: Exclude<WordCategoryId, 'TUTTE'>;
  label: string;
  words: readonly string[];
}> = [
  { category: 'MACABRO', label: 'Macabro & Mistero', words: MACABRO_WORDS },
  { category: 'NATURA', label: 'Natura & Animali', words: NATURA_WORDS },
  { category: 'SCIENZA', label: 'Corpo & Scienza', words: SCIENZA_WORDS },
  { category: 'STORIA', label: 'Storia & Arte', words: STORIA_ARTE_WORDS },
  { category: 'VITA', label: 'Oggetti & Vita', words: VITA_OGGETTI_WORDS },
  { category: 'AZIONI', label: 'Azioni & Concetti', words: AZIONI_CONCETTI_WORDS },
];

// Normalize accents to A-Z cleanly and filter out invalid tokens
function normalizeItalianWord(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
}

const seen = new Set<string>();
const ALL_WORDS: WordEntry[] = [];

for (const source of RAW_SOURCES) {
  for (const raw of source.words) {
    const clean = normalizeItalianWord(raw);
    if (clean.length >= 4 && clean.length <= 15 && !seen.has(clean)) {
      seen.add(clean);
      ALL_WORDS.push({
        word: clean,
        category: source.category,
        categoryLabel: source.label,
      });
    }
  }
}

export const TOTAL_WORD_COUNT = ALL_WORDS.length;

export function getCategoryWordCount(category: WordCategoryId, difficulty: DifficultyId): number {
  const cfg = DIFFICULTIES[difficulty];
  return ALL_WORDS.filter(
    (entry) =>
      (category === 'TUTTE' || entry.category === category) &&
      entry.word.length >= cfg.minLen &&
      entry.word.length <= cfg.maxLen
  ).length;
}

export function pickRandomWord(
  category: WordCategoryId,
  difficulty: DifficultyId,
  excludeWords: Set<string>
): WordEntry {
  const cfg = DIFFICULTIES[difficulty];
  let pool = ALL_WORDS.filter(
    (entry) =>
      (category === 'TUTTE' || entry.category === category) &&
      entry.word.length >= cfg.minLen &&
      entry.word.length <= cfg.maxLen
  );

  if (pool.length === 0) {
    pool = ALL_WORDS.filter((entry) => category === 'TUTTE' || entry.category === category);
  }

  const unplayed = pool.filter((entry) => !excludeWords.has(entry.word));
  const candidates = unplayed.length > 0 ? unplayed : pool;

  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}
