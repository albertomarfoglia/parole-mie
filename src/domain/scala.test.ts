import { describe, expect, it } from 'vitest';
import { gradiniAttivi, gradinoSuperato, statoScala } from './scala';
import type { Attempt, ExerciseCode } from './types';

const ora = (s: string): number => new Date(s).getTime();
type T = Pick<Attempt, 'exercise' | 'result' | 'hintsUsed' | 'at'>;
const t = (exercise: ExerciseCode, giorno: string, over: Partial<T> = {}): T => ({
  exercise,
  result: 'said',
  hintsUsed: 0,
  at: ora(`${giorno}T10:00:00`),
  ...over,
});

const M1: ExerciseCode[] = ['ASC', 'NOM'];
const TUTTI: ExerciseCode[] = ['ASC', 'LEG', 'NOM', 'SCR', 'FRA'];

describe('gradini attivi', () => {
  it('in M1 restano 1, 3 e 4', () => {
    expect(gradiniAttivi(M1)).toEqual([1, 3, 4]);
  });

  it('con tutti gli esercizi sono sei', () => {
    expect(gradiniAttivi(TUTTI)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('se la lettura è esclusa si salta il gradino 2', () => {
    expect(gradiniAttivi(['ASC', 'NOM', 'SCR'])).toEqual([1, 3, 4, 5]);
  });
});

describe('gradinoSuperato', () => {
  it('serve un esito positivo in 2 giorni diversi', () => {
    expect(gradinoSuperato(1, [t('ASC', '2026-12-21'), t('ASC', '2026-12-21')])).toBe(false);
    expect(gradinoSuperato(1, [t('ASC', '2026-12-21'), t('ASC', '2026-12-22')])).toBe(true);
  });

  it('per il gradino 3 bastano gli aiuti', () => {
    expect(
      gradinoSuperato(3, [
        t('NOM', '2026-12-21', { hintsUsed: 3 }),
        t('NOM', '2026-12-22', { hintsUsed: 1 }),
      ]),
    ).toBe(true);
  });

  it('«Ancora» non fa superare un gradino', () => {
    expect(
      gradinoSuperato(3, [
        t('NOM', '2026-12-21', { result: 'again' }),
        t('NOM', '2026-12-22', { result: 'again' }),
      ]),
    ).toBe(false);
  });

  it('il gradino 4 è la parola conquistata', () => {
    const due = [t('NOM', '2026-12-21'), t('NOM', '2026-12-22')];
    expect(gradinoSuperato(4, due)).toBe(false);
    expect(gradinoSuperato(4, [...due, t('NOM', '2026-12-23')])).toBe(true);
  });

  it('il gradino 6 si supera solo con Chi fa cosa: i dialoghi non hanno parole (I4)', () => {
    expect(gradinoSuperato(6, [t('FRA', '2026-12-21'), t('FRA', '2026-12-22')])).toBe(true);
    expect(gradinoSuperato(6, [t('FRA', '2026-12-21'), t('DIA', '2026-12-22')])).toBe(false);
  });

  it('per i verbi con un video «Azioni» vale come «Dillo tu» (I2)', () => {
    expect(gradinoSuperato(3, [t('AZI', '2026-12-21'), t('NOM', '2026-12-22')])).toBe(true);
  });
});

describe('statoScala (PATH-1)', () => {
  it('una parola nuova parte dal primo gradino attivo', () => {
    expect(statoScala([], M1)).toEqual({ gradino: 1, superati: [], completata: false });
  });

  it('dopo Ascolta e scegli passa a Dillo con aiuto, saltando Leggi', () => {
    const s = statoScala([t('ASC', '2026-12-21'), t('ASC', '2026-12-22')], M1);
    expect(s.gradino).toBe(3);
  });

  it('dicendo la parola sale anche senza aver fatto Ascolta e scegli', () => {
    const s = statoScala(
      [t('NOM', '2026-12-21', { hintsUsed: 2 }), t('NOM', '2026-12-22', { hintsUsed: 1 })],
      M1,
    );
    expect(s).toEqual({ gradino: 4, superati: [3], completata: false });
  });

  it('una parola conquistata in M1 ha completato la scala attiva', () => {
    const s = statoScala(
      [t('NOM', '2026-12-21'), t('NOM', '2026-12-22'), t('NOM', '2026-12-23')],
      M1,
    );
    expect(s).toEqual({ gradino: 4, superati: [3, 4], completata: true });
  });

  it('quando si attiva la scrittura, la parola conquistata passa al gradino 5', () => {
    const tentativi = [t('NOM', '2026-12-21'), t('NOM', '2026-12-22'), t('NOM', '2026-12-23')];
    expect(statoScala(tentativi, TUTTI).gradino).toBe(5);
  });

  it('senza esercizi attivi resta al gradino 1', () => {
    expect(statoScala([], [])).toEqual({ gradino: 1, superati: [], completata: false });
  });
});
