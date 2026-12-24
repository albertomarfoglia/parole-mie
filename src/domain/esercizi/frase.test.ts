import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import {
  diciFrase,
  INIZIO_FRASE,
  preparaFrase,
  puoiFareFrase,
  scegliInFrase,
  type ParolaFrase,
} from './frase';

const p = (id: string, kind: ParolaFrase['kind']): ParolaFrase => ({ id, text: id, kind });
const parole = [
  p('cucinare', 'verb'),
  p('mamma', 'name'),
  p('nonno', 'name'),
  p('papà', 'name'),
  p('pasta', 'noun'),
  p('pane', 'noun'),
  p('mela', 'noun'),
];
const frase = { id: 'f', verbId: 'cucinare', agentId: 'mamma', objectId: 'pasta' };

describe('Chi fa cosa (EX-FRA, decisione I3)', () => {
  it('serve che ci siano le tre parole e almeno un’alternativa per chi e per cosa', () => {
    expect(puoiFareFrase(frase, parole)).toBe(true);
    expect(
      puoiFareFrase(
        frase,
        parole.filter((x) => x.id !== 'pasta'),
      ),
    ).toBe(false);
    expect(
      puoiFareFrase(
        frase,
        parole.filter((x) => x.kind !== 'name' || x.id === 'mamma'),
      ),
    ).toBe(false);
  });

  it('2 foto al livello 1, 3 dal livello 2, sempre con quella giusta', () => {
    const l1 = preparaFrase(frase, parole, 1, conSeme(3));
    expect(l1.chi).toHaveLength(2);
    expect(l1.cosa).toHaveLength(2);
    expect(l1.chi.map((x) => x.id)).toContain('mamma');
    expect(l1.cosa.map((x) => x.id)).toContain('pasta');
    const l2 = preparaFrase(frase, parole, 2, conSeme(3));
    expect(l2.chi).toHaveLength(3);
    expect(l2.chi.every((x) => x.kind === 'name')).toBe(true);
    expect(l2.cosa.every((x) => x.kind === 'noun')).toBe(true);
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
