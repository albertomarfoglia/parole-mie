import { describe, expect, it } from 'vitest';
import { conSeme } from './casuale';
import {
  generaSessione,
  passiPrevisti,
  risolviChiusura,
  type DatiSessione,
  type ParolaSessione,
} from './sessione';
import type { WordProgress } from './types';

const ORA = new Date('2027-01-15T10:00:00').getTime();
const GIORNO = 86_400_000;

function parola(id: string, sillabe: string[], audio = true): ParolaSessione {
  return {
    id,
    text: sillabe.join(''),
    syllables: sillabe,
    themeId: 't',
    ...(audio ? { audioWordId: `a-${id}` } : {}),
  };
}

type Prog = Pick<WordProgress, 'wordId' | 'box' | 'dueAt' | 'daysSaidUnaided'>;
function prog(wordId: string, over: Partial<Prog> = {}): Prog {
  return { wordId, box: 1, dueAt: 0, daysSaidUnaided: [], ...over };
}
const CONQUISTATA = ['2027-01-10', '2027-01-11', '2027-01-12'];

function dati(
  parole: ParolaSessione[],
  over: Partial<DatiSessione<ParolaSessione>> = {},
  progressi: Prog[] = parole.map((p) => prog(p.id)),
): DatiSessione<ParolaSessione> {
  return {
    parole,
    progressi: new Map(progressi.map((p) => [p.wordId, p])),
    livelli: { ASC: 1, NOM: 1 },
    eserciziAttivi: ['ASC', 'NOM'],
    parolePerSessione: 10,
    riconosciute: new Set(),
    now: ORA,
    casuale: conSeme(1),
    ...over,
  };
}

const dodici = Array.from({ length: 12 }, (_, i) => parola(`p${i}`, ['pa', `${i}`]));

describe('generatore di sessione (PATH-2, §7.2)', () => {
  it('riscaldamento ASC, nucleo NOM fino al numero di parole, poi la chiusura', () => {
    const piano = generaSessione(dati(dodici));
    expect(piano.passi.map((p) => `${p.fase}:${p.esercizio}`)).toEqual([
      'riscaldamento:ASC',
      'riscaldamento:ASC',
      ...Array(10).fill('nucleo:NOM'),
    ]);
    expect(piano.chiusura).toBeDefined();
    expect(passiPrevisti(piano)).toBe(13);
  });

  it('il riscaldamento usa le parole conquistate, se ci sono', () => {
    const progressi = dodici.map((p, i) =>
      prog(p.id, i < 2 ? { daysSaidUnaided: CONQUISTATA, box: 4, dueAt: ORA + GIORNO } : {}),
    );
    for (let seme = 0; seme < 10; seme++) {
      const piano = generaSessione(dati(dodici, { casuale: conSeme(seme) }, progressi));
      const riscaldamento = piano.passi.filter((p) => p.fase === 'riscaldamento');
      expect(riscaldamento.map((p) => p.parola.id).sort()).toEqual(['p0', 'p1']);
    }
  });

  it('il nucleo segue la ripetizione spaziata: prima le scatole basse, poi chi aspetta di più', () => {
    const parole = ['a', 'b', 'c', 'd'].map((id) => parola(id, ['pa', id]));
    const progressi = [
      prog('a', { box: 3, dueAt: ORA - 5 * GIORNO }),
      prog('b', { box: 1, dueAt: ORA - GIORNO }),
      prog('c', { box: 1, dueAt: ORA - 3 * GIORNO }),
      prog('d', { box: 2, dueAt: ORA + GIORNO }),
    ];
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'] }, progressi));
    expect(piano.passi.map((p) => p.parola.id)).toEqual(['c', 'b', 'a', 'd']);
  });

  it('F5: se le parole in scadenza sono poche si completa con quelle che scadono prima', () => {
    const parole = ['a', 'b', 'c'].map((id) => parola(id, ['pa', id]));
    const progressi = [
      prog('a', { dueAt: ORA - GIORNO }),
      prog('b', { box: 3, dueAt: ORA + 5 * GIORNO }),
      prog('c', { box: 2, dueAt: ORA + 2 * GIORNO }),
    ];
    const piano = generaSessione(
      dati(parole, { eserciziAttivi: ['NOM'], parolePerSessione: 2 }, progressi),
    );
    expect(piano.passi.map((p) => p.parola.id)).toEqual(['a', 'c']);
  });

  it('livello 1 di Dillo tu: prima le parole fino a 2 sillabe (E2)', () => {
    const parole = [parola('lunga', ['te', 'le', 'fo', 'no']), parola('corta', ['pa', 'ne'])];
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'], parolePerSessione: 1 }));
    expect(piano.passi.map((p) => p.parola.id)).toEqual(['corta']);
  });

  it('la stessa parola non compare mai due volte di fila', () => {
    const quattro = dodici.slice(0, 4);
    for (let seme = 0; seme < 40; seme++) {
      const piano = generaSessione(dati(quattro, { casuale: conSeme(seme) }));
      const ids = piano.passi.map((p) => p.parola.id);
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
      const c = piano.chiusura;
      if (c && 'parola' in c) expect(c.parola.id).not.toBe(ids.at(-1));
    }
  });

  it('nessuna parola, nessun esercizio attivo: sessione vuota', () => {
    expect(generaSessione(dati([]))).toEqual({ passi: [], chiusura: undefined });
    expect(generaSessione(dati(dodici, { eserciziAttivi: [] })).passi).toEqual([]);
  });

  it('una sola parola: niente Ascolta e scegli, solo Dillo tu', () => {
    const piano = generaSessione(dati([parola('a', ['ca', 'sa'])]));
    expect(piano.passi.map((p) => p.esercizio)).toEqual(['NOM']);
  });

  it('due parole: Ascolta e scegli con 2 foto', () => {
    const piano = generaSessione(dati(dodici.slice(0, 2)));
    const asc = piano.passi.find((p) => p.esercizio === 'ASC');
    expect(asc && 'scelte' in asc ? asc.scelte : []).toHaveLength(2);
  });

  it('parole senza audio: niente Ascolta e scegli', () => {
    const mute = dodici.slice(0, 4).map((p) => parola(p.id, [...p.syllables], false));
    const piano = generaSessione(dati(mute));
    expect(piano.passi.every((p) => p.esercizio === 'NOM')).toBe(true);
  });

  it('solo Ascolta e scegli attivo: anche il nucleo è Ascolta e scegli', () => {
    const piano = generaSessione(dati(dodici, { eserciziAttivi: ['ASC'] }));
    expect(piano.passi).toHaveLength(10);
    expect(piano.passi.every((p) => p.esercizio === 'ASC' && p.fase === 'nucleo')).toBe(true);
  });

  it('solo Dillo tu attivo: niente riscaldamento', () => {
    const piano = generaSessione(dati(dodici, { eserciziAttivi: ['NOM'] }));
    expect(piano.passi.every((p) => p.esercizio === 'NOM')).toBe(true);
  });
});

