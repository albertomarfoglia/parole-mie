/**
 * «Metti in ordine» (COG-ORD, mockup 11): 3–5 foto di un'attività quotidiana da mettere in
 * sequenza toccando ogni volta la foto che viene dopo (niente trascinamento). Il primo passo
 * è già al suo posto, per dare l'inizio. Alla fine l'app racconta la sequenza a voce.
 *
 * Livelli (COG-1, regole di EX-3): 1 = 2 foto tra cui scegliere; 2 = 3; 3 = tutte le rimaste.
 * Senza errori (H3): una foto sbagliata non si sposta e quella giusta si illumina piano.
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt } from '../types';
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export const PASSI_MINIMI = 3;
export const PASSI_MASSIMI = 5;
export const SCELTE_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = {
  1: 2,
  2: 3,
  3: PASSI_MASSIMI,
};

export interface StatoOrdine {
  passi: number;
  livello: Attempt['level'];
  /** Passi già al loro posto (il primo lo è da subito). */
  messi: number;
  /** Indici dei passi tra cui scegliere il prossimo. */
  scelte: number[];
  aiuti: number;
  suggerito?: number;
  finito: boolean;
}

export function puoiOrdinare(passi: number): boolean {
  return passi >= PASSI_MINIMI && passi <= PASSI_MASSIMI;
}

function nuoveScelte(
  passi: number,
  messi: number,
  livello: Attempt['level'],
  casuale: Casuale,
): number[] {
  const rimasti = Array.from({ length: passi - messi }, (_, i) => messi + i);
  const altri = mescola(rimasti.slice(1), casuale).slice(0, SCELTE_PER_LIVELLO[livello] - 1);
  return mescola([messi, ...altri], casuale);
}

/** Toglie l'illuminazione dopo una scelta giusta. */
function senzaSuggerimento(stato: StatoOrdine): StatoOrdine {
  const copia = { ...stato };
  delete copia.suggerito;
  return copia;
}

export function inizioOrdine(
  passi: number,
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): StatoOrdine {
  return {
    passi,
    livello,
    messi: 1,
    scelte: nuoveScelte(passi, 1, livello, casuale),
    aiuti: 0,
    finito: passi <= 1,
  };
}

export function passoOrdine(
  stato: StatoOrdine,
  indice: number,
  casuale: Casuale = Math.random,
): StatoOrdine {
  if (stato.finito || !stato.scelte.includes(indice)) return stato;
  if (indice !== stato.messi) return { ...stato, aiuti: stato.aiuti + 1, suggerito: stato.messi };
  const messi = stato.messi + 1;
  const resto = senzaSuggerimento(stato);
  if (messi >= stato.passi) return { ...resto, messi, scelte: [], finito: true };
  return { ...resto, messi, scelte: nuoveScelte(stato.passi, messi, stato.livello, casuale) };
}

export function esitoOrdine(stato: StatoOrdine): EsitoEsercizio {
  return esitoDaAiuti(stato.aiuti);
}
