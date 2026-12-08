import { Trophy, X, Trash2 } from 'lucide-react';
import { DIFFICULTIES, type DifficultyId } from '../data/wordBank';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  streak: number;
  difficulty: DifficultyId;
  word: string;
  dateIso: string;
}

interface LeaderboardModalProps {
  entries: readonly LeaderboardEntry[];
  onClose: () => void;
  onClear: () => void;
}

export function LeaderboardModal({
  entries,
  onClose,
  onClear,
}: LeaderboardModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[86dvh] w-full max-w-lg flex-col rounded-xl border border-stone-800 bg-[#101217] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-800/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2
              id="leaderboard-title"
              className="font-display text-xl font-bold tracking-wider text-stone-100"
            >
              Classifica Sopravvissuti
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi classifica"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-800 text-stone-400 transition-colors hover:border-stone-600 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-400">
              Nessun punteggio registrato. Completa una parola e inserisci il tuo
              nome per entrare nella classifica.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-800/80 text-xs text-stone-400">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Nome</th>
                  <th className="py-2 pr-3 font-medium">Difficoltà</th>
                  <th className="py-2 pr-3 text-right font-medium">Serie</th>
                  <th className="py-2 text-right font-medium">Punti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/60">
                {entries.map((entry, idx) => (
                  <tr key={entry.id} className="text-stone-200">
                    <td className="font-mono-tabular py-3 pr-3 text-xs text-stone-400">
                      {idx + 1}.
                    </td>
                    <td className="py-3 pr-3 font-semibold text-stone-100">
                      <div className="max-w-[150px] truncate">{entry.name}</div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-stone-400">
                      {DIFFICULTIES[entry.difficulty]?.label ?? entry.difficulty}
                    </td>
                    <td className="font-mono-tabular py-3 pr-3 text-right text-stone-300">
                      {entry.streak}
                    </td>
                    <td className="font-mono-tabular py-3 text-right font-semibold text-amber-300">
                      {entry.score.toLocaleString('it-IT')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-800/80 px-6 py-3.5">
          {entries.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-stone-400 transition-colors hover:bg-red-950/40 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Azzera classifica
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg border border-stone-700 bg-stone-900/70 px-5 py-2 text-xs font-semibold text-stone-200 transition-colors hover:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
