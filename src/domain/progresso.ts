/**
 * `WordProgress` è un dato derivato (§11): si ricalcola sempre dai tentativi della parola.
 * Così il backup e l'importazione non possono lasciare dati incoerenti.
 */
import { giorniSenzaAiuto } from './conquista';
import { STATO_LEITNER_INIZIALE, aggiornaLeitner } from './leitner';
import { statoScala } from './scala';
import type { Attempt, ExerciseCode, WordProgress } from './types';

type TentativoProgresso = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;

export function progressoIniziale(
  wordId: string,
  eserciziAttivi: readonly ExerciseCode[],
): WordProgress {
  return ricalcolaProgresso(wordId, [], eserciziAttivi);
}

/** Ricalcola il progresso di una parola dai suoi tentativi (in qualsiasi ordine). */
export function ricalcolaProgresso(
  wordId: string,
  tentativi: readonly TentativoProgresso[],
  eserciziAttivi: readonly ExerciseCode[],
): WordProgress {
  const ordinati = [...tentativi].sort((a, b) => a.at - b.at);
  const leitner = ordinati.reduce(aggiornaLeitner, STATO_LEITNER_INIZIALE);
  return {
    wordId,
    box: leitner.box,
    dueAt: leitner.dueAt,
    daysSaidUnaided: giorniSenzaAiuto(ordinati),
    ladderStep: statoScala(ordinati, eserciziAttivi).gradino,
  };
}
