/**
 * Esercizio «Ascolta e scegli» (EX-ASC, SPEC §5): l'app pronuncia una parola e la paziente
 * tocca la foto giusta.
 *
 * Livelli (EX-2, decisione E2): 1 = 2 foto; 2 = 4 foto; 3 = 4 foto con distrattori simili
 * (stessa sillaba iniziale, poi stesso tema). Con meno parole a disposizione si mostrano
 * le foto che ci sono, mai meno di 2.
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt, Word } from '../types';

export type ParolaScelta = Pick<Word, 'id' | 'text' | 'syllables' | 'themeId'>;

export const FOTO_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = { 1: 2, 2: 4, 3: 4 };

function chiave(testo: string): string {
  return testo.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it').trim();
}

function primaSillaba(p: ParolaScelta): string {
  return chiave(p.syllables[0] ?? p.text.slice(0, 2));
}

/** Si può fare l'esercizio su questa parola? Serve almeno un'altra parola diversa. */
export function puoiAscoltare(target: ParolaScelta, parole: readonly ParolaScelta[]): boolean {
  return candidati(target, parole).length > 0;
}

function candidati<T extends ParolaScelta>(target: ParolaScelta, parole: readonly T[]): T[] {
  const visti = new Set([chiave(target.text)]);
  const risultato: T[] = [];
  for (const p of parole) {
    const k = chiave(p.text);
    if (p.id === target.id || visti.has(k)) continue;
    visti.add(k);
    risultato.push(p);
  }
  return risultato;
}

/** Distrattori per il livello: al massimo `FOTO_PER_LIVELLO - 1`, tutti con testo diverso. */
export function scegliDistrattori<T extends ParolaScelta>(
  target: ParolaScelta,
  parole: readonly T[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): T[] {
  const quanti = FOTO_PER_LIVELLO[livello] - 1;
  const mescolati = mescola(candidati(target, parole), casuale);
  if (livello < 3) return mescolati.slice(0, quanti);

  const sillaba = primaSillaba(target);
  const punteggio = (p: T): number =>
    (primaSillaba(p) === sillaba ? 2 : 0) + (p.themeId === target.themeId ? 1 : 0);
  // L'ordinamento è stabile: a parità di punteggio resta l'ordine casuale.
  return [...mescolati].sort((a, b) => punteggio(b) - punteggio(a)).slice(0, quanti);
}

/** Le foto da mostrare, target compreso, in ordine casuale. */
export function preparaScelte<T extends ParolaScelta>(
  target: T,
  parole: readonly T[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): T[] {
  return mescola([target, ...scegliDistrattori(target, parole, livello, casuale)], casuale);
}
