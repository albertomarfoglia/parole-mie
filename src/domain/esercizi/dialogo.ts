/**
 * Dialoghi (EX-DIA, SCR-1, SCR-2, decisione I4): prima «Leggi insieme», con l'audio che scorre
 * evidenziando le parole; poi la paziente ripete le sue battute con aiuti che si riducono.
 *
 * L'evidenziazione non è un allineamento vero con la voce: ogni parola riceve una parte della
 * durata proporzionale alle sue sillabe. È approssimata, ma non serve nessuna libreria.
 */
import { sillaba } from '../sillabe';
import type { Attempt, Dialogue } from '../types';
import type { EsitoEsercizio } from './esito';

export const BATTUTE_MINIME = 2;
export const BATTUTE_MASSIME = 4;

export interface TempoParola {
  parola: string;
  /** Frazione della durata (0–1) in cui la parola comincia e finisce. */
  da: number;
  a: number;
}

/** Parole della battuta con il loro intervallo, in proporzione alle sillabe. */
export function tempiParole(testo: string): TempoParola[] {
  const parole = testo.split(/\s+/).filter(Boolean);
  const pesi = parole.map((p) => Math.max(1, sillaba(p.replace(/[^\p{L}']/gu, '')).length));
  const totale = pesi.reduce((a, b) => a + b, 0);
  let inizio = 0;
  return parole.map((parola, i) => {
    const da = inizio / totale;
    inizio += pesi[i] ?? 1;
    return { parola, da, a: inizio / totale };
  });
}

/** Indice della parola da evidenziare a una certa frazione dell'audio; -1 prima e dopo. */
export function parolaAttiva(tempi: readonly TempoParola[], frazione: number): number {
  if (frazione < 0 || frazione >= 1) return -1;
  return tempi.findIndex((t) => frazione >= t.da && frazione < t.a);
}

/**
 * Aiuto con cui si presenta una battuta da ripetere, secondo il livello (I4):
 * 1 = testo intero e audio; 2 = solo le prime parole scritte; 3 = solo la foto del dialogo.
 */
export type AiutoBattuta = 'tutto' | 'inizio' | 'foto';

export const AIUTO_PER_LIVELLO: Readonly<Record<Attempt['level'], AiutoBattuta>> = {
  1: 'tutto',
  2: 'inizio',
  3: 'foto',
};

/** Prime parole mostrate al livello 2: due, o una se la battuta è corta. */
export function inizioBattuta(testo: string): string {
  const parole = testo.split(/\s+/).filter(Boolean);
  const quante = parole.length <= 3 ? 1 : 2;
  return `${parole.slice(0, quante).join(' ')} …`;
}

export type ProblemaDialogo =
  | { tipo: 'titolo' }
  | { tipo: 'battute' }
  | { tipo: 'testo'; battuta: number }
  | { tipo: 'nessunaSua' };

/** Che cosa manca a un dialogo per essere usato; `battuta` conta da 1. */
export function problemiDialogo(d: Pick<Dialogue, 'title' | 'lines'>): ProblemaDialogo[] {
  const problemi: ProblemaDialogo[] = [];
  if (d.title.trim() === '') problemi.push({ tipo: 'titolo' });
  if (d.lines.length < BATTUTE_MINIME || d.lines.length > BATTUTE_MASSIME)
    problemi.push({ tipo: 'battute' });
  d.lines.forEach((b, i) => {
    if (b.text.trim() === '') problemi.push({ tipo: 'testo', battuta: i + 1 });
  });
  if (!d.lines.some((b) => b.who === 'lei')) problemi.push({ tipo: 'nessunaSua' });
  return problemi;
}

export function dialogoValido(d: Pick<Dialogue, 'title' | 'lines'>): boolean {
  return problemiDialogo(d).length === 0;
}

/**
 * Esito del dialogo: riuscito se tutte le sue battute sono state dette; gli aiuti sono le
 * battute in cui ha chiesto il testo intero (massimo 3).
 */
export function esitoDialogo(
  battute: readonly { detta: boolean; aiuto: boolean }[],
): EsitoEsercizio {
  const aiuti = battute.filter((b) => b.aiuto).length;
  return {
    result: battute.length > 0 && battute.every((b) => b.detta) ? 'said' : 'again',
    hintsUsed: Math.min(3, aiuti) as Attempt['hintsUsed'],
  };
}
