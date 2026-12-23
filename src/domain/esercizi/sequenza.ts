/**
 * «Ricorda la sequenza» (COG-SEQ, mockup 10): si illuminano 2, poi 3, poi 4 foto e la paziente
 * le tocca nello stesso ordine. Non verbale. «Rivedi» rimostra la sequenza senza penalità.
 * Senza errori (H3): una foto sbagliata non conta come toccata, quella giusta si illumina piano.
 * Livelli con le regole di EX-3 (COG-1).
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt } from '../types';
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export const LUNGHEZZA_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = {
  1: 2,
  2: 3,
  3: 4,
};
export const FOTO_IN_GRIGLIA = 6;

export interface StatoSequenza {
  /** Foto della griglia (id dei media). */
  griglia: string[];
  /** Ordine da ricordare. */
  ordine: string[];
  toccate: number;
  aiuti: number;
  suggerita?: string;
  finito: boolean;
}

/** Servono almeno 3 foto diverse: 2 da ricordare e una in più. */
export function puoiRicordare(foto: readonly string[]): boolean {
  return new Set(foto).size >= 3;
}

/** Toglie l'illuminazione dopo una scelta giusta. */
function senzaSuggerimento(stato: StatoSequenza): StatoSequenza {
  const copia = { ...stato };
  delete copia.suggerita;
  return copia;
}

export function inizioSequenza(
  foto: readonly string[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): StatoSequenza {
  const diverse = mescola([...new Set(foto)], casuale);
  const griglia = diverse.slice(0, FOTO_IN_GRIGLIA);
  const lunghezza = Math.min(LUNGHEZZA_PER_LIVELLO[livello], griglia.length - 1);
  const ordine = mescola(griglia, casuale).slice(0, Math.max(2, lunghezza));
  return { griglia, ordine, toccate: 0, aiuti: 0, finito: false };
}

export function passoSequenza(stato: StatoSequenza, foto: string): StatoSequenza {
  const attesa = stato.ordine[stato.toccate];
  if (stato.finito || attesa === undefined) return stato;
  if (foto !== attesa) return { ...stato, aiuti: stato.aiuti + 1, suggerita: attesa };
  const toccate = stato.toccate + 1;
  const resto = senzaSuggerimento(stato);
  return { ...resto, toccate, finito: toccate >= stato.ordine.length };
}

export function esitoSequenza(stato: StatoSequenza): EsitoEsercizio {
  return esitoDaAiuti(stato.aiuti);
}
