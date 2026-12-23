import { describe, expect, it } from 'vitest';
import { fmt, testi } from './it';

describe('fmt', () => {
  it('sostituisce i segnaposto', () => {
    expect(fmt(testi.traguardo.diMinuti, { totale: 15 })).toBe('di 15 min');
  });

  it('lascia visibili i segnaposto senza valore', () => {
    expect(fmt('{fatti} su {totale}', { fatti: 3 })).toBe('3 su {totale}');
  });
});

describe('testi', () => {
  it('le etichette della home hanno al massimo 3 parole', () => {
    // A11Y-1 chiede 1–2 parole; "I miei progressi" (mockup 01) ne ha 3, da decidere in M1.
    for (const etichetta of [testi.home.allenati, testi.home.progressi]) {
      expect(etichetta.trim().split(/\s+/).length).toBeLessThanOrEqual(3);
    }
  });
});
