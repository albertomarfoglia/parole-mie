/**
 * «Ritmo e melodia» (EX-RIT, SYL-3, decisione J7), ispirato alla Melodic Intonation Therapy.
 *
 * Le sillabe si cantano su due note: alta sulla penultima, dove cade l'accento della maggior
 * parte delle parole italiane, bassa sulle altre; una sillaba ogni `BATTITO_MS`. Tre passi con
 * una sola azione ciascuno: «Ascolta», «Insieme» (si tocca il tamburo a ogni battito, ogni
 * tocco va bene), «Tocca a te» (la dice da sola, poi «Detta!» o «Ancora»). Niente tempo da
 * rispettare (A11Y-6) e niente errori: i tocchi non si contano.
 */
import type { Livello } from '../livelli';
import type { Attempt } from '../types';

export const BATTITO_MS = 1200;
export const SILLABE_MINIME = 2;
export const SILLABE_MASSIME_RITMO = 4;
/** Al massimo 2 parole per sessione (decisione J7). */
export const MASSIMO_RITMO = 2;

export type PassoRitmo = 'ascolta' | 'insieme' | 'tocca';

export interface Nota {
  sillaba: string;
  alta: boolean;
  /** Dall'inizio del canto. */
  inizioMs: number;
}

/** Parole di 2–4 sillabe con l'audio della parola, da far sentire dopo il canto. */
export function puoiFareRitmo(parola: { syllables: readonly string[]; audioWordId?: string }) {
  const n = parola.syllables.length;
  return Boolean(parola.audioWordId) && n >= SILLABE_MINIME && n <= SILLABE_MASSIME_RITMO;
}

/** Le note del canto: alta la penultima sillaba. */
export function noteDi(sillabe: readonly string[]): Nota[] {
  const accento = Math.max(0, sillabe.length - 2);
  return sillabe.map((sillaba, i) => ({
    sillaba,
    alta: i === accento,
    inizioMs: i * BATTITO_MS,
  }));
}

/** Durata del canto, fino alla fine dell'ultima sillaba. */
export function durataCanto(sillabe: readonly string[]): number {
  return sillabe.length * BATTITO_MS;
}

/** Passi del livello: al livello 3 si parte da «Insieme». */
export function passiDelLivello(livello: Livello): PassoRitmo[] {
  return livello === 3 ? ['insieme', 'tocca'] : ['ascolta', 'insieme', 'tocca'];
}

/** Al livello 1 le sillabe si vedono sempre; dal 2, in «Tocca a te» c'è solo la foto. */
export function sillabeVisibili(livello: Livello, passo: PassoRitmo): boolean {
  return livello === 1 || passo !== 'tocca';
}

/** Sillaba da illuminare dopo `trascorsiMs` dall'inizio del canto; -1 a canto finito. */
export function sillabaAccesa(sillabe: readonly string[], trascorsiMs: number): number {
  if (trascorsiMs < 0) return -1;
  const i = Math.floor(trascorsiMs / BATTITO_MS);
  return i < sillabe.length ? i : -1;
}

/** L'esito è l'autovalutazione di «Tocca a te»; il ritmo non ha aiuti graduati. */
export function esitoRitmo(detta: boolean): Pick<Attempt, 'result' | 'hintsUsed'> {
  return { result: detta ? 'said' : 'again', hintsUsed: 0 };
}
