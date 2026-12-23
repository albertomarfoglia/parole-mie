/**
 * Termometro dell'umore (FB-8): tre faccine facoltative a fine sessione. Non è uno strumento
 * diagnostico. Al caregiver l'andamento; se la faccina più triste torna in 3 giorni diversi
 * negli ultimi 7, un avviso gentile suggerisce di parlarne con il medico o il logopedista
 * (decisione H8). La paziente non vede mai questo avviso.
 */
import { aggiungiGiorni, giornoLocale, inizioGiorno, type GiornoIso } from './tempo';
import type { Session } from './types';

export type Umore = NonNullable<Session['mood']>;

/** 1 = giù, 2 = così così, 3 = bene. */
export const UMORE_BASSO: Umore = 1;
export const GIORNI_FINESTRA_UMORE = 7;
export const GIORNI_UMORE_BASSO = 3;

type SessioneUmore = Pick<Session, 'startedAt' | 'mood'>;

export function umoreBassoDaSegnalare(sessioni: readonly SessioneUmore[], now: number): boolean {
  const da = aggiungiGiorni(inizioGiorno(now), -(GIORNI_FINESTRA_UMORE - 1));
  const giorni = new Set(
    sessioni
      .filter((s) => s.startedAt >= da && s.startedAt <= now && s.mood === UMORE_BASSO)
      .map((s) => giornoLocale(s.startedAt)),
  );
  return giorni.size >= GIORNI_UMORE_BASSO;
}

export interface UmoreDelGiorno {
  giorno: GiornoIso;
  /** Media delle faccine del giorno (1–3). */
  media: number;
}

/** Andamento per il caregiver: un valore per giorno con almeno una faccina, in ordine. */
export function andamentoUmore(sessioni: readonly SessioneUmore[]): UmoreDelGiorno[] {
  const perGiorno = new Map<GiornoIso, number[]>();
  for (const s of sessioni) {
    if (s.mood === undefined) continue;
    const g = giornoLocale(s.startedAt);
    perGiorno.set(g, [...(perGiorno.get(g) ?? []), s.mood]);
  }
  return [...perGiorno]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([giorno, valori]) => ({
      giorno,
      media: valori.reduce((a, b) => a + b, 0) / valori.length,
    }));
}
