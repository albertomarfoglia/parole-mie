import { describe, expect, it } from 'vitest';
import {
  STATO_TEMPO_INIZIALE,
  accumulaTempo,
  inMinuti,
  msOggi,
  msSettimana,
  oreTotali,
  settimanaDiPratica,
  tempoAttivo,
  type EventoTempo,
} from './tempoAttivo';

const S = 1000;
const MIN = 60 * S;
const i = (at: number): EventoTempo => ({ at, tipo: 'interazione' });

describe('tempoAttivo (Q3)', () => {
  it('somma gli intervalli tra interazioni', () => {
    expect(tempoAttivo([i(0), i(10 * S), i(40 * S)])).toBe(40 * S);
  });

  it('conta un intervallo di esattamente 60 s', () => {
    expect(tempoAttivo([i(0), i(60 * S)])).toBe(60 * S);
  });

  it('esclude per intero un intervallo oltre i 60 s', () => {
    expect(tempoAttivo([i(0), i(10 * S), i(10 * S + 61 * S), i(10 * S + 71 * S)])).toBe(20 * S);
  });

  it('non conta il tempo in pausa, anche se breve', () => {
    const eventi: EventoTempo[] = [
      i(0),
      { at: 20 * S, tipo: 'pausa' },
      { at: 50 * S, tipo: 'ripresa' },
      i(60 * S),
    ];
    expect(tempoAttivo(eventi)).toBe(30 * S);
  });

  it('ignora le interazioni durante la pausa', () => {
    const eventi: EventoTempo[] = [i(0), { at: 5 * S, tipo: 'pausa' }, i(10 * S), i(12 * S)];
    expect(tempoAttivo(eventi)).toBe(5 * S);
  });

  it('accetta eventi in ordine sparso', () => {
    expect(tempoAttivo([i(40 * S), i(0), i(10 * S)])).toBe(40 * S);
  });

  it('una sola interazione vale zero', () => {
    expect(tempoAttivo([i(5)])).toBe(0);
    expect(tempoAttivo([])).toBe(0);
  });

  it('si può accumulare un evento alla volta', () => {
    let s = STATO_TEMPO_INIZIALE;
    for (const e of [i(0), i(30 * S), i(45 * S)]) s = accumulaTempo(s, e);
    expect(s.activeMs).toBe(45 * S);
  });
});

describe('minuti e ore (PROG-1)', () => {
  const ora = (s: string): number => new Date(s).getTime();
  const NOW = ora('2026-12-23T18:00:00'); // mercoledì
  const sessioni = [
    { startedAt: ora('2026-12-23T09:00:00'), activeMs: 12 * MIN },
    { startedAt: ora('2026-12-23T17:00:00'), activeMs: 6 * MIN + 59 * S },
    { startedAt: ora('2026-12-22T23:50:00'), activeMs: 4 * MIN }, // martedì, finita dopo mezzanotte
    { startedAt: ora('2026-12-21T10:00:00'), activeMs: 20 * MIN }, // lunedì
    { startedAt: ora('2026-12-20T10:00:00'), activeMs: 30 * MIN }, // domenica scorsa
  ];

  it('arrotonda i minuti per difetto', () => {
    expect(inMinuti(59 * S)).toBe(0);
    expect(inMinuti(6 * MIN + 59 * S)).toBe(6);
  });

  it('conta i minuti di oggi', () => {
    expect(inMinuti(msOggi(sessioni, NOW))).toBe(18);
  });

  it('attribuisce una sessione al giorno in cui è iniziata', () => {
    expect(inMinuti(msOggi(sessioni, ora('2026-12-22T12:00:00')))).toBe(4);
  });

  it('conta la settimana da lunedì', () => {
    expect(inMinuti(msSettimana(sessioni, NOW))).toBe(42);
  });

  it('somma le ore totali verso le 50', () => {
    expect(oreTotali([{ startedAt: 0, activeMs: 90 * MIN }])).toBe(1.5);
  });

  it('segna i giorni con almeno 5 minuti (Q6)', () => {
    const settimana = settimanaDiPratica(sessioni, NOW);
    expect(settimana.map((g) => g.praticato)).toEqual([
      true,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(settimana.map((g) => g.minuti).slice(0, 3)).toEqual([20, 4, 18]);
    expect(settimana.find((g) => g.oggi)?.giorno).toBe('2026-12-23');
  });
});
