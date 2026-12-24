/**
 * Serie di giorni clemente (FB-6, PROG-3): conta raggiungere 4 giorni di pratica su 7 nella
 * settimana (da lunedì). Un giorno saltato non azzera nulla: le settimane riuscite si sommano
 * e non si perdono mai. Un giorno di pratica ha almeno 5 minuti attivi (HOME-3, Q6).
 */
import { giornoLocale, inizioSettimana } from './tempo';
import { inMinuti, MINUTI_GIORNO_DI_PRATICA, msDelGiorno } from './tempoAttivo';
import type { Session } from './types';

export const GIORNI_OBIETTIVO_SETTIMANA = 4;

type SessioneSerie = Pick<Session, 'startedAt' | 'activeMs'>;

/** Giorni di pratica di ogni settimana, indicizzati dal lunedì (ms). */
function giorniPerSettimana(sessioni: readonly SessioneSerie[]): Map<number, number> {
  const giorni = new Set(sessioni.map((s) => giornoLocale(s.startedAt)));
  const perSettimana = new Map<number, number>();
  for (const giorno of giorni) {
    if (inMinuti(msDelGiorno(sessioni, giorno)) < MINUTI_GIORNO_DI_PRATICA) continue;
    const s = sessioni.find((x) => giornoLocale(x.startedAt) === giorno);
    if (!s) continue;
    const lunedi = inizioSettimana(s.startedAt);
    perSettimana.set(lunedi, (perSettimana.get(lunedi) ?? 0) + 1);
  }
  return perSettimana;
}

export interface StatoSerie {
  /** Giorni di pratica di questa settimana. */
  giorniSettimana: number;
  /** Questa settimana ha già 4 giorni di pratica. */
  obiettivoRaggiunto: boolean;
  /** Settimane con l'obiettivo raggiunto, questa compresa. Non si azzera mai. */
  settimaneRiuscite: number;
}

export function statoSerie(sessioni: readonly SessioneSerie[], now: number): StatoSerie {
  const perSettimana = giorniPerSettimana(sessioni);
  const giorniSettimana = perSettimana.get(inizioSettimana(now)) ?? 0;
  return {
    giorniSettimana,
    obiettivoRaggiunto: giorniSettimana >= GIORNI_OBIETTIVO_SETTIMANA,
    settimaneRiuscite: [...perSettimana.values()].filter((n) => n >= GIORNI_OBIETTIVO_SETTIMANA)
      .length,
  };
}

/**
 * L'obiettivo della settimana è stato raggiunto proprio con questa sessione: è il momento della
 * sorpresa (FB-7, decisione H7). `prima` sono le sessioni senza quella appena chiusa.
 */
export function obiettivoAppenaRaggiunto(
  prima: readonly SessioneSerie[],
  dopo: readonly SessioneSerie[],
  now: number,
): boolean {
  return !statoSerie(prima, now).obiettivoRaggiunto && statoSerie(dopo, now).obiettivoRaggiunto;
}
