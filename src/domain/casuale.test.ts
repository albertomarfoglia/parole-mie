import { describe, expect, it } from 'vitest';
import { conSeme, mescola } from './casuale';

describe('casuale', () => {
  it('con lo stesso seme dà la stessa sequenza, in [0, 1)', () => {
    const a = conSeme(42);
    const b = conSeme(42);
    const valori = Array.from({ length: 50 }, () => a());
    expect(Array.from({ length: 50 }, () => b())).toEqual(valori);
    expect(valori.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('mescola senza perdere né duplicare voci e senza toccare l’originale', () => {
    const voci = [1, 2, 3, 4, 5, 6];
    const mescolate = mescola(voci, conSeme(7));
    expect([...mescolate].sort()).toEqual(voci);
    expect(voci).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('con semi diversi produce ordini diversi', () => {
    const ordini = new Set(
      [1, 2, 3, 4, 5].map((s) => mescola([1, 2, 3, 4, 5, 6], conSeme(s)).join()),
    );
    expect(ordini.size).toBeGreaterThan(1);
  });
});
