import { describe, expect, it } from 'vitest';
import {
  andamentoAiuti,
  inCsv,
  righeCognitivi,
  righeParole,
  righeSenzaParola,
  righeSettimane,
} from './report';

const ms = (d: string, ore = 10): number =>
  new Date(`${d}T${String(ore).padStart(2, '0')}:00:00`).getTime();
const ORA = ms('2026-12-23', 20);
type T = Parameters<typeof righeParole>[0]['tentativi'][number];
const t = (over: Partial<T>): T => ({
  wordId: 'w',
  exercise: 'NOM',
  result: 'said',
  hintsUsed: 0,
  at: ms('2026-12-23'),
  durationMs: 10_000,
  ...over,
});
/** Tentativo di un esercizio cognitivo, senza parola. */
const cog = (over: Partial<T>): T => {
  const tentativo = t(over);
  delete tentativo.wordId;
  return tentativo;
};

describe('report per il logopedista (CARE-6)', () => {
  it('l’andamento dell’aiuto medio confronta le ultime 2 settimane con le 2 prima', () => {
    const vecchi = [3, 3, 2].map((h) => ({ hintsUsed: h as 0 | 1 | 2 | 3, at: ms('2026-11-30') }));
    const nuovi = [1, 0, 1].map((h) => ({ hintsUsed: h as 0 | 1 | 2 | 3, at: ms('2026-12-20') }));
    expect(andamentoAiuti([...vecchi, ...nuovi], ORA)).toBe('cala');
    expect(
      andamentoAiuti(
        [
          ...nuovi.map((x) => ({ ...x, at: ms('2026-11-30') })),
          ...vecchi.map((x) => ({ ...x, at: ms('2026-12-20') })),
        ],
        ORA,
      ),
    ).toBe('sale');
    expect(andamentoAiuti(nuovi, ORA)).toBe('pochi-dati');
  });

  it('una riga per parola ed esercizio, con accuratezza e aiuto medio', () => {
    const righe = righeParole({
      parole: [
        { id: 'w', text: 'pane', themeId: 'cibo' },
        { id: 'x', text: 'acqua', themeId: 'cibo' },
      ],
      temi: new Map([['cibo', 'Cibo e bevande']]),
      progressi: new Map([['w', { ladderStep: 3, daysSaidUnaided: ['2026-12-23'] }]]),
      tentativi: [
        t({}),
        t({ hintsUsed: 2 }),
        t({ result: 'again', hintsUsed: 3 }),
        t({ exercise: 'ASC' }),
        cog({ exercise: 'COG-SEQ' }),
      ],
      now: ORA,
    });
    expect(righe).toHaveLength(2);
    expect(righe[1]).toMatchObject({
      parola: 'pane',
      tema: 'Cibo e bevande',
      gradino: 3,
      conquistata: false,
      esercizio: 'NOM',
      tentativi: 3,
      senzaAiuti: 1,
      aiutoMedio: 5 / 3,
    });
    expect(righe[1]?.accuratezza).toBeCloseTo(1 / 3);
  });

  it('una riga per settimana, anche quelle senza pratica', () => {
    const sessioni = [
      { startedAt: ms('2026-12-08'), activeMs: 12 * 60_000, mood: 3 as const },
      { startedAt: ms('2026-12-22'), activeMs: 8 * 60_000, mood: 1 as const },
      { startedAt: ms('2026-12-22', 18), activeMs: 2 * 60_000 },
    ];
    const righe = righeSettimane(
      sessioni,
      [t({ at: ms('2026-12-22') }), t({ at: ms('2026-12-22'), hintsUsed: 1 })],
      ORA,
    );
    expect(righe.map((r) => r.dal)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21']);
    expect(righe[1]).toMatchObject({
      minuti: 0,
      giorniPratica: 0,
      tentativiNom: 0,
      umore: undefined,
    });
    expect(righe[2]).toMatchObject({
      minuti: 10,
      giorniPratica: 1,
      tentativiNom: 2,
      accuratezzaNom: 0.5,
      aiutoMedioNom: 0.5,
      umore: 1,
    });
  });

  it('per i cognitivi solo minuti e livello (COG-2)', () => {
    const righe = righeCognitivi([
      cog({ exercise: 'COG-SEQ', durationMs: 90_000 }),
      cog({ exercise: 'COG-SEQ', durationMs: 60_000 }),
      t({ exercise: 'NOM' }),
    ]);
    expect(righe).toEqual([{ esercizio: 'COG-SEQ', minuti: 2, livello: 1 }]);
  });

  it('i dialoghi hanno una riga a sé; «Azioni» conta con «Dillo tu» (EX-DIA, EX-AZI)', () => {
    const dia = [
      cog({ exercise: 'DIA', durationMs: 30_000 }),
      cog({ exercise: 'DIA', durationMs: 30_000, hintsUsed: 2 }),
      cog({ exercise: 'COG-ASF' }),
      t({ exercise: 'NOM' }),
    ];
    expect(righeSenzaParola(dia)).toEqual([
      {
        esercizio: 'DIA',
        tentativi: 2,
        senzaAiuti: 1,
        accuratezza: 0.5,
        aiutoMedio: 1,
        minuti: 1,
        livello: 1,
      },
    ]);
    const settimana = righeSettimane(
      [{ startedAt: ms('2026-12-22'), activeMs: 600_000 }],
      [t({ at: ms('2026-12-22') }), t({ exercise: 'AZI', at: ms('2026-12-22'), hintsUsed: 1 })],
      ORA,
    ).at(-1);
    expect(settimana?.tentativiNom).toBe(2);
  });

  it('CSV con punto e virgola, virgola decimale e virgolette quando servono', () => {
    expect(
      inCsv(
        ['Parola', 'Aiuto medio'],
        [
          ['pane', 1.666],
          ['a;b "c"', undefined],
        ],
      ),
    ).toBe('Parola;Aiuto medio\r\npane;1,67\r\n"a;b ""c""";\r\n');
  });
});
