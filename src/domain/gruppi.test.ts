import { describe, expect, it } from 'vitest';
import { conSeme } from './casuale';
import { ESERCIZI_DEL_GRUPPO, GRUPPI, eGruppo, usaIlTema, type GruppoEsercizi } from './gruppi';
import {
  generaSessione,
  gruppiDisponibili,
  MASSIMO_FRASI_GRUPPO,
  MASSIMO_SCRIVI_GRUPPO,
  type DatiSessione,
  type ParolaSessione,
  type PassoSessione,
} from './sessione';
import type { ExerciseCode, WordProgress } from './types';

const ORA = new Date('2027-01-15T10:00:00').getTime();
const GIORNO = 86_400_000;
const CONQUISTATA = ['2027-01-10', '2027-01-11', '2027-01-12'];

type Prog = Pick<WordProgress, 'wordId' | 'box' | 'dueAt' | 'daysSaidUnaided'>;

function parola(id: string, sillabe: string[], over: Partial<ParolaSessione> = {}): ParolaSessione {
  return {
    id,
    text: sillabe.join(''),
    syllables: sillabe,
    themeId: 't',
    audioWordId: `a-${id}`,
    ...over,
  };
}

const cose = Array.from({ length: 12 }, (_, i) => parola(`p${i}`, ['pa', `${i}`]));
const persone = ['mamma', 'papà', 'nonna'].map((id) => parola(id, ['ma', id], { kind: 'name' }));
const verbi = ['mangiare', 'bere', 'lavare'].map((id) =>
  parola(id, ['la', 'va', id], { kind: 'verb' }),
);
const tutte = [...cose, ...persone, ...verbi];
const sbagliate = { agentFoilIds: ['p11'], objectFoilIds: ['p10'] };
const frasi = Array.from({ length: 9 }, (_, i) => ({
  id: `f${i}`,
  verbId: verbi[i % 3]?.id ?? 'bere',
  agentId: persone[i % 3]?.id ?? 'mamma',
  objectId: cose[i]?.id ?? 'p0',
  ...sbagliate,
}));
const TUTTI: ExerciseCode[] = [
  'ASC',
  'NOM',
  'AZI',
  'LEG',
  'SCR',
  'SIL',
  'FRA',
  'RIT',
  'DIA',
  'COG-SEQ',
  'COG-ORD',
  'COG-ASF',
  'COG-NBK',
];

function dati(over: Partial<DatiSessione<ParolaSessione>> = {}): DatiSessione<ParolaSessione> {
  const progressi: Prog[] = tutte.map((p) => ({
    wordId: p.id,
    box: 1,
    dueAt: 0,
    daysSaidUnaided: [],
  }));
  return {
    parole: tutte,
    progressi: new Map(progressi.map((p) => [p.wordId, p])),
    livelli: { ASC: 1, NOM: 1, SCR: 3 },
    eserciziAttivi: TUTTI,
    parolePerSessione: 10,
    riconosciute: new Set(),
    now: ORA,
    fotoCognitive: tutte.map((p) => `img-${p.id}`),
    sequenze: [
      { id: 'caffe', passi: 4 },
      { id: 'pasta', passi: 3 },
    ],
    frasi,
    dialoghi: [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }],
    casuale: conSeme(1),
    ...over,
  };
}

const esercizi = (passi: readonly PassoSessione[]): Set<string> =>
  new Set(passi.map((p) => p.esercizio));