describe('chiusura con una parola facile (FB-5, F1)', () => {
  it('1. Dillo tu su una parola conquistata non usata nel nucleo', () => {
    const progressi = dodici.map((p) =>
      prog(
        p.id,
        p.id === 'p11' ? { daysSaidUnaided: CONQUISTATA, box: 5, dueAt: ORA + 9 * GIORNO } : {},
      ),
    );
    const piano = generaSessione(dati(dodici, { parolePerSessione: 5 }, progressi));
    expect(piano.chiusura).toMatchObject({
      esercizio: 'NOM',
      fase: 'chiusura',
      parola: { id: 'p11' },
    });
  });

  it('2. altrimenti Ascolta e scegli su una parola già riconosciuta', () => {
    const piano = generaSessione(dati(dodici, { riconosciute: new Set(['p3']) }));
    expect(piano.chiusura).toMatchObject({ esercizio: 'ASC', parola: { id: 'p3' } });
  });

  it('3. altrimenti Dillo tu in Facile sulla parola detta meglio in questa sessione', () => {
    const parole = dodici.slice(0, 3);
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'] }));
    expect(piano.chiusura).toEqual({ esercizio: 'NOM', fase: 'chiusura', dallaSessione: true });
    const tentativi = [
      { wordId: 'p0', exercise: 'NOM' as const, result: 'said' as const, hintsUsed: 2 as const },
      { wordId: 'p1', exercise: 'NOM' as const, result: 'said' as const, hintsUsed: 0 as const },
      { wordId: 'p2', exercise: 'NOM' as const, result: 'again' as const, hintsUsed: 0 as const },
    ];
    const ultima = piano.passi.at(-1)?.parola.id;
    const chiusura = risolviChiusura(piano, tentativi, new Map());
    expect(chiusura).toMatchObject({ esercizio: 'NOM', modalita: 'facile' });
    expect(chiusura?.parola.id).not.toBe(ultima);
    if (ultima !== 'p1') expect(chiusura?.parola.id).toBe('p1');
  });

  it('una chiusura già scelta resta quella', () => {
    const piano = generaSessione(dati(dodici, { riconosciute: new Set(['p3']) }));
    expect(risolviChiusura(piano, [], new Map())).toBe(piano.chiusura);
  });
});
