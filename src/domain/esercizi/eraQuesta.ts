/**
 * «Era questa?» (COG-NBK, decisione I6): una foto alla volta; la paziente dice se è uguale a
 * quella di prima (1-back) o a quella di due foto fa (2-back, solo al livello 3). Va al suo
 * ritmo, con due pulsanti, «Uguale» e «Diversa»: niente tempo da rispettare.
 * Senza errori (H3): la risposta sbagliata non viene accettata, quella giusta si illumina piano
 * e conta come un aiuto.
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt } from '../types';
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export const FOTO_PER_SERIE: Readonly<Record<Attempt['level'], number>> = { 1: 6, 2: 9, 3: 9 };
export const DISTANZA_PER_LIVELLO: Readonly<Record<Attempt['level'], 1 | 2>> = { 1: 1, 2: 1, 3: 2 };
/** Circa una foto su tre è uguale a quella da ricordare. */
export const QUOTA_UGUALI = 1 / 3;

export function puoiConfrontare(foto: readonly string[]): boolean {
  return new Set(foto).size >= 3;
}

export interface SerieConfronto {
  foto: string[];
  distanza: 1 | 2;
}

export function preparaConfronto(
  foto: readonly string[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): SerieConfronto {
  const distanza = DISTANZA_PER_LIVELLO[livello];
  const lunghezza = FOTO_PER_SERIE[livello];
  const diverse = [...new Set(foto)];
  const serie: string[] = [];
  for (let i = 0; i < lunghezza; i++) {
    const indietro = serie[i - distanza];
    if (indietro !== undefined && casuale() < QUOTA_UGUALI) {
      serie.push(indietro);
      continue;
    }
    // Una foto diversa da quella da ricordare (e dalla precedente, per non confondere).
    const vietate = new Set([indietro, serie[i - 1]]);
    const scelta = mescola(
      diverse.filter((f) => !vietate.has(f)),
      casuale,
    )[0];
    serie.push(scelta ?? diverse[0] ?? '');
  }
  return { foto: serie, distanza };
}

/** Le foto a cui si risponde: dalla prima che ha qualcosa da confrontare. */
export function primaDomanda(serie: SerieConfronto): number {
  return serie.distanza;
}

export function eUguale(serie: SerieConfronto, indice: number): boolean {
  return serie.foto[indice] === serie.foto[indice - serie.distanza];
}

export interface StatoConfronto {
  indice: number;
  aiuti: number;
  /** Risposta giusta illuminata dopo una sbagliata. */
  suggerita?: 'uguale' | 'diversa';
  finito: boolean;
}

export function inizioConfronto(serie: SerieConfronto): StatoConfronto {
  return { indice: primaDomanda(serie), aiuti: 0, finito: serie.foto.length <= serie.distanza };
}

export function rispondi(
  stato: StatoConfronto,
  serie: SerieConfronto,
  risposta: 'uguale' | 'diversa',
): StatoConfronto {
  if (stato.finito) return stato;
  const giusta = eUguale(serie, stato.indice) ? 'uguale' : 'diversa';
  if (risposta !== giusta) return { ...stato, aiuti: stato.aiuti + 1, suggerita: giusta };
  const indice = stato.indice + 1;
  return { indice, aiuti: stato.aiuti, finito: indice >= serie.foto.length };
}

export function esitoConfronto(stato: StatoConfronto): EsitoEsercizio {
  return esitoDaAiuti(stato.aiuti);
}
