/**
 * Ripetizione spaziata con 5 scatole di Leitner (NAME-6, decisione Q1).
 *
 * - Muove le scatole solo «Dillo tu» (EX-NOM), il nucleo della sessione (§7.2).
 * - Detta senza aiuto → sale di una scatola; con l'aiuto 1 o 2 → resta;
 *   con l'aiuto 3 (parola intera) o «Ancora» → torna alla scatola 1.
 * - La paziente non vede mai le scatole.
 */
import { eDenominazione } from './conquista';
import { aggiungiGiorni, inizioGiorno } from './tempo';
import type { Attempt, WordProgress } from './types';

export type Scatola = WordProgress['box'];

/**
 * Giorni di attesa prima del ripasso. Scatola 1: subito, cioè alla sessione successiva
 * (il generatore di sessione non ripropone una parola già vista nella stessa sessione).
 */
export const INTERVALLI_GIORNI: Readonly<Record<Scatola, number>> = {
  1: 0,
  2: 1,
  3: 3,
  4: 7,
  5: 14,
};

export interface StatoLeitner {
  box: Scatola;
  /** Da quando la parola è di nuovo da ripassare (ms). */
  dueAt: number;
}

/** Una parola nuova è subito da ripassare, nella scatola 1. */
export const STATO_LEITNER_INIZIALE: StatoLeitner = { box: 1, dueAt: 0 };

type TentativoLeitner = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;

export type Movimento = 'sale' | 'resta' | 'torna';

export function movimento(t: Pick<Attempt, 'result' | 'hintsUsed'>): Movimento {
  if (t.result !== 'said' || t.hintsUsed === 3) return 'torna';
  return t.hintsUsed === 0 ? 'sale' : 'resta';
}

/** Momento del prossimo ripasso: dall'inizio del giorno stabilito, così vale per tutta la giornata. */
export function prossimoRipasso(box: Scatola, at: number): number {
  const giorni = INTERVALLI_GIORNI[box];
  return giorni === 0 ? at : inizioGiorno(aggiungiGiorni(at, giorni));
}

export function aggiornaLeitner(stato: StatoLeitner, t: TentativoLeitner): StatoLeitner {
  if (!eDenominazione(t.exercise)) return stato;
  const m = movimento(t);
  const box: Scatola =
    m === 'torna' ? 1 : m === 'sale' ? (Math.min(stato.box + 1, 5) as Scatola) : stato.box;
  return { box, dueAt: prossimoRipasso(box, t.at) };
}

/**
 * Parole da ripassare adesso: prima le più difficili (scatola bassa), poi quelle in attesa
 * da più tempo. L'ordine è stabile, a parità di tutto decide l'id.
 */
export function daRipassare<T extends Pick<WordProgress, 'wordId' | 'box' | 'dueAt'>>(
  progressi: readonly T[],
  now: number,
): T[] {
  return progressi
    .filter((p) => p.dueAt <= now)
    .sort((a, b) => a.box - b.box || a.dueAt - b.dueAt || a.wordId.localeCompare(b.wordId));
}
