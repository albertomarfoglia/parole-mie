import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import {
  diciFrase,
  INIZIO_FRASE,
  preparaFrase,
  puoiFareFrase,
  scegliInFrase,
  type FraseSessione,
  type ParolaFrase,
} from './frase';

const p = (id: string, kind: ParolaFrase['kind']): ParolaFrase => ({ id, text: id, kind });
const parole = [
  p('cucinare', 'verb'),
  p('mamma', 'name'),
  p('nonno', 'name'),
  p('cane', 'noun'),
  p('sedia', 'noun'),
  p('pasta', 'noun'),
  p('scarpa', 'noun'),
  p('sole', 'noun'),
];
const frase = {
  id: 'f',
  verbId: 'cucinare',
  agentId: 'mamma',
  objectId: 'pasta',
  agentFoilIds: ['cane', 'sedia'],
  objectFoilIds: ['scarpa', 'sole'],
};

describe('Chi fa cosa (EX-FRA, decisione I3)', () => {
  it('servono le tre parole e almeno una foto sbagliata scelta per chi e per cosa', () => {
    expect(puoiFareFrase(frase, parole)).toBe(true);
    expect(
      puoiFareFrase(
        frase,
        parole.filter((x) => x.id !== 'pasta'),
      ),
    ).toBe(false);
    // Le foto sbagliate sono solo quelle scelte: le altre persone non contano (il nonno cucina).
    expect(puoiFareFrase({ ...frase, agentFoilIds: [] }, parole)).toBe(false);
    const senzaCosa: FraseSessione = { ...frase };
    delete senzaCosa.objectFoilIds;
    expect(puoiFareFrase(senzaCosa, parole)).toBe(false);
    // Una foto sbagliata di una parola che non c'è più, o uguale alla giusta, non vale.
    expect(puoiFareFrase({ ...frase, agentFoilIds: ['mamma', 'gatto'] }, parole)).toBe(false);
    expect(puoiFareFrase({ ...frase, agentFoilIds: ['sedia'] }, parole)).toBe(true);
  });

  it('2 foto al livello 1, 3 dal livello 2, sempre con quella giusta', () => {
    const l1 = preparaFrase(frase, parole, 1, conSeme(3));
    expect(l1.chi).toHaveLength(2);
    expect(l1.cosa).toHaveLength(2);
    expect(l1.chi.map((x) => x.id)).toContain('mamma');
    expect(l1.cosa.map((x) => x.id)).toContain('pasta');
    const l2 = preparaFrase(frase, parole, 2, conSeme(3));
    expect(l2.chi.map((x) => x.id).sort()).toEqual(['cane', 'mamma', 'sedia']);
    expect(l2.cosa.map((x) => x.id).sort()).toEqual(['pasta', 'scarpa', 'sole']);
    // Mai il nonno, che potrebbe cucinare anche lui: la scelta non è ambigua.
    for (let seme = 1; seme < 20; seme++) {
      expect(preparaFrase(frase, parole, 1, conSeme(seme)).chi.map((x) => x.id)).not.toContain(
        'nonno',
      );
    }
    // Con una sola foto sbagliata scelta, anche dal livello 2 le foto sono 2.
    expect(preparaFrase({ ...frase, agentFoilIds: ['cane'] }, parole, 2).chi).toHaveLength(2);
  });

  it('una scelta sbagliata non avanza: illumina quella giusta e conta come aiuto (H3)', () => {
    let s = scegliInFrase(INIZIO_FRASE, frase, 'nonno');
    expect(s).toMatchObject({ fase: 'chi', aiuti: 1, suggerita: 'mamma' });
    s = scegliInFrase(s, frase, 'mamma');
    expect(s.fase).toBe('cosa');
    expect(s.suggerita).toBeUndefined();
    s = scegliInFrase(s, frase, 'pasta');
    expect(s.fase).toBe('dilla');
    expect(diciFrase(s, true).esito).toEqual({ result: 'said', hintsUsed: 1 });
    expect(diciFrase(s, false).esito).toEqual({ result: 'again', hintsUsed: 1 });
  });
});
