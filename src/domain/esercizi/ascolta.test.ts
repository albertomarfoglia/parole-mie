import { describe, expect, it } from 'vitest';
import { conSeme } from '../casuale';
import { preparaScelte, puoiAscoltare, scegliDistrattori, type ParolaScelta } from './ascolta';

function p(id: string, text: string, syllables: string[], themeId = 'casa'): ParolaScelta {
  return { id, text, syllables, themeId };
}

const caffe = p('caffe', 'caffè', ['caf', 'fè'], 'cibo');
const parole: ParolaScelta[] = [
  caffe,
  p('pane', 'pane', ['pa', 'ne'], 'cibo'),
  p('chiave', 'chiave', ['chia', 've']),
  p('casa', 'casa', ['ca', 'sa']),
  p('cafone', 'cafone', ['ca', 'fo', 'ne']),
  p('caffe2', 'Caffe', ['caf', 'fe'], 'cibo'),
  p('tazza', 'tazza', ['taz', 'za'], 'cibo'),
  p('cappello', 'cappello', ['cap', 'pel', 'lo']),
  p('cafe3', 'caffè', ['caf', 'fè']),
];

describe('Ascolta e scegli · distrattori (E2)', () => {
  it('livello 1: una foto in più; livello 2 e 3: tre', () => {
    expect(scegliDistrattori(caffe, parole, 1, conSeme(1))).toHaveLength(1);
    expect(scegliDistrattori(caffe, parole, 2, conSeme(1))).toHaveLength(3);
    expect(scegliDistrattori(caffe, parole, 3, conSeme(1))).toHaveLength(3);
  });

  it('mai la parola stessa né parole con lo stesso testo, anche senza accenti o maiuscole', () => {
    for (let seme = 0; seme < 30; seme++) {
      const ids = scegliDistrattori(caffe, parole, 2, conSeme(seme)).map((d) => d.id);
      expect(ids).not.toContain('caffe');
      expect(ids).not.toContain('caffe2');
      expect(ids).not.toContain('cafe3');
    }
  });

  it('livello 3: prima la stessa sillaba iniziale, poi lo stesso tema', () => {
    const target = p('casa', 'casa', ['ca', 'sa']);
    const elenco = [
      target,
      p('cane', 'cane', ['ca', 'ne'], 'animali'),
      p('cavallo', 'cavallo', ['ca', 'val', 'lo'], 'animali'),
      p('letto', 'letto', ['let', 'to']),
      p('mela', 'mela', ['me', 'la'], 'cibo'),
      p('sole', 'sole', ['so', 'le'], 'fuori'),
    ];
    for (let seme = 0; seme < 20; seme++) {
      const ids = scegliDistrattori(target, elenco, 3, conSeme(seme)).map((d) => d.id);
      expect(ids.slice(0, 2).sort()).toEqual(['cane', 'cavallo']);
      expect(ids[2]).toBe('letto');
    }
  });

  it('con poche parole mostra quelle che ci sono', () => {
    const due = [caffe, p('pane', 'pane', ['pa', 'ne'])];
    expect(scegliDistrattori(caffe, due, 3)).toHaveLength(1);
    expect(puoiAscoltare(caffe, due)).toBe(true);
    expect(puoiAscoltare(caffe, [caffe])).toBe(false);
  });

  it('le scelte contengono il target una volta sola, in posizioni diverse', () => {
    const posizioni = new Set<number>();
    for (let seme = 0; seme < 30; seme++) {
      const scelte = preparaScelte(caffe, parole, 2, conSeme(seme));
      expect(scelte).toHaveLength(4);
      expect(scelte.filter((s) => s.id === 'caffe')).toHaveLength(1);
      posizioni.add(scelte.findIndex((s) => s.id === 'caffe'));
    }
    expect(posizioni.size).toBe(4);
  });
});
