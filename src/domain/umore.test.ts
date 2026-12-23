import { describe, expect, it } from 'vitest';
import { andamentoUmore, umoreBassoDaSegnalare } from './umore';

const ms = (d: string, ore = 10): number =>
  new Date(`${d}T${String(ore).padStart(2, '0')}:00:00`).getTime();
const s = (d: string, mood?: 1 | 2 | 3, ore = 10) =>
  mood === undefined ? { startedAt: ms(d, ore) } : { startedAt: ms(d, ore), mood };

describe('umore (FB-8, decisione H8)', () => {
  it('segnala la faccina più triste in 3 giorni diversi negli ultimi 7', () => {
    const sessioni = [s('2026-12-18', 1), s('2026-12-20', 1), s('2026-12-23', 1)];
    expect(umoreBassoDaSegnalare(sessioni, ms('2026-12-23', 20))).toBe(true);
  });

  it('più sessioni tristi nello stesso giorno contano come un giorno', () => {
    const sessioni = [s('2026-12-23', 1, 9), s('2026-12-23', 1, 12), s('2026-12-23', 1, 18)];
    expect(umoreBassoDaSegnalare(sessioni, ms('2026-12-23', 20))).toBe(false);
  });

  it('i giorni più vecchi di una settimana non contano', () => {
    const sessioni = [s('2026-12-10', 1), s('2026-12-20', 1), s('2026-12-23', 1)];
    expect(umoreBassoDaSegnalare(sessioni, ms('2026-12-23', 20))).toBe(false);
  });

  it('l’andamento ha una media per giorno, saltando le sessioni senza faccina', () => {
    expect(
      andamentoUmore([
        s('2026-12-22', 3, 9),
        s('2026-12-21', 2),
        s('2026-12-22', 2, 18),
        s('2026-12-23'),
      ]),
    ).toEqual([
      { giorno: '2026-12-21', media: 2 },
      { giorno: '2026-12-22', media: 2.5 },
    ]);
  });
});
