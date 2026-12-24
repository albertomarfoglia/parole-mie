/**
 * Scala di ogni parola (§7.1, PATH-1, decisione Q5).
 *
 *   1 Ascolta e scegli · 2 Leggi e abbina · 3 Dillo con aiuto · 4 Dillo da sola
 *   5 Scrivila · 6 Usala
 *
 * - I gradini 1, 2, 3, 5, 6 si superano con un esito positivo del loro esercizio
 *   in `GIORNI_PER_GRADINO` giorni diversi; il 4 coincide con «parola conquistata».
 * - Si saltano i gradini il cui esercizio non è attivo (§7.1: il logopedista può saltarli).
 * - Il gradino attuale è quello dopo il più alto superato: chi dice la parola la sa anche
 *   riconoscere, anche se non ha mai fatto «Ascolta e scegli» su di essa (Ascolta e scegli
 *   si usa nel riscaldamento sulle parole già conquistate, §7.2).
 */
import { eConquistata, giorniSenzaAiuto } from './conquista';
import { giornoLocale } from './tempo';
import type { Attempt, ExerciseCode, WordProgress } from './types';

export type Gradino = WordProgress['ladderStep'];

export const GIORNI_PER_GRADINO = 2;

/** Esercizi che fanno superare ogni gradino. */
export const ESERCIZI_DEL_GRADINO: Readonly<Record<Gradino, readonly ExerciseCode[]>> = {
  1: ['ASC'],
  2: ['LEG'],
  3: ['NOM', 'AZI'],
  4: ['NOM', 'AZI'],
  5: ['SCR'],
  // Un dialogo non è legato a una parola: il gradino 6 si supera con «Chi fa cosa» (I4).
  6: ['FRA'],
};

const GRADINI: readonly Gradino[] = [1, 2, 3, 4, 5, 6];

type TentativoScala = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;

export function gradiniAttivi(eserciziAttivi: readonly ExerciseCode[]): Gradino[] {
  const attivi = new Set(eserciziAttivi);
  return GRADINI.filter((g) => ESERCIZI_DEL_GRADINO[g].some((e) => attivi.has(e)));
}

export function gradinoSuperato(g: Gradino, tentativi: readonly TentativoScala[]): boolean {
  if (g === 4) return eConquistata(giorniSenzaAiuto(tentativi));
  const esercizi = new Set(ESERCIZI_DEL_GRADINO[g]);
  const giorni = new Set(
    tentativi
      .filter((t) => esercizi.has(t.exercise) && t.result === 'said')
      .map((t) => giornoLocale(t.at)),
  );
  return giorni.size >= GIORNI_PER_GRADINO;
}

export interface StatoScala {
  /** Gradino su cui la parola sta lavorando. */
  gradino: Gradino;
  superati: Gradino[];
  /** Tutti i gradini attivi sono superati. */
  completata: boolean;
}

export function statoScala(
  tentativi: readonly TentativoScala[],
  eserciziAttivi: readonly ExerciseCode[],
): StatoScala {
  const attivi = gradiniAttivi(eserciziAttivi);
  const superati = attivi.filter((g) => gradinoSuperato(g, tentativi));
  const piuAlto = superati.at(-1);
  const successivo = piuAlto === undefined ? attivi[0] : attivi.find((g) => g > piuAlto);
  return {
    gradino: successivo ?? piuAlto ?? 1,
    superati,
    completata: attivi.length > 0 && successivo === undefined,
  };
}
