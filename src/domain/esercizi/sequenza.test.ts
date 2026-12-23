import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import { esitoSequenza, inizioSequenza, passoSequenza, puoiRicordare } from './sequenza';

const foto = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('Ricorda la sequenza (COG-SEQ)', () => {
  it('2, 3, 4 foto da ricordare secondo il livello, in una griglia di 6', () => {
    for (const [livello, n] of [
      [1, 2],
      [2, 3],
      [3, 4],
    ] as const) {
      const s = inizioSequenza(foto, livello, conSeme(livello));
      expect(s.griglia).toHaveLength(6);
      expect(s.ordine).toHaveLength(n);
      expect(new Set(s.ordine).size).toBe(n);
      expect(s.ordine.every((x) => s.griglia.includes(x))).toBe(true);
    }
  });

  it('con poche foto la sequenza si accorcia, mai sotto 2', () => {
    expect(puoiRicordare(['a', 'b'])).toBe(false);
    const s = inizioSequenza(['a', 'b', 'c'], 3, conSeme(1));
    expect(s.griglia).toHaveLength(3);
    expect(s.ordine).toHaveLength(2);
  });

  it('nello stesso ordine: riuscita senza aiuti', () => {
    let s = inizioSequenza(foto, 2, conSeme(5));
    for (const x of s.ordine) s = passoSequenza(s, x);
    expect(s.finito).toBe(true);
    expect(esitoSequenza(s)).toEqual({ result: 'said', hintsUsed: 0 });
  });

  it('una foto sbagliata non conta e la giusta si illumina (H3)', () => {
    const s0 = inizioSequenza(foto, 1, conSeme(2));
    const sbagliata = s0.griglia.find((x) => !s0.ordine.includes(x)) ?? '';
    const s = passoSequenza(s0, sbagliata);
    expect(s).toMatchObject({ toccate: 0, aiuti: 1, suggerita: s0.ordine[0] });
  });
});
