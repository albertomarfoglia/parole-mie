import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import {
  esitoConfronto,
  eUguale,
  inizioConfronto,
  preparaConfronto,
  puoiConfrontare,
  rispondi,
} from './eraQuesta';

const foto = ['a', 'b', 'c', 'd', 'e'];

describe('Era questa? (COG-NBK, decisione I6)', () => {
  it('servono almeno 3 foto diverse', () => {
    expect(puoiConfrontare(['a', 'b', 'a'])).toBe(false);
    expect(puoiConfrontare(['a', 'b', 'c'])).toBe(true);
  });

  it('1-back ai livelli 1 e 2, 2-back al livello 3, con qualche foto uguale', () => {
    expect(preparaConfronto(foto, 1, conSeme(1)).foto).toHaveLength(6);
    expect(preparaConfronto(foto, 2, conSeme(1)).distanza).toBe(1);
    expect(preparaConfronto(foto, 3, conSeme(1)).distanza).toBe(2);
    let uguali = 0;
    for (let seme = 1; seme < 30; seme++) {
      const s = preparaConfronto(foto, 2, conSeme(seme));
      for (let i = 1; i < s.foto.length; i++) if (eUguale(s, i)) uguali++;
    }
    expect(uguali).toBeGreaterThan(29 * 8 * 0.15);
    expect(uguali).toBeLessThan(29 * 8 * 0.5);
  });

  it('una risposta sbagliata non avanza e illumina quella giusta (H3)', () => {
    const serie = { foto: ['a', 'a', 'b'], distanza: 1 as const };
    let s = inizioConfronto(serie);
    expect(s.indice).toBe(1);
    s = rispondi(s, serie, 'diversa');
    expect(s).toMatchObject({ indice: 1, aiuti: 1, suggerita: 'uguale' });
    s = rispondi(s, serie, 'uguale');
    expect(s).toEqual({ indice: 2, aiuti: 1, finito: false });
    s = rispondi(s, serie, 'diversa');
    expect(s.finito).toBe(true);
    expect(esitoConfronto(s)).toEqual({ result: 'again', hintsUsed: 1 });
  });
});
