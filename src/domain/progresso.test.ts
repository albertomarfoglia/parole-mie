import { describe, expect, it } from 'vitest';
import { progressoIniziale, ricalcolaProgresso } from './progresso';
import type { Attempt } from './types';

const ora = (s: string): number => new Date(s).getTime();
type T = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;
const nom = (quando: string, hintsUsed: T['hintsUsed'] = 0, result: T['result'] = 'said'): T => ({
  exercise: 'NOM',
  result,
  hintsUsed,
  at: ora(quando),
});

describe('progresso di una parola', () => {
  it('una parola nuova è nella scatola 1, da ripassare subito, al primo gradino', () => {
    expect(progressoIniziale('w1', ['ASC', 'NOM'])).toEqual({
      wordId: 'w1',
      box: 1,
      dueAt: 0,
      daysSaidUnaided: [],
      ladderStep: 1,
    });
  });

  it('mette insieme scatola, giorni senza aiuto e gradino', () => {
    const p = ricalcolaProgresso(
      'w1',
      [nom('2026-12-21T10:00'), nom('2026-12-22T10:00', 1), nom('2026-12-23T10:00')],
      ['ASC', 'NOM'],
    );
    expect(p).toEqual({
      wordId: 'w1',
      box: 3,
      dueAt: ora('2026-12-26T00:00'),
      daysSaidUnaided: ['2026-12-21', '2026-12-23'],
      ladderStep: 4,
    });
  });

  it('dà lo stesso risultato con i tentativi in ordine diverso', () => {
    const t = [
      nom('2026-12-21T10:00'),
      nom('2026-12-22T10:00', 0, 'again'),
      nom('2026-12-23T10:00'),
    ];
    expect(ricalcolaProgresso('w', [...t].reverse(), ['NOM'])).toEqual(
      ricalcolaProgresso('w', t, ['NOM']),
    );
    // Ultimo «Ancora» di martedì → scatola 1, poi mercoledì sale a 2.
    expect(ricalcolaProgresso('w', t, ['NOM']).box).toBe(2);
  });
});
