/**
 * «Chi fa cosa» (EX-FRA, VNeST, decisione I3): il verbo sta al centro; la paziente sceglie chi
 * fa l'azione e su che cosa, tra 2 o 3 foto, poi ascolta e dice la frase intera.
 * Senza errori (H3): una foto sbagliata non viene accettata, quella giusta si illumina piano e
 * conta come un aiuto. L'esito finale è l'autovalutazione «Detta!» o «Ancora».
 * Le foto sbagliate le sceglie il caregiver per ogni frase, perché la scelta non sia ambigua:
 * nonna e mamma possono lavare tutte e due la maglietta, il cane no (decisione I3).
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt, Sentence, Word } from '../types';
import type { EsitoEsercizio } from './esito';

export type ParolaFrase = Pick<Word, 'id' | 'text' | 'kind'>;
export type FraseSessione = Pick<Sentence, 'id' | 'verbId' | 'agentId' | 'objectId'> &
  Partial<Pick<Sentence, 'agentFoilIds' | 'objectFoilIds'>>;

/** Foto sbagliate che il caregiver può scegliere per il «chi» e per il «cosa». */
export const ALTERNATIVE_MASSIME = 2;

/** Foto tra cui scegliere: 2 al livello 1, 3 dal livello 2. */
export const SCELTE_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = { 1: 2, 2: 3, 3: 3 };

/** Le tre parole della frase ci sono ancora, e «chi» e «cosa» hanno almeno una foto sbagliata. */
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

/** Foto sbagliate scelte dal caregiver, tra le parole che ci sono: niente doppioni né giuste. */
function alternative<T extends ParolaFrase>(
  ids: readonly string[] | undefined,
  frase: FraseSessione,
  parole: readonly T[],
): T[] {
  const perId = new Map(parole.map((p) => [p.id, p]));
  const escluse = new Set([frase.verbId, frase.agentId, frase.objectId]);
  return [...new Set(ids ?? [])]
    .filter((id) => !escluse.has(id))
    .flatMap((id) => perId.get(id) ?? [])
    .slice(0, ALTERNATIVE_MASSIME);
}

function altriChi<T extends ParolaFrase>(frase: FraseSessione, parole: readonly T[]): T[] {
  return alternative(frase.agentFoilIds, frase, parole);
}

function altriCosa<T extends ParolaFrase>(frase: FraseSessione, parole: readonly T[]): T[] {
  return alternative(frase.objectFoilIds, frase, parole);
}

export interface ScelteFrase<T> {
  chi: T[];
  cosa: T[];
}

/**
 * Foto del «chi» e del «cosa»: la giusta e le sbagliate scelte dal caregiver (1 al livello 1,
 * fino a 2 dal livello 2), in ordine casuale.
 */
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
