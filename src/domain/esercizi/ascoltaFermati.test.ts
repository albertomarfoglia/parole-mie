import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import {
  BERSAGLI_PER_SERIE,
  esitoAscolto,
  PAROLE_PER_SERIE,
  persi,
  personeDellaRegola,
  preparaSerie,
  puoiAscoltareEFermarti,
  toccaEccola,
  type ParolaAscolto,
} from './ascoltaFermati';

const parola = (id: string, kind: ParolaAscolto['kind'], themeId = 'casa'): ParolaAscolto => ({
  id,
  kind,
  themeId,
  audioWordId: `a-${id}`,
});
const persone = ['mamma', 'papà', 'nonna', 'nonno'].map((id) => parola(id, 'name', 'famiglia'));
const casa = Array.from({ length: 6 }, (_v, i) => parola(`casa${i}`, 'noun', 'casa'));
const cibo = Array.from({ length: 4 }, (_v, i) => parola(`cibo${i}`, 'noun', 'cibo'));
const tutte = [...persone, ...casa, ...cibo];

describe('Ascolta e fermati (COG-ASF, decisione I5)', () => {
  it('servono almeno 3 persone con la voce e abbastanza altre parole', () => {
    expect(puoiAscoltareEFermarti(tutte)).toBe(true);
    expect(puoiAscoltareEFermarti([...persone.slice(0, 2), ...casa, ...cibo])).toBe(false);
    expect(puoiAscoltareEFermarti([...persone, ...casa.slice(0, 2)])).toBe(false);
  });

  it('una serie ha 10 parole e 3 persone, mai la prima', () => {
    for (let seme = 1; seme < 20; seme++) {
      const s = preparaSerie(tutte, 1, conSeme(seme));
      expect(s.parole).toHaveLength(PAROLE_PER_SERIE);
      expect(s.bersagli).toHaveLength(BERSAGLI_PER_SERIE);
      expect(s.bersagli).not.toContain(0);
      expect(s.bersagli.every((i) => s.parole[i]?.kind === 'name')).toBe(true);
      expect(s.tema).toBeUndefined();
    }
  });

  it('al livello 3 si aggiunge un tema come seconda regola', () => {
    const s = preparaSerie(tutte, 3, conSeme(5));
    expect(s.tema).toBe('casa');
    expect(
      s.bersagli.every((i) => s.parole[i]?.kind === 'name' || s.parole[i]?.themeId === 'casa'),
    ).toBe(true);
  });

  it('la regola mostra sempre le persone che passano nella serie', () => {
    const tante = [
      ...['mamma', 'papà', 'nonna', 'nonno', 'poliziotto', 'infermiera', 'zia'].map((id) =>
        parola(id, 'name', 'famiglia'),
      ),
      ...casa,
      ...cibo,
    ];
    for (let seme = 1; seme < 30; seme++) {
      const s = preparaSerie(tante, 1, conSeme(seme));
      const regola = personeDellaRegola(s, tante);
      expect(regola).toHaveLength(4);
      for (const i of s.bersagli) expect(regola).toContain(s.parole[i]);
      // Nell'ordine dell'elenco: l'ordine non svela quando passano.
      expect(regola).toEqual(tante.filter((p) => regola.includes(p)));
    }
  });

  it('al livello 3 nella regola restano solo le persone, il tema è a parte', () => {
    const s = preparaSerie(tutte, 3, conSeme(5));
    const regola = personeDellaRegola(s, tutte);
    expect(regola.every((p) => p.kind === 'name')).toBe(true);
    expect(regola).toHaveLength(4);
  });

  it('senza voce una persona non entra nella regola', () => {
    const muta: ParolaAscolto = { id: 'zio', kind: 'name', themeId: 'famiglia' };
    const regola = personeDellaRegola({ parole: [], bersagli: [] }, [muta, ...persone]);
    expect(regola).toEqual(persone);
  });

  it('un tocco coglie il bersaglio appena passato; fuori tempo non conta', () => {
    const serie = { bersagli: [3, 7] };
    let s = toccaEccola({ presi: [] }, serie, 1);
    expect(s.presi).toEqual([]);
    s = toccaEccola(s, serie, 4);
    expect(s.presi).toEqual([3]);
    s = toccaEccola(s, serie, 4);
    expect(s.presi).toEqual([3]);
    expect(persi(s, serie)).toEqual([7]);
    expect(esitoAscolto(s, serie)).toEqual({ result: 'again', hintsUsed: 1 });
    expect(esitoAscolto(toccaEccola(s, serie, 7), serie)).toEqual({ result: 'said', hintsUsed: 0 });
  });
});
