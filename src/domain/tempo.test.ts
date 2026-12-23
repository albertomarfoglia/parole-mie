import { describe, expect, it } from 'vitest';
import {
  aggiungiGiorni,
  giorniDellaSettimana,
  giornoLocale,
  inizioGiorno,
  inizioSettimana,
} from './tempo';

const ora = (s: string): number => new Date(s).getTime();

describe('tempo', () => {
  it('usa il fuso di Roma nei test', () => {
    expect(new Date(ora('2026-07-01T12:00:00Z')).getHours()).toBe(14);
  });

  it('dà il giorno locale, anche poco dopo mezzanotte', () => {
    expect(giornoLocale(ora('2026-12-23T10:00:00'))).toBe('2026-12-23');
    expect(giornoLocale(ora('2026-12-23T23:30:00Z'))).toBe('2026-12-24');
  });

  it('trova la mezzanotte locale', () => {
    expect(inizioGiorno(ora('2026-12-23T17:45:12'))).toBe(ora('2026-12-23T00:00:00'));
  });

  it('aggiunge giorni di calendario attraverso il cambio dell’ora legale', () => {
    // 29 marzo 2026: in Italia si passa all'ora legale.
    const prima = ora('2026-03-28T00:00:00');
    expect(giornoLocale(aggiungiGiorni(prima, 1))).toBe('2026-03-29');
    expect(giornoLocale(aggiungiGiorni(prima, 2))).toBe('2026-03-30');
    expect(new Date(aggiungiGiorni(prima, 2)).getHours()).toBe(0);
  });

  it('inizia la settimana di lunedì', () => {
    // 23/12/2026 è mercoledì.
    expect(inizioSettimana(ora('2026-12-23T09:00:00'))).toBe(ora('2026-12-21T00:00:00'));
    // Domenica appartiene alla settimana iniziata il lunedì precedente.
    expect(inizioSettimana(ora('2026-12-27T20:00:00'))).toBe(ora('2026-12-21T00:00:00'));
  });

  it('elenca i giorni della settimana anche a cavallo di due mesi', () => {
    expect(giorniDellaSettimana(ora('2026-12-31T12:00:00'))).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });
});
