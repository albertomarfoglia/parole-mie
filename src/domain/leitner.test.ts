import { describe, expect, it } from 'vitest';
import {
  STATO_LEITNER_INIZIALE,
  aggiornaLeitner,
  daRipassare,
  movimento,
  prossimoRipasso,
  type StatoLeitner,
} from './leitner';
import { giornoLocale } from './tempo';
import type { Attempt } from './types';

const ora = (s: string): number => new Date(s).getTime();
const LUNEDI = ora('2026-12-21T10:30:00');

function nom(over: Partial<Pick<Attempt, 'result' | 'hintsUsed' | 'at' | 'exercise'>> = {}) {
  return {
    exercise: 'NOM' as const,
    result: 'said' as const,
    hintsUsed: 0 as const,
    at: LUNEDI,
    ...over,
  };
}

describe('movimento tra le scatole (Q1)', () => {
  it.each([
    ['detta senza aiuto', { result: 'said', hintsUsed: 0 }, 'sale'],
    ['detta con aiuto 1', { result: 'said', hintsUsed: 1 }, 'resta'],
    ['detta con aiuto 2', { result: 'said', hintsUsed: 2 }, 'resta'],
    ['detta con aiuto 3', { result: 'said', hintsUsed: 3 }, 'torna'],
    ['ancora', { result: 'again', hintsUsed: 0 }, 'torna'],
    ['ancora dopo aiuti', { result: 'again', hintsUsed: 2 }, 'torna'],
  ] as const)('%s → %s', (_, t, atteso) => {
    expect(movimento(t)).toBe(atteso);
  });
});

describe('aggiornaLeitner', () => {
  it('sale di una scatola e fissa il ripasso all’inizio del giorno stabilito', () => {
    const s = aggiornaLeitner(STATO_LEITNER_INIZIALE, nom());
    expect(s).toEqual({ box: 2, dueAt: ora('2026-12-22T00:00:00') });
  });

  it('usa gli intervalli 1, 3, 7, 14 giorni', () => {
    let s: StatoLeitner = STATO_LEITNER_INIZIALE;
    const attese: string[] = [];
    for (let i = 0; i < 5; i++) {
      s = aggiornaLeitner(s, nom());
      attese.push(giornoLocale(s.dueAt));
    }
    expect(s.box).toBe(5);
    // Tutti i tentativi sono di lunedì 21: +1, +3, +7, +14 e poi resta a +14.
    expect(attese).toEqual(['2026-12-22', '2026-12-24', '2026-12-28', '2027-01-04', '2027-01-04']);
  });

  it('non va oltre la scatola 5', () => {
    const s = aggiornaLeitner({ box: 5, dueAt: 0 }, nom());
    expect(s.box).toBe(5);
    expect(s.dueAt).toBe(ora('2027-01-04T00:00:00'));
  });

  it('resta nella stessa scatola con aiuto 1 o 2, con la stessa attesa', () => {
    const s = aggiornaLeitner({ box: 3, dueAt: 0 }, nom({ hintsUsed: 2 }));
    expect(s).toEqual({ box: 3, dueAt: ora('2026-12-24T00:00:00') });
  });

  it('torna alla scatola 1, da ripassare subito', () => {
    const s = aggiornaLeitner({ box: 4, dueAt: 0 }, nom({ result: 'again' }));
    expect(s).toEqual({ box: 1, dueAt: LUNEDI });
  });

  it('ignora gli esercizi diversi da Dillo tu', () => {
    const prima: StatoLeitner = { box: 3, dueAt: 123 };
    expect(aggiornaLeitner(prima, nom({ exercise: 'ASC', result: 'again' }))).toBe(prima);
  });

  it('calcola il ripasso attraverso il cambio dell’ora legale', () => {
    expect(prossimoRipasso(3, ora('2026-03-28T22:00:00'))).toBe(ora('2026-03-31T00:00:00'));
  });
});

describe('daRipassare', () => {
  const progressi = [
    { wordId: 'c', box: 2 as const, dueAt: 50 },
    { wordId: 'a', box: 1 as const, dueAt: 90 },
    { wordId: 'b', box: 1 as const, dueAt: 10 },
    { wordId: 'd', box: 1 as const, dueAt: 500 },
    { wordId: 'e', box: 1 as const, dueAt: 10 },
  ];

  it('esclude le parole non ancora in scadenza', () => {
    expect(daRipassare(progressi, 100).map((p) => p.wordId)).not.toContain('d');
  });

  it('mette prima le scatole basse, poi le attese più lunghe, poi l’id', () => {
    expect(daRipassare(progressi, 100).map((p) => p.wordId)).toEqual(['b', 'e', 'a', 'c']);
  });

  it('non modifica l’elenco ricevuto', () => {
    const copia = [...progressi];
    daRipassare(progressi, 100);
    expect(progressi).toEqual(copia);
  });
});
