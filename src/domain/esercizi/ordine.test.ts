import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import { esitoOrdine, inizioOrdine, passoOrdine, puoiOrdinare } from './ordine';

describe('Metti in ordine (COG-ORD)', () => {
  it('da 3 a 5 passi', () => {
    expect([2, 3, 5, 6].map(puoiOrdinare)).toEqual([false, true, true, false]);
  });

  it('il primo passo è già al suo posto; la scelta giusta è sempre tra le proposte', () => {
    const s = inizioOrdine(4, 1, conSeme(1));
    expect(s.messi).toBe(1);
    expect(s.scelte).toHaveLength(2);
    expect(s.scelte).toContain(1);
  });

  it('il livello decide quante foto si propongono', () => {
    expect(inizioOrdine(5, 2, conSeme(1)).scelte).toHaveLength(3);
    expect(inizioOrdine(5, 3, conSeme(1)).scelte).toHaveLength(4);
  });

  it('tutta la sequenza senza aiuti', () => {
    let s = inizioOrdine(4, 2, conSeme(4));
    while (!s.finito) s = passoOrdine(s, s.messi, conSeme(4));
    expect(s.messi).toBe(4);
    expect(esitoOrdine(s)).toEqual({ result: 'said', hintsUsed: 0 });
  });

  it('una foto sbagliata non si sposta e la giusta si illumina (H3)', () => {
    const s0 = inizioOrdine(4, 1, conSeme(2));
    const sbagliata = s0.scelte.find((i) => i !== s0.messi) ?? -1;
    const s = passoOrdine(s0, sbagliata);
    expect(s).toMatchObject({ messi: 1, aiuti: 1, suggerito: 1 });
    expect(esitoOrdine(s)).toEqual({ result: 'again', hintsUsed: 1 });
  });
});