describe('gruppi di esercizi (HOME-5, decisione K1)', () => {
  it('cinque gruppi, ognuno con i suoi esercizi; il tema solo per quelli di parole', () => {
    expect(GRUPPI).toEqual(['parole', 'leggere', 'frasi', 'dialoghi', 'memoria']);
    expect(new Set(GRUPPI.flatMap((g) => ESERCIZI_DEL_GRUPPO[g])).size).toBe(TUTTI.length);
    expect(eGruppo('frasi')).toBe(true);
    expect(eGruppo('tutto')).toBe(false);
    expect(eGruppo(undefined)).toBe(false);
    expect([undefined, ...GRUPPI].filter(usaIlTema)).toEqual([undefined, 'parole', 'leggere']);
  });

  it.each(GRUPPI)('«%s» ha solo i suoi esercizi e finisce con una chiusura facile', (gruppo) => {
    for (let seme = 0; seme < 5; seme++) {
      const piano = generaSessione(dati({ gruppo, casuale: conSeme(seme) }));
      expect(piano.passi.length).toBeGreaterThan(0);
      for (const e of esercizi(piano.passi))
        expect(ESERCIZI_DEL_GRUPPO[gruppo]).toContain(e as ExerciseCode);
      expect(piano.secondoCanale).toBe(0);
      expect(piano.dialogo).toBeUndefined();
      // FB-5: sempre una chiusura, mai sulla parola dell'ultimo passo.
      const c = piano.chiusura;
      expect(c).toBeDefined();
      const ultimo = piano.passi.at(-1);
      if (c && 'parola' in c && ultimo && 'parola' in ultimo)
        expect(c.parola.id).not.toBe(ultimo.parola.id);
    }
  });

  it('«Parole»: riscaldamento e nucleo, senza cognitivi, secondo canale né dialogo', () => {
    for (let giorno = 0; giorno < 2; giorno++) {
      const piano = generaSessione(dati({ gruppo: 'parole', now: ORA + giorno * GIORNO }));
      expect(piano.passi.filter((p) => p.fase === 'riscaldamento').map((p) => p.esercizio)).toEqual(
        ['ASC', 'ASC'],
      );
      expect(piano.passi.filter((p) => p.fase === 'nucleo')).toHaveLength(10);
    }
  });

  it('«Leggere e scrivere»: tante parole quante il nucleo, a turno, al massimo 4 «Scrivi»', () => {
    const piano = generaSessione(dati({ gruppo: 'leggere', parolePerSessione: 12 }));
    expect(piano.passi).toHaveLength(12);
    expect(esercizi(piano.passi)).toEqual(new Set(['LEG', 'SCR', 'SIL']));
    expect(piano.passi.filter((p) => p.esercizio === 'SCR')).toHaveLength(MASSIMO_SCRIVI_GRUPPO);
    const solo = generaSessione(dati({ gruppo: 'leggere', eserciziAttivi: ['NOM', 'LEG'] }));
    expect(esercizi(solo.passi)).toEqual(new Set(['LEG']));
  });

  it('«Leggere e scrivere» segue l’ordine del ripasso e il tema scelto', () => {
    const progressi = new Map<string, Prog>(
      tutte.map((p, i) => [
        p.id,
        {
          wordId: p.id,
          box: 1,
          dueAt: p.id === 'p7' ? 0 : ORA + (i + 1) * GIORNO,
          daysSaidUnaided: [],
        },
      ]),
    );
    const piano = generaSessione(dati({ gruppo: 'leggere', progressi, parolePerSessione: 3 }));
    expect(piano.passi[0] && 'parola' in piano.passi[0] ? piano.passi[0].parola.id : '').toBe('p7');
  });

  it('«Frasi»: fino a 6 «Chi fa cosa» e 2 «Ritmo e melodia», solo con frasi possibili', () => {
    const piano = generaSessione(dati({ gruppo: 'frasi' }));
    expect(piano.passi.filter((p) => p.esercizio === 'FRA')).toHaveLength(MASSIMO_FRASI_GRUPPO);
    expect(piano.passi.filter((p) => p.esercizio === 'RIT')).toHaveLength(2);
    // Senza foto sbagliate (I3) e senza ritmo il gruppo non ha niente da fare.
    const senza = dati({
      frasi: frasi.map(({ id, verbId, agentId, objectId }) => ({ id, verbId, agentId, objectId })),
      eserciziAttivi: TUTTI.filter((e) => e !== 'RIT'),
    });
    expect(gruppiDisponibili(senza)).not.toContain('frasi');
  });

  it('«Dialoghi»: 2 dialoghi diversi', () => {
    const piano = generaSessione(dati({ gruppo: 'dialoghi' }));
    const ids = piano.passi.map((p) => ('dialogo' in p ? p.dialogo : ''));
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('«Memoria»: un blocco per ogni cognitivo, in tutti i giorni; con uno solo, due blocchi', () => {
    for (let giorno = 0; giorno < 2; giorno++) {
      const piano = generaSessione(dati({ gruppo: 'memoria', now: ORA + giorno * GIORNO }));
      expect(esercizi(piano.passi)).toEqual(new Set(['COG-SEQ', 'COG-ORD', 'COG-ASF', 'COG-NBK']));
    }
    const uno = generaSessione(dati({ gruppo: 'memoria', eserciziAttivi: ['NOM', 'COG-SEQ'] }));
    expect(uno.passi.filter((p) => p.esercizio === 'COG-SEQ')).toHaveLength(8);
  });

  it('la chiusura preferisce una parola conquistata', () => {
    const progressi = new Map<string, Prog>(
      tutte.map((p) => [
        p.id,
        {
          wordId: p.id,
          box: 1,
          dueAt: 0,
          daysSaidUnaided: p.id === 'p3' ? CONQUISTATA : [],
        },
      ]),
    );
    const piano = generaSessione(dati({ gruppo: 'memoria', progressi }));
    expect(piano.chiusura).toMatchObject({ esercizio: 'NOM', parola: { id: 'p3' } });
    const senza = generaSessione(dati({ gruppo: 'memoria' }));
    expect(senza.chiusura).toMatchObject({ esercizio: 'NOM', modalita: 'facile' });
  });

  it('mostra solo i gruppi con esercizi accesi e contenuti pronti', () => {
    expect(gruppiDisponibili(dati())).toEqual(GRUPPI);
    const fase1 = dati({ eserciziAttivi: ['ASC', 'NOM'] });
    expect(gruppiDisponibili(fase1)).toEqual(['parole']);
    const senzaContenuti = dati({ frasi: [], dialoghi: [], sequenze: [] });
    const g: GruppoEsercizi[] = gruppiDisponibili(senzaContenuti);
    expect(g).toContain('frasi'); // il ritmo basta
    expect(g).not.toContain('dialoghi');
    expect(g).toContain('memoria'); // senza sequenze restano gli altri cognitivi
    // FB-5: senza parole non c'è una chiusura facile, quindi nessun gruppo.
    expect(gruppiDisponibili(dati({ parole: [] }))).toEqual([]);
  });
});
