import { describe, expect, it } from 'vitest';
import { obiettivoAppenaRaggiunto, statoSerie } from './serie';

const giorno = (d: string, ore = 10): number =>
  new Date(`${d}T${String(ore).padStart(2, '0')}:00:00`).getTime();
const sessione = (d: string, minuti = 10) => ({ startedAt: giorno(d), activeMs: minuti * 60_000 });

// 2026-12-21 è un lunedì.
describe('serie clemente (FB-6, PROG-3)', () => {
  it('conta i giorni di pratica della settimana, da lunedì', () => {
    const s = statoSerie(
      [sessione('2026-12-21'), sessione('2026-12-22'), sessione('2026-12-20')],
      giorno('2026-12-23'),
    );
    expect(s).toEqual({ giorniSettimana: 2, obiettivoRaggiunto: false, settimaneRiuscite: 0 });
  });

  it('un giorno con meno di 5 minuti non conta, ma non toglie nulla', () => {
    const s = statoSerie([sessione('2026-12-21', 3), sessione('2026-12-22')], giorno('2026-12-23'));
    expect(s.giorniSettimana).toBe(1);
  });

  it('i minuti di più sessioni dello stesso giorno si sommano', () => {
    const s = statoSerie(
      [sessione('2026-12-21', 3), { startedAt: giorno('2026-12-21', 18), activeMs: 3 * 60_000 }],
      giorno('2026-12-23'),
    );
    expect(s.giorniSettimana).toBe(1);
  });

  it('4 giorni su 7 raggiungono l’obiettivo, anche non di fila', () => {
    const s = statoSerie(
      ['2026-12-21', '2026-12-23', '2026-12-25', '2026-12-27'].map((d) => sessione(d)),
      giorno('2026-12-27'),
    );
    expect(s).toEqual({ giorniSettimana: 4, obiettivoRaggiunto: true, settimaneRiuscite: 1 });
  });

  it('le settimane riuscite non si azzerano dopo una settimana vuota', () => {
    const vecchia = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'].map((d) =>
      sessione(d),
    );
    const s = statoSerie(vecchia, giorno('2026-12-23'));
    expect(s).toEqual({ giorniSettimana: 0, obiettivoRaggiunto: false, settimaneRiuscite: 1 });
  });

  it('riconosce la sessione che porta al quarto giorno (sorpresa, H7)', () => {
    const prima = ['2026-12-21', '2026-12-22', '2026-12-23'].map((d) => sessione(d));
    const dopo = [...prima, sessione('2026-12-24')];
    expect(obiettivoAppenaRaggiunto(prima, dopo, giorno('2026-12-24'))).toBe(true);
    expect(
      obiettivoAppenaRaggiunto(dopo, [...dopo, sessione('2026-12-25')], giorno('2026-12-25')),
    ).toBe(false);
  });
});
