/**
 * Agenda illustrata (COG-4, decisione I8): impegni con ora, foto e audio, per un giorno o ogni
 * settimana in alcuni giorni. All'ora dell'impegno compare lo stesso invito del promemoria
 * (FB-9); sulla home una piccola scheda «Oggi» mostra il prossimo.
 */
import { minutiDiOrario } from './promemoria';
import { giornoLocale, type GiornoIso } from './tempo';
import type { AgendaItem } from './types';

/** 1 = lunedì … 7 = domenica. */
export function giornoDellaSettimana(ms: number): number {
  const g = new Date(ms).getDay();
  return g === 0 ? 7 : g;
}

export function eDiOggi(impegno: Pick<AgendaItem, 'date' | 'weekdays'>, now: number): boolean {
  if (impegno.date !== undefined) return impegno.date === giornoLocale(now);
  return (impegno.weekdays ?? []).includes(giornoDellaSettimana(now));
}

/** Impegni di oggi in ordine di ora; quelli con un orario non valido restano fuori. */
export function impegniDiOggi<T extends Pick<AgendaItem, 'date' | 'weekdays' | 'time'>>(
  impegni: readonly T[],
  now: number,
): T[] {
  return impegni
    .filter((i) => eDiOggi(i, now) && minutiDiOrario(i.time) !== undefined)
    .sort((a, b) => (minutiDiOrario(a.time) ?? 0) - (minutiDiOrario(b.time) ?? 0));
}

function minutiDi(now: number): number {
  const d = new Date(now);
  return d.getHours() * 60 + d.getMinutes();
}

/** Il prossimo impegno di oggi, da adesso in poi. */
export function prossimoImpegno<T extends Pick<AgendaItem, 'date' | 'weekdays' | 'time'>>(
  impegni: readonly T[],
  now: number,
): T | undefined {
  return impegniDiOggi(impegni, now).find((i) => (minutiDiOrario(i.time) ?? 0) >= minutiDi(now));
}

/** Margine dopo l'ora dell'impegno in cui l'invito ha ancora senso. */
export const MINUTI_INVITO_IMPEGNO = 30;

/**
 * Impegno da annunciare adesso: di oggi, la cui ora è passata da meno di 30 minuti, non ancora
 * annunciato oggi (`annunciati` contiene le chiavi `giorno:id`).
 */
export function impegnoDaAnnunciare<
  T extends Pick<AgendaItem, 'id' | 'date' | 'weekdays' | 'time'>,
>(impegni: readonly T[], now: number, annunciati: ReadonlySet<string>): T | undefined {
  const adesso = minutiDi(now);
  return impegniDiOggi(impegni, now).find((i) => {
    const ora = minutiDiOrario(i.time) ?? 0;
    return (
      adesso >= ora &&
      adesso - ora < MINUTI_INVITO_IMPEGNO &&
      !annunciati.has(chiaveAnnuncio(i, now))
    );
  });
}

export function chiaveAnnuncio(
  impegno: Pick<AgendaItem, 'id'>,
  now: number,
): `${GiornoIso}:${string}` {
  return `${giornoLocale(now)}:${impegno.id}`;
}

export type ProblemaImpegno = 'etichetta' | 'ora' | 'giorno' | 'giorni';

/** Che cosa manca a un impegno per essere salvato (COG-4). */
export function problemiImpegno(
  impegno: Pick<AgendaItem, 'label' | 'time' | 'date' | 'weekdays'>,
  ripetuto: boolean,
): ProblemaImpegno[] {
  const problemi: ProblemaImpegno[] = [];
  if (!impegno.label.trim()) problemi.push('etichetta');
  if (minutiDiOrario(impegno.time) === undefined) problemi.push('ora');
  if (ripetuto && (impegno.weekdays ?? []).length === 0) problemi.push('giorni');
  if (!ripetuto && !/^\d{4}-\d{2}-\d{2}$/.test(impegno.date ?? '')) problemi.push('giorno');
  return problemi;
}
