/**
 * «Chi fa cosa» (EX-FRA, VNeST, decisione I3): il verbo sta al centro; la paziente sceglie chi
 * fa l'azione e su che cosa, tra 2 o 3 foto, poi ascolta e dice la frase intera.
 * Senza errori (H3): una foto sbagliata non viene accettata, quella giusta si illumina piano e
 * conta come un aiuto. L'esito finale è l'autovalutazione «Detta!» o «Ancora».
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt, Sentence, Word } from '../types';
import type { EsitoEsercizio } from './esito';

export type ParolaFrase = Pick<Word, 'id' | 'text' | 'kind'>;
export type FraseSessione = Pick<Sentence, 'id' | 'verbId' | 'agentId' | 'objectId'>;

/** Foto tra cui scegliere: 2 al livello 1, 3 dal livello 2. */
export const SCELTE_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = { 1: 2, 2: 3, 3: 3 };

/** Le tre parole della frase ci sono ancora, e il «chi» ha almeno un'alternativa. */
export function puoiFareFrase<T extends ParolaFrase>(
  frase: FraseSessione,
  parole: readonly T[],
): boolean {
  const ids = new Set(parole.map((p) => p.id));
  return (
    ids.has(frase.verbId) &&
    ids.has(frase.agentId) &&
    ids.has(frase.objectId) &&
    altriChi(frase, parole).length > 0 &&
    altriCosa(frase, parole).length > 0
  );
}

function altriChi<T extends ParolaFrase>(frase: FraseSessione, parole: readonly T[]): T[] {
  return parole.filter((p) => p.kind === 'name' && p.id !== frase.agentId);
}

function altriCosa<T extends ParolaFrase>(frase: FraseSessione, parole: readonly T[]): T[] {
  return parole.filter(
    (p) => p.kind === 'noun' && p.id !== frase.objectId && p.id !== frase.verbId,
  );
}

export interface ScelteFrase<T> {
  chi: T[];
  cosa: T[];
}

/** Foto del «chi» (persone) e del «cosa» (oggetti), la giusta compresa, in ordine casuale. */
export function preparaFrase<T extends ParolaFrase>(
  frase: FraseSessione,
  parole: readonly T[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): ScelteFrase<T> {
  const quante = SCELTE_PER_LIVELLO[livello] - 1;
  const perId = new Map(parole.map((p) => [p.id, p]));
  const giusta = (id: string): T[] => {
    const p = perId.get(id);
    return p ? [p] : [];
  };
  return {
    chi: mescola(
      [...giusta(frase.agentId), ...mescola(altriChi(frase, parole), casuale).slice(0, quante)],
      casuale,
    ),
    cosa: mescola(
      [...giusta(frase.objectId), ...mescola(altriCosa(frase, parole), casuale).slice(0, quante)],
      casuale,
    ),
  };
}

export type FaseFrase = 'chi' | 'cosa' | 'dilla' | 'fine';

export interface StatoFrase {
  fase: FaseFrase;
  aiuti: number;
  /** Foto giusta illuminata dopo una scelta sbagliata. */
  suggerita?: string;
  esito?: EsitoEsercizio;
}

export const INIZIO_FRASE: StatoFrase = { fase: 'chi', aiuti: 0 };

/** Tocco di una foto nella fase «chi» o «cosa». */
export function scegliInFrase(stato: StatoFrase, frase: FraseSessione, id: string): StatoFrase {
  if (stato.fase !== 'chi' && stato.fase !== 'cosa') return stato;
  const attesa = stato.fase === 'chi' ? frase.agentId : frase.objectId;
  if (id !== attesa) return { ...stato, aiuti: stato.aiuti + 1, suggerita: attesa };
  const avanti: StatoFrase = { ...stato, fase: stato.fase === 'chi' ? 'cosa' : 'dilla' };
  delete avanti.suggerita;
  return avanti;
}

/** Autovalutazione finale: gli aiuti delle scelte restano nel conteggio (massimo 3). */
export function diciFrase(stato: StatoFrase, detta: boolean): StatoFrase {
  if (stato.fase !== 'dilla') return stato;
  const hintsUsed = Math.min(3, stato.aiuti) as Attempt['hintsUsed'];
  return { ...stato, fase: 'fine', esito: { result: detta ? 'said' : 'again', hintsUsed } };
}
