import { describe, expect, it } from 'vitest';
import { riepilogoSessione, servonoMenoAiuti } from './riepilogo';
import type { Attempt } from './types';

const ORA = new Date('2027-01-14T18:00:00').getTime(); // giovedì
const GIORNO = 86_400_000;
const MIN = 60_000;

type T = Pick<Attempt, 'exercise' | 'at' | 'hintsUsed'>;
const nom = (at: number, hintsUsed: Attempt['hintsUsed']): T => ({
  exercise: 'NOM',
  at,
  hintsUsed,
});

describe('riepilogo della sessione (FB-4, FB-5)', () => {
  const base = {
    tentativiSessione: [],
    msOggiPrima: 0,
    msSessione: 0,
    traguardoMinuti: 15,
    conquistate: [],
    tentativiRecenti: [],
    now: ORA,
  };

  it('minuti di oggi, sessione compresa, arrotondati per difetto (F4)', () => {
    expect(
      riepilogoSessione({ ...base, msOggiPrima: 5 * MIN, msSessione: 9.9 * MIN }).minutiOggi,
    ).toBe(14);
  });

  it('parole diverse dette senza aiuto in Dillo tu', () => {
    const r = riepilogoSessione({
      ...base,
      tentativiSessione: [
        { wordId: 'a', exercise: 'NOM', result: 'said', hintsUsed: 0 },
        { wordId: 'a', exercise: 'NOM', result: 'said', hintsUsed: 0 },
        { wordId: 'b', exercise: 'NOM', result: 'said', hintsUsed: 1 },
        { wordId: 'c', exercise: 'ASC', result: 'said', hintsUsed: 0 },
        { wordId: 'd', exercise: 'NOM', result: 'again', hintsUsed: 0 },
        { wordId: 'e', exercise: 'NOM', result: 'said', hintsUsed: 0 },
      ],
    });
    expect(r.paroleDetteDaSola).toBe(2);
  });

  it('traguardo raggiunto solo se superato in questa sessione', () => {
    const r = (prima: number, sessione: number) =>
      riepilogoSessione({ ...base, msOggiPrima: prima * MIN, msSessione: sessione * MIN })
        .traguardoRaggiunto;
    expect(r(10, 5)).toBe(true);
    expect(r(10, 4)).toBe(false);
    expect(r(15, 5)).toBe(false);
    expect(r(0, 20)).toBe(true);
  });

  it('le conquiste non si ripetono', () => {
    expect(riepilogoSessione({ ...base, conquistate: ['a', 'a', 'b'] }).conquistate).toEqual([
      'a',
      'b',
    ]);
  });
});

describe('«ti servono meno aiuti della settimana scorsa» (F6)', () => {
  const scorsa = (h: Attempt['hintsUsed']) => nom(ORA - 7 * GIORNO, h);
  const questa = (h: Attempt['hintsUsed']) => nom(ORA - GIORNO, h);

  it('sì se la media scende, con almeno 5 tentativi per settimana', () => {
    expect(servonoMenoAiuti([...Array(5).fill(scorsa(2)), ...Array(5).fill(questa(1))], ORA)).toBe(
      true,
    );
  });

  it('no se resta uguale o sale', () => {
    expect(servonoMenoAiuti([...Array(5).fill(scorsa(1)), ...Array(5).fill(questa(1))], ORA)).toBe(
      false,
    );
    expect(servonoMenoAiuti([...Array(5).fill(scorsa(0)), ...Array(5).fill(questa(1))], ORA)).toBe(
      false,
    );
  });

  it('no con meno di 5 tentativi in una delle due settimane', () => {
    expect(servonoMenoAiuti([...Array(4).fill(scorsa(3)), ...Array(9).fill(questa(0))], ORA)).toBe(
      false,
    );
    expect(servonoMenoAiuti([...Array(9).fill(scorsa(3)), ...Array(4).fill(questa(0))], ORA)).toBe(
      false,
    );
  });

  it('le settimane vanno da lunedì a domenica e contano solo Dillo tu', () => {
    const lunedi = new Date('2027-01-11T00:00:00').getTime();
    const asc = { exercise: 'ASC' as const, at: ORA - GIORNO, hintsUsed: 0 as const };
    const tentativi = [
      ...Array(5).fill(nom(lunedi - 1, 3)), // domenica scorsa
      ...Array(5).fill(nom(lunedi, 1)), // lunedì
      ...Array(5).fill(asc),
    ];
    expect(servonoMenoAiuti(tentativi, ORA)).toBe(true);
    expect(servonoMenoAiuti(tentativi.slice(0, 5).concat(Array(5).fill(asc)), ORA)).toBe(false);
  });
});
