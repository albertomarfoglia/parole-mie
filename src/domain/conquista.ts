/**
 * Parole «conquistate» (PROG-2, decisione Q4): dette senza aiuto in «Dillo tu» (EX-NOM), o in
 * «Azioni» (EX-AZI) per i verbi con un video, in 3 giorni diversi del calendario locale. Contano tutte le fonti dell'esito
 * (autovalutazione, caregiver, ASR).
 */
import { giornoLocale, type GiornoIso } from './tempo';
import type { Attempt, ExerciseCode } from './types';

/**
 * Esercizi in cui la paziente dice la parola da sola: «Dillo tu» e, per i verbi con un video,
 * «Azioni» (M3, decisione I2). Contano allo stesso modo per conquista, ripasso e scala.
 */
export const ESERCIZI_DI_DENOMINAZIONE: readonly ExerciseCode[] = ['NOM', 'AZI'];

export function eDenominazione(e: ExerciseCode): boolean {
  return ESERCIZI_DI_DENOMINAZIONE.includes(e);
}

export const GIORNI_PER_CONQUISTA = 3;

type TentativoConquista = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;

export function eDettaSenzaAiuto(t: TentativoConquista): boolean {
  return eDenominazione(t.exercise) && t.result === 'said' && t.hintsUsed === 0;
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
