/**
 * Registrazioni delle sillabe di una parola (EX-RIT, SYL-2, decisione J7): servono a
 * «Ritmo e melodia», dove ogni sillaba si canta con la voce sopra la nota, e a «Componi».
 * Sono facoltative; la prima sillaba è quella registrata per l'aiuto di «Dillo tu».
 */
import type { Word } from './types';

/** La registrazione della sillaba al posto `i`, se c'è. */
export function audioDellaSillaba(
  w: Pick<Word, 'audioFirstSyllableId' | 'audioSyllableIds'>,
  i: number,
): string | undefined {
  if (i === 0) return w.audioFirstSyllableId;
  return w.audioSyllableIds?.[i] ?? undefined;
}

/**
 * Quando le sillabe cambiano, restano solo le registrazioni delle sillabe rimaste uguali e
 * nello stesso posto: «ca-sa» corretta in «cas-a» le perde tutte e due.
 */
export function allineaAudioSillabe(
  prima: readonly string[],
  dopo: readonly string[],
  ids: readonly (string | null)[] | undefined,
): (string | null)[] {
  return dopo.map((s, i) => (i > 0 && prima[i] === s ? (ids?.[i] ?? null) : null));
}

/** Registrazioni di sillabe che `prima` aveva e `dopo` non ha più. */
export function audioSillabeTolti(
  prima: readonly (string | null)[] | undefined,
  dopo: readonly (string | null)[] | undefined,
): string[] {
  const restano = new Set(dopo ?? []);
  return (prima ?? []).filter((id): id is string => id !== null && !restano.has(id));
}

/** Tutte le registrazioni delle sillabe di una parola, per backup ed eliminazione. */
export function idAudioSillabe(w: Pick<Word, 'audioSyllableIds'>): string[] {
  return (w.audioSyllableIds ?? []).filter((id): id is string => id !== null);
}
