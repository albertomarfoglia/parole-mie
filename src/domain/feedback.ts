/**
 * Feedback a tre livelli (FB-3) e proposta della modalità «Facile» (FB-2).
 * Il feedback non segnala mai un errore: anche «Ancora» riceve il livello piccolo.
 */
import { mescola, type Casuale } from './casuale';
import { eDenominazione } from './conquista';
import { eSuccesso } from './livelli';
import type { Attempt } from './types';

export type LivelloFeedback = 'piccolo' | 'medio' | 'grande';

export function livelloFeedback(
  tentativo: Pick<Attempt, 'result' | 'hintsUsed'>,
  nuovaConquista: boolean,
): LivelloFeedback {
  if (nuovaConquista) return 'grande';
  return eSuccesso(tentativo) ? 'medio' : 'piccolo';
}

/** Un complimento a caso tra quelli registrati, diverso dall'ultimo se ce ne sono altri. */
export function scegliComplimento(
  ids: readonly string[],
  ultimo: string | undefined,
  casuale: Casuale = Math.random,
): string | undefined {
  const altri = ids.length > 1 ? ids.filter((id) => id !== ultimo) : ids;
  return mescola(altri, casuale)[0];
}

/** Decisione E6: dopo almeno 5 tentativi di «Dillo tu» nella sessione. */
export const TENTATIVI_PER_PROPOSTA = 5;
export const SOGLIA_FACILE = 0.6;

/**
 * La sessione deve passare a «Facile»? Sì se, tra i tentativi di «Dillo tu» fatti in
 * «Prova tu», almeno 5, meno del 60% è riuscito senza aiuti.
 */
export function passaAFacile(
  tentativiSessione: readonly Pick<Attempt, 'exercise' | 'hintMode' | 'result' | 'hintsUsed'>[],
): boolean {
  const nom = tentativiSessione.filter((t) => eDenominazione(t.exercise) && t.hintMode === 'prova');
  if (nom.length < TENTATIVI_PER_PROPOSTA) return false;
  return nom.filter(eSuccesso).length / nom.length < SOGLIA_FACILE;
}
