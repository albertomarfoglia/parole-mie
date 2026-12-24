import { describe, expect, it } from 'vitest';
import {
  aggiungiGiornoSenzaAiuto,
  eConquistata,
  eDettaSenzaAiuto,
  eNuovaConquista,
  giorniSenzaAiuto,
} from './conquista';
import type { Attempt } from './types';

const ora = (s: string): number => new Date(s).getTime();
type T = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;
const detta = (quando: string, over: Partial<T> = {}): T => ({
  exercise: 'NOM',
  result: 'said',
  hintsUsed: 0,
  at: ora(quando),
  ...over,
});

describe('parola conquistata (PROG-2, Q4)', () => {
  it('conta solo Dillo tu, detta, senza aiuti', () => {
    expect(eDettaSenzaAiuto(detta('2026-12-21T10:00'))).toBe(true);
    expect(eDettaSenzaAiuto(detta('2026-12-21T10:00', { hintsUsed: 1 }))).toBe(false);
    expect(eDettaSenzaAiuto(detta('2026-12-21T10:00', { result: 'again' }))).toBe(false);
    expect(eDettaSenzaAiuto(detta('2026-12-21T10:00', { exercise: 'ASC' }))).toBe(false);
  });

  it('conta i giorni distinti, non i tentativi', () => {
    const t = [
      detta('2026-12-21T09:00'),
      detta('2026-12-21T18:00'),
      detta('2026-12-22T10:00'),
      detta('2026-12-22T11:00', { hintsUsed: 2 }),
    ];
    expect(giorniSenzaAiuto(t)).toEqual(['2026-12-21', '2026-12-22']);
    expect(eConquistata(giorniSenzaAiuto(t))).toBe(false);
  });

  it('a 3 giorni diversi la parola è conquistata', () => {
    const t = [detta('2026-12-23T10:00'), detta('2026-12-21T10:00'), detta('2026-12-22T10:00')];
    expect(giorniSenzaAiuto(t)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
    expect(eConquistata(giorniSenzaAiuto(t))).toBe(true);
  });

  it('usa il giorno locale: 23:30 e 00:30 sono due giorni', () => {
    expect(giorniSenzaAiuto([detta('2026-12-21T23:30'), detta('2026-12-22T00:30')])).toHaveLength(
      2,
    );
  });

  it('aggiunge un giorno senza duplicati e senza toccare l’originale', () => {
    const prima = ['2026-12-21'];
    expect(aggiungiGiornoSenzaAiuto(prima, detta('2026-12-21T20:00'))).toEqual(['2026-12-21']);
    expect(aggiungiGiornoSenzaAiuto(prima, detta('2026-12-22T08:00'))).toEqual([
      '2026-12-21',
      '2026-12-22',
    ]);
    expect(aggiungiGiornoSenzaAiuto(prima, detta('2026-12-22T08:00', { hintsUsed: 1 }))).toEqual([
      '2026-12-21',
    ]);
    expect(prima).toEqual(['2026-12-21']);
  });

  it('riconosce il momento della conquista, una volta sola', () => {
    const due = ['2026-12-21', '2026-12-22'];
    const tre = [...due, '2026-12-23'];
    expect(eNuovaConquista(due, tre)).toBe(true);
    expect(eNuovaConquista(tre, [...tre, '2026-12-24'])).toBe(false);
    expect(eNuovaConquista(due, due)).toBe(false);
  });
});

describe('denominazione dei verbi (EX-AZI, decisione I2)', () => {
  it('«Azioni» senza aiuti conta per la conquista come «Dillo tu»', () => {
    expect(eDettaSenzaAiuto(detta('2026-12-21T10:00', { exercise: 'AZI' }))).toBe(true);
    expect(
      giorniSenzaAiuto([
        detta('2026-12-21T10:00', { exercise: 'AZI' }),
        detta('2026-12-22T10:00'),
        detta('2026-12-23T10:00', { exercise: 'FRA' }),
      ]),
    ).toEqual(['2026-12-21', '2026-12-22']);
  });
});
