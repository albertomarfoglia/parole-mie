/**
 * Promemoria del giorno (FB-9, decisione H1). Una PWA offline non può svegliare il tablet ad app
 * chiusa: se l'app è aperta all'ora scelta (o dopo, nello stesso giorno) e la paziente non ha
 * ancora praticato, compare un invito gentile. Al massimo uno al giorno.
 */
import { giornoLocale, type GiornoIso } from './tempo';

/** Minuti dalla mezzanotte di un orario «HH:MM»; `undefined` se non è valido. */
export function minutiDiOrario(orario: string | undefined): number | undefined {
  const m = /^(\d{1,2}):(\d{2})$/.exec(orario ?? '');
  if (!m) return undefined;
  const ore = Number(m[1]);
  const minuti = Number(m[2]);
  return ore < 24 && minuti < 60 ? ore * 60 + minuti : undefined;
}

export function promemoriaDovuto(dati: {
  orario: string | undefined;
  now: number;
  /** Tempo attivo di oggi: se c'è già pratica, niente promemoria. */
  msOggi: number;
  /** Giorno in cui l'invito è già comparso, se c'è. */
  mostratoIl: GiornoIso | undefined;
}): boolean {
  const ora = minutiDiOrario(dati.orario);
  if (ora === undefined || dati.msOggi > 0) return false;
  if (dati.mostratoIl === giornoLocale(dati.now)) return false;
  const adesso = new Date(dati.now);
  return adesso.getHours() * 60 + adesso.getMinutes() >= ora;
}
