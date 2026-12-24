/**
 * Riepilogo della fine sessione (FB-4, FB-5): solo sforzo e conquiste, mai errori.
 */
import { eDenominazione } from './conquista';
import { eSuccesso } from './livelli';
import { aggiungiGiorni, inizioSettimana } from './tempo';
import { inMinuti } from './tempoAttivo';
import type { Attempt } from './types';

export interface Riepilogo {
  /** Minuti di oggi, sessione compresa (decisione F4). */
  minutiOggi: number;
  /** Parole diverse dette senza aiuto in «Dillo tu» in questa sessione. */
  paroleDetteDaSola: number;
  /** Parole diventate conquistate in questa sessione (PROG-2). */
  conquistate: string[];
  /** Il traguardo del giorno è stato superato proprio in questa sessione: festa grande (FB-3). */
  traguardoRaggiunto: boolean;
  /** «Ti servono meno aiuti della settimana scorsa» (FB-4, decisione F6). */
  menoAiuti: boolean;
}

/** Decisione F6: servono almeno 5 tentativi di «Dillo tu» in ciascuna settimana. */
export const TENTATIVI_PER_CONFRONTO = 5;

type TentativoAiuti = Pick<Attempt, 'exercise' | 'at' | 'hintsUsed'>;

function mediaAiuti(tentativi: readonly TentativoAiuti[]): number | undefined {
  if (tentativi.length < TENTATIVI_PER_CONFRONTO) return undefined;
  return tentativi.reduce((s, t) => s + t.hintsUsed, 0) / tentativi.length;
}

/** Media degli aiuti per tentativo di «Dillo tu»: questa settimana (da lunedì) contro la scorsa. */
export function servonoMenoAiuti(tentativi: readonly TentativoAiuti[], now: number): boolean {
  const lunedi = inizioSettimana(now);
  const lunediScorso = aggiungiGiorni(lunedi, -7);
  const nom = tentativi.filter((t) => t.exercise === 'NOM');
  const questa = mediaAiuti(nom.filter((t) => t.at >= lunedi && t.at <= now));
  const scorsa = mediaAiuti(nom.filter((t) => t.at >= lunediScorso && t.at < lunedi));
  return questa !== undefined && scorsa !== undefined && questa < scorsa;
}

export function riepilogoSessione(dati: {
  tentativiSessione: readonly Pick<Attempt, 'wordId' | 'exercise' | 'result' | 'hintsUsed'>[];
  /** Tempo attivo di oggi prima di questa sessione. */
  msOggiPrima: number;
  msSessione: number;
  traguardoMinuti: number;
  conquistate: readonly string[];
  /** Tentativi di «Dillo tu» delle ultime due settimane, per il confronto degli aiuti. */
  tentativiRecenti: readonly TentativoAiuti[];
  now: number;
}): Riepilogo {
  const prima = inMinuti(dati.msOggiPrima);
  const dopo = inMinuti(dati.msOggiPrima + dati.msSessione);
  const dette = new Set(
    dati.tentativiSessione
      .filter((t) => eDenominazione(t.exercise) && eSuccesso(t) && t.wordId)
      .map((t) => t.wordId),
  );
  return {
    minutiOggi: dopo,
    paroleDetteDaSola: dette.size,
    conquistate: [...new Set(dati.conquistate)],
    traguardoRaggiunto: prima < dati.traguardoMinuti && dopo >= dati.traguardoMinuti,
    menoAiuti: servonoMenoAiuti(dati.tentativiRecenti, dati.now),
  };
}
