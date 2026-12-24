/**
 * Gruppi di esercizi che la paziente può scegliere prima della sessione (HOME-5, decisione K1).
 * «Tutto», la sessione mista di §7.2, non è un gruppo: è l'assenza di scelta.
 */
import type { ExerciseCode } from './types';

export type GruppoEsercizi = 'parole' | 'leggere' | 'frasi' | 'dialoghi' | 'memoria';

/** Ordine delle schede, dopo «Tutto». */
export const GRUPPI: readonly GruppoEsercizi[] = [
  'parole',
  'leggere',
  'frasi',
  'dialoghi',
  'memoria',
];

export const ESERCIZI_DEL_GRUPPO: Readonly<Record<GruppoEsercizi, readonly ExerciseCode[]>> = {
  parole: ['ASC', 'NOM', 'AZI'],
  leggere: ['LEG', 'SCR', 'SIL'],
  frasi: ['FRA', 'RIT'],
  dialoghi: ['DIA'],
  memoria: ['COG-SEQ', 'COG-ORD', 'COG-ASF', 'COG-NBK'],
};

export function eGruppo(x: string | undefined): x is GruppoEsercizi {
  return GRUPPI.some((g) => g === x);
}

/** Con la scelta del tema accesa, il tema si chiede solo per i gruppi fatti di parole (K1). */
export function usaIlTema(g: GruppoEsercizi | undefined): boolean {
  return g === undefined || g === 'parole' || g === 'leggere';
}
