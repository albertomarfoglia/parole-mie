import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import { esitoComponi, inizioComponi, passoComponi, puoiComporre } from './componi';

describe('Componi (EX-SIL, SYL-2)', () => {
  it('serve almeno una parola di 2 sillabe', () => {
    expect(puoiComporre(['sole'])).toBe(false);
    expect(puoiComporre(['so', 'le'])).toBe(true);
  });

  it('le tessere non partono mai in ordine', () => {
    for (let seme = 1; seme < 30; seme++) {
      const s = inizioComponi(['ca', 'ne'], conSeme(seme));
      expect(s.tessere.map((t) => t.sillaba)).toEqual(['ne', 'ca']);
    }
  });

  it('nell’ordine giusto, senza aiuti', () => {
    const sillabe = ['ba', 'na', 'na'];
    let s = inizioComponi(sillabe, conSeme(3));
    for (const sillaba of sillabe) {
      s = passoComponi(
        s,
        sillabe,
        s.tessere.findIndex((t) => !t.usata && t.sillaba === sillaba),
      );
    }
    expect(s.finito).toBe(true);
    expect(esitoComponi(s)).toEqual({ result: 'said', hintsUsed: 0 });
  });

  it('una tessera sbagliata non si muove e la giusta si illumina (H3)', () => {
    const sillabe = ['pa', 'ne'];
    const s0 = inizioComponi(sillabe, conSeme(1));
    const sbagliata = s0.tessere.findIndex((t) => t.sillaba === 'ne');
    const s = passoComponi(s0, sillabe, sbagliata);
    expect(s.messe).toBe(0);
    expect(s.tessere[s.suggerita ?? -1]?.sillaba).toBe('pa');
    expect(esitoComponi(s)).toEqual({ result: 'again', hintsUsed: 1 });
  });
});
