/**
 * Date e giorni in ora locale. Tutte le funzioni ricevono il momento come parametro
 * (millisecondi), così restano pure e testabili.
 */

/** Giorno di calendario locale, es. "2026-12-23". */
export type GiornoIso = string;

const due = (n: number): string => String(n).padStart(2, '0');

export function giornoLocale(ms: number): GiornoIso {
  const d = new Date(ms);
  return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}

/** Mezzanotte locale del giorno che contiene `ms`. */
export function inizioGiorno(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Stessa ora, `n` giorni di calendario dopo (corretto anche con il cambio dell'ora legale). */
export function aggiungiGiorni(ms: number, n: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

/** Mezzanotte locale del lunedì della settimana che contiene `ms`. */
export function inizioSettimana(ms: number): number {
  const d = new Date(inizioGiorno(ms));
  const giornoSettimana = (d.getDay() + 6) % 7; // lunedì = 0 … domenica = 6
  return aggiungiGiorni(d.getTime(), -giornoSettimana);
}

/** I sette giorni (lunedì → domenica) della settimana che contiene `ms`. */
export function giorniDellaSettimana(ms: number): GiornoIso[] {
  const lunedi = inizioSettimana(ms);
  return Array.from({ length: 7 }, (_, i) => giornoLocale(aggiungiGiorni(lunedi, i)));
}
