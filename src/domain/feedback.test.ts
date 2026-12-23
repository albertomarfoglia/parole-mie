import { describe, expect, it } from 'vitest';
import { conSeme } from './casuale';
import { livelloFeedback, passaAFacile, scegliComplimento } from './feedback';
import type { Attempt } from './types';

describe('livello del feedback (FB-3)', () => {
  it('piccolo con aiuti o con «Ancora», medio senza aiuti, grande alla conquista', () => {
    expect(livelloFeedback({ result: 'again', hintsUsed: 0 }, false)).toBe('piccolo');
    expect(livelloFeedback({ result: 'said', hintsUsed: 2 }, false)).toBe('piccolo');
    expect(livelloFeedback({ result: 'said', hintsUsed: 0 }, false)).toBe('medio');
    expect(livelloFeedback({ result: 'said', hintsUsed: 0 }, true)).toBe('grande');
  });
});

describe('scelta del complimento', () => {
  it('nessun complimento registrato: niente', () => {
    expect(scegliComplimento([], undefined)).toBeUndefined();
  });

  it('con uno solo, sempre quello', () => {
    expect(scegliComplimento(['a'], 'a')).toBe('a');
  });

  it('non ripete mai l’ultimo e usa tutti gli altri', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const casuale = conSeme(3);
    const visti = new Set<string>();
    let ultimo: string | undefined;
    for (let i = 0; i < 60; i++) {
      const scelto = scegliComplimento(ids, ultimo, casuale);
      expect(scelto).not.toBe(ultimo);
      visti.add(scelto as string);
      ultimo = scelto;
    }
    expect(visti.size).toBe(4);
  });
});

describe('passaggio a «Facile» (FB-2, E6)', () => {
  type T = Pick<Attempt, 'exercise' | 'hintMode' | 'result' | 'hintsUsed'>;
  const ok: T = { exercise: 'NOM', hintMode: 'prova', result: 'said', hintsUsed: 0 };
  const aiutato: T = { ...ok, hintsUsed: 2 };
  const ancora: T = { ...ok, result: 'again' };

  it('servono almeno 5 tentativi di Dillo tu', () => {
    expect(passaAFacile([ancora, ancora, ancora, ancora])).toBe(false);
    expect(passaAFacile([ancora, ancora, ancora, ancora, ancora])).toBe(true);
  });

  it('sotto il 60% sì, al 60% no', () => {
    expect(passaAFacile([ok, ok, aiutato, ancora, aiutato])).toBe(true); // 40%
    expect(passaAFacile([ok, ok, ok, ancora, aiutato])).toBe(false); // 60%
  });

  it('non contano Ascolta e scegli né i tentativi già in «Facile»', () => {
    const asc: T = { ...ancora, exercise: 'ASC' };
    const facile: T = { ...ancora, hintMode: 'facile' };
    expect(passaAFacile([asc, asc, asc, facile, facile, facile, ok])).toBe(false);
  });
});
