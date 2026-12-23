/**
 * Parole «conquistate» (PROG-2, decisione Q4): dette senza aiuto in «Dillo tu» (EX-NOM)
 * in 3 giorni diversi del calendario locale. Contano tutte le fonti dell'esito
 * (autovalutazione, caregiver, ASR).
 */
import { giornoLocale, type GiornoIso } from './tempo';
import type { Attempt } from './types';

export const GIORNI_PER_CONQUISTA = 3;

type TentativoConquista = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;

export function eDettaSenzaAiuto(t: TentativoConquista): boolean {
  return t.exercise === 'NOM' && t.result === 'said' && t.hintsUsed === 0;
}

/** Giorni distinti, in ordine, in cui la parola è stata detta senza aiuto. */
export function giorniSenzaAiuto(tentativi: readonly TentativoConquista[]): GiornoIso[] {
  const giorni = new Set(tentativi.filter(eDettaSenzaAiuto).map((t) => giornoLocale(t.at)));
  return [...giorni].sort();
}

/** Aggiunge il giorno di un nuovo tentativo, se conta. Non modifica l'elenco ricevuto. */
export function aggiungiGiornoSenzaAiuto(
  giorni: readonly GiornoIso[],
  t: TentativoConquista,
): GiornoIso[] {
  if (!eDettaSenzaAiuto(t)) return [...giorni];
  return [...new Set([...giorni, giornoLocale(t.at)])].sort();
}

export function eConquistata(giorni: readonly GiornoIso[]): boolean {
  return giorni.length >= GIORNI_PER_CONQUISTA;
}

/** Vero solo nel momento in cui la parola diventa conquistata: serve per la festa grande (FB-3). */
export function eNuovaConquista(prima: readonly GiornoIso[], dopo: readonly GiornoIso[]): boolean {
  return !eConquistata(prima) && eConquistata(dopo);
}
