/**
 * Sorprese del caregiver (FB-7, decisione H7): una foto o un audio che arriva alla fine della
 * sessione con cui la paziente raggiunge per la prima volta i 4 giorni della settimana. Una
 * alla volta, nell'ordine scelto dal caregiver; una sorpresa mostrata non torna.
 */
import { obiettivoAppenaRaggiunto } from './serie';
import type { Session, Surprise } from './types';

/** Lato lungo massimo delle foto di sorpresa: si vedono intere, senza ritaglio. */
export const LATO_FOTO_SORPRESA = 1600;

/** La prossima sorpresa da mostrare, se ce n'è una. */
export function prossimaSorpresa(sorprese: readonly Surprise[]): Surprise | undefined {
  return sorprese.find((s) => s.shownAt === undefined);
}

/** Copia dell'elenco con la sorpresa `id` segnata come mostrata. */
export function segnaMostrata(sorprese: readonly Surprise[], id: string, now: number): Surprise[] {
  return sorprese.map((s) => (s.id === id ? { ...s, shownAt: now } : s));
}

type SessioneSerie = Pick<Session, 'id' | 'startedAt' | 'activeMs'>;

/**
 * La sorpresa da mostrare alla fine della sessione `idSessione`, già chiusa: solo se proprio
 * questa sessione porta la settimana a 4 giorni di pratica.
 */
export function sorpresaDiFineSessione(
  sorprese: readonly Surprise[],
  sessioni: readonly SessioneSerie[],
  idSessione: string,
  now: number,
): Surprise | undefined {
  const prima = sessioni.filter((s) => s.id !== idSessione);
  if (!obiettivoAppenaRaggiunto(prima, sessioni, now)) return undefined;
  return prossimaSorpresa(sorprese);
}

/** Dimensioni di una foto ridotta con il lato lungo al massimo `lato`, senza ingrandire. */
export function dimensioniRidotte(
  larghezza: number,
  altezza: number,
  lato: number = LATO_FOTO_SORPRESA,
): { larghezza: number; altezza: number } {
  const fattore = Math.min(1, lato / Math.max(larghezza, altezza));
  return {
    larghezza: Math.max(1, Math.round(larghezza * fattore)),
    altezza: Math.max(1, Math.round(altezza * fattore)),
  };
}
