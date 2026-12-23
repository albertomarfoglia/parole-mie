/**
 * Livelli adattivi per esercizio (EX-2, EX-3).
 *
 * Il livello non si salva: si ricalcola dai tentativi di quell'esercizio, in ordine di tempo.
 * - Successo (Q2): detta, o scelta giusta, senza aiuti.
 * - Servono almeno `finestra` tentativi al livello attuale; si guarda sempre gli ultimi `finestra`.
 * - Sopra `sali` si sale, sotto `scendi` si scende; dopo un cambio il conteggio riparte da zero.
 * Le soglie sono iniziali, da tarare con il logopedista.
 */
import type { Attempt, ExerciseCode } from './types';

export type Livello = Attempt['level'];

export interface SoglieLivello {
  finestra: number;
  /** Quota di successi oltre la quale si sale (strettamente maggiore). */
  sali: number;
  /** Quota di successi sotto la quale si scende (strettamente minore). */
  scendi: number;
}

export const SOGLIE_PREDEFINITE: Readonly<SoglieLivello> = {
  finestra: 10,
  sali: 0.85,
  scendi: 0.6,
};

export const LIVELLO_INIZIALE: Livello = 1;

export function eSuccesso(t: Pick<Attempt, 'result' | 'hintsUsed'>): boolean {
  return t.result === 'said' && t.hintsUsed === 0;
}

type TentativoLivello = Pick<Attempt, 'result' | 'hintsUsed' | 'at'>;

/** Livello attuale dati tutti i tentativi di un solo esercizio. */
export function livelloCorrente(
  tentativi: readonly TentativoLivello[],
  soglie: Readonly<SoglieLivello> = SOGLIE_PREDEFINITE,
): Livello {
  const ordinati = [...tentativi].sort((a, b) => a.at - b.at);
  let livello: Livello = LIVELLO_INIZIALE;
  let esiti: boolean[] = [];

  for (const t of ordinati) {
    esiti.push(eSuccesso(t));
    if (esiti.length < soglie.finestra) continue;
    const ultimi = esiti.slice(-soglie.finestra);
    const quota = ultimi.filter(Boolean).length / soglie.finestra;
    if (quota > soglie.sali && livello < 3) {
      livello = (livello + 1) as Livello;
      esiti = [];
    } else if (quota < soglie.scendi && livello > 1) {
      livello = (livello - 1) as Livello;
      esiti = [];
    }
  }
  return livello;
}

/** Livello di ogni esercizio presente nei tentativi; gli altri partono da `LIVELLO_INIZIALE`. */
export function livelliPerEsercizio(
  tentativi: readonly Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>[],
  soglie: Readonly<SoglieLivello> = SOGLIE_PREDEFINITE,
): Map<ExerciseCode, Livello> {
  const perEsercizio = new Map<ExerciseCode, TentativoLivello[]>();
  for (const t of tentativi) {
    const elenco = perEsercizio.get(t.exercise) ?? [];
    elenco.push(t);
    perEsercizio.set(t.exercise, elenco);
  }
  return new Map([...perEsercizio].map(([es, elenco]) => [es, livelloCorrente(elenco, soglie)]));
}
