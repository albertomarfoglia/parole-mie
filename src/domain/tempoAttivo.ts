/**
 * Tempo di pratica effettivo (§11, PROG-1, P1).
 *
 * Decisione Q3: un intervallo di oltre 60 s senza interazione non conta per niente,
 * e non conta il tempo passato in «Pausa». Meglio sottostimare che gonfiare i minuti.
 */
import {
  aggiungiGiorni,
  giorniDellaSettimana,
  giornoLocale,
  inizioSettimana,
  type GiornoIso,
} from './tempo';
import type { Session } from './types';

export const PAUSA_MASSIMA_MS = 60_000;
/** Obiettivo complessivo di pratica (P1: RELEASE 2022, ≥ 50 h). */
export const OBIETTIVO_ORE = 50;
/** Decisione Q6: minuti attivi perché un giorno conti come giorno di pratica. */
export const MINUTI_GIORNO_DI_PRATICA = 5;

export type TipoEvento = 'interazione' | 'pausa' | 'ripresa';

export interface EventoTempo {
  at: number;
  tipo: TipoEvento;
}

export interface StatoTempo {
  activeMs: number;
  /** Ultima interazione mentre la sessione era attiva. */
  ultimo?: number;
  inPausa: boolean;
}

export const STATO_TEMPO_INIZIALE: StatoTempo = { activeMs: 0, inPausa: false };

/**
 * Aggiunge un evento al conteggio. Si usa durante la sessione, un evento alla volta,
 * così il tempo attivo si può salvare man mano senza tenere tutta la lista.
 */
export function accumulaTempo(stato: StatoTempo, evento: EventoTempo): StatoTempo {
  if (stato.inPausa) {
    // In pausa conta solo la ripresa; il tempo passato in pausa non si somma.
    return evento.tipo === 'ripresa' ? { ...stato, inPausa: false, ultimo: evento.at } : stato;
  }
  const intervallo = stato.ultimo === undefined ? 0 : evento.at - stato.ultimo;
  const valido = intervallo > 0 && intervallo <= PAUSA_MASSIMA_MS ? intervallo : 0;
  return {
    activeMs: stato.activeMs + valido,
    ultimo: Math.max(evento.at, stato.ultimo ?? evento.at),
    inPausa: evento.tipo === 'pausa',
  };
}

/** Tempo attivo di una serie di eventi, anche in ordine sparso. */
export function tempoAttivo(eventi: readonly EventoTempo[]): number {
  return [...eventi].sort((a, b) => a.at - b.at).reduce(accumulaTempo, STATO_TEMPO_INIZIALE)
    .activeMs;
}

/** Minuti interi: si arrotonda per difetto, per non promettere più di quanto fatto. */
export function inMinuti(ms: number): number {
  return Math.floor(ms / 60_000);
}

type SessioneTempo = Pick<Session, 'startedAt' | 'activeMs'>;

/** Una sessione conta nel giorno in cui è iniziata. */
export function msDelGiorno(sessioni: readonly SessioneTempo[], giorno: GiornoIso): number {
  return sessioni
    .filter((s) => giornoLocale(s.startedAt) === giorno)
    .reduce((somma, s) => somma + s.activeMs, 0);
}

export function msOggi(sessioni: readonly SessioneTempo[], now: number): number {
  return msDelGiorno(sessioni, giornoLocale(now));
}

/** Da lunedì a oggi. */
export function msSettimana(sessioni: readonly SessioneTempo[], now: number): number {
  const lunedi = inizioSettimana(now);
  const domani = aggiungiGiorni(lunedi, 7);
  return sessioni
    .filter((s) => s.startedAt >= lunedi && s.startedAt < domani)
    .reduce((somma, s) => somma + s.activeMs, 0);
}

export function oreTotali(sessioni: readonly SessioneTempo[]): number {
  return sessioni.reduce((somma, s) => somma + s.activeMs, 0) / 3_600_000;
}

export interface GiornoPratica {
  giorno: GiornoIso;
  minuti: number;
  /** Almeno `MINUTI_GIORNO_DI_PRATICA` minuti (Q6). */
  praticato: boolean;
  oggi: boolean;
}

/** I sette giorni della settimana corrente, per i pallini della home (HOME-3). */
export function settimanaDiPratica(
  sessioni: readonly SessioneTempo[],
  now: number,
): GiornoPratica[] {
  const oggi = giornoLocale(now);
  return giorniDellaSettimana(now).map((giorno) => {
    const minuti = inMinuti(msDelGiorno(sessioni, giorno));
    return { giorno, minuti, praticato: minuti >= MINUTI_GIORNO_DI_PRATICA, oggi: giorno === oggi };
  });
}
