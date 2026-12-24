/**
 * Esito degli esercizi «senza errori» (Scrivi, Componi e i cognitivi, decisione H3): una scelta
 * sbagliata non viene mai inserita, la scelta giusta si illumina piano e conta come un aiuto.
 * Riuscito da sola se non è servito nessun aiuto.
 */
import type { Attempt } from '../types';

export type EsitoEsercizio = Pick<Attempt, 'result' | 'hintsUsed'>;

export function esitoDaAiuti(aiuti: number): EsitoEsercizio {
  return {
    result: aiuti === 0 ? 'said' : 'again',
    hintsUsed: Math.min(3, Math.max(0, aiuti)) as Attempt['hintsUsed'],
  };
}
