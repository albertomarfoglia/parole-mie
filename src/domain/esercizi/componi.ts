/**
 * «Componi» (EX-SIL, SYL-2): la paziente tocca le sillabe nell'ordine giusto, sentendole.
 * È un aiuto ponte (decisione H4): si propone nel secondo canale alle parole che nella stessa
 * sessione hanno avuto «Ancora» in «Dillo tu». Senza errori (H3): una tessera sbagliata non
 * si muove e quella giusta si illumina.
 */
import { mescola, type Casuale } from '../casuale';
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export interface Tessera {
  sillaba: string;
  usata: boolean;
}

export interface StatoComponi {
  tessere: Tessera[];
  /** Sillabe già messe al loro posto. */
  messe: number;
  aiuti: number;
  /** Indice della tessera da illuminare. */
  suggerita?: number;
  finito: boolean;
}

export function puoiComporre(sillabe: readonly string[]): boolean {
  return sillabe.length >= 2;
}

/** Toglie l'illuminazione dopo una scelta giusta. */
function senzaSuggerimento(stato: StatoComponi): StatoComponi {
  const copia = { ...stato };
  delete copia.suggerita;
  return copia;
}

export function inizioComponi(
  sillabe: readonly string[],
  casuale: Casuale = Math.random,
): StatoComponi {
  let ordine = mescola(sillabe, casuale);
  // Le tessere non partono mai già in ordine (se le sillabe non sono tutte uguali).
  for (let i = 0; i < 5 && ordine.join('|') === sillabe.join('|'); i++)
    ordine = mescola(sillabe, casuale);
  if (ordine.join('|') === sillabe.join('|'))
    ordine = [...sillabe.slice(1), ...sillabe.slice(0, 1)];
  return {
    tessere: ordine.map((sillaba) => ({ sillaba, usata: false })),
    messe: 0,
    aiuti: 0,
    finito: false,
  };
}

export function passoComponi(
  stato: StatoComponi,
  sillabe: readonly string[],
  indice: number,
): StatoComponi {
  const tessera = stato.tessere[indice];
  const attesa = sillabe[stato.messe];
  if (stato.finito || !tessera || tessera.usata || attesa === undefined) return stato;
  if (tessera.sillaba !== attesa) {
    const giusta = stato.tessere.findIndex((t) => !t.usata && t.sillaba === attesa);
    return { ...stato, aiuti: stato.aiuti + 1, suggerita: giusta };
  }
  const tessere = stato.tessere.map((t, i) => (i === indice ? { ...t, usata: true } : t));
  const messe = stato.messe + 1;
  const resto = senzaSuggerimento(stato);
  return { ...resto, tessere, messe, finito: messe >= sillabe.length };
}

export function esitoComponi(stato: StatoComponi): EsitoEsercizio {
  return esitoDaAiuti(stato.aiuti);
}
