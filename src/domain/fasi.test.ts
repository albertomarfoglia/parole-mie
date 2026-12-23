import { describe, expect, it } from 'vitest';
import {
  approvaCognitivi,
  eCognitivo,
  eserciziFinoAllaFase,
  prossimaTappa,
  sbloccaFase,
} from './fasi';

describe('fasi del programma (PATH-3, §7.3)', () => {
  it('ogni fase aggiunge i suoi esercizi a quelli delle fasi prima', () => {
    expect(eserciziFinoAllaFase(1, false)).toEqual(['ASC', 'NOM']);
    expect(eserciziFinoAllaFase(2, false)).toEqual(['ASC', 'NOM', 'LEG', 'SCR', 'SIL']);
    expect(eserciziFinoAllaFase(3, false)).toContain('FRA');
  });

  it('gli esercizi cognitivi compaiono solo con il parere del professionista (COG-5)', () => {
    expect(eserciziFinoAllaFase(2, false).some(eCognitivo)).toBe(false);
    expect(eserciziFinoAllaFase(2, true)).toEqual(expect.arrayContaining(['COG-SEQ', 'COG-ORD']));
  });

  it('dice quante parole mancano alla prossima tappa', () => {
    expect(prossimaTappa(1, 14)).toEqual({ fase: 2, soglia: 20, mancano: 6, pronta: false });
    expect(prossimaTappa(1, 25)).toEqual({ fase: 2, soglia: 20, mancano: 0, pronta: true });
    expect(prossimaTappa(2, 10)).toMatchObject({ fase: 3, soglia: 40, mancano: 30 });
  });

  it('la fase 4 si sblocca solo su decisione, e dopo non c’è altro', () => {
    expect(prossimaTappa(3, 100)).toEqual({ fase: 4, pronta: false });
    expect(prossimaTappa(4, 100)).toBeUndefined();
  });

  it('lo sblocco aggiunge gli esercizi nuovi e lascia spenti quelli spenti a mano', () => {
    const r = sbloccaFase({ phase: 1, enabledExercises: ['NOM'], cogApproved: false }, 2);
    expect(r).toEqual({ phase: 2, enabledExercises: ['NOM', 'LEG', 'SCR', 'SIL'] });
  });

  it('con il parere già confermato, lo sblocco porta anche gli esercizi cognitivi', () => {
    const r = sbloccaFase({ phase: 1, enabledExercises: ['ASC', 'NOM'], cogApproved: true }, 2);
    expect(r.enabledExercises).toEqual(expect.arrayContaining(['COG-SEQ', 'COG-ORD']));
  });

  it('non torna mai a una fase precedente', () => {
    const r = sbloccaFase({ phase: 3, enabledExercises: ['ASC'], cogApproved: false }, 2);
    expect(r).toEqual({ phase: 3, enabledExercises: ['ASC'] });
  });

  it('confermare il parere aggiunge i cognitivi delle fasi già sbloccate', () => {
    expect(approvaCognitivi({ phase: 1, enabledExercises: ['ASC', 'NOM'] })).toEqual({
      cogApproved: true,
      enabledExercises: ['ASC', 'NOM'],
    });
    expect(approvaCognitivi({ phase: 2, enabledExercises: ['ASC'] }).enabledExercises).toEqual([
      'ASC',
      'COG-SEQ',
      'COG-ORD',
    ]);
  });
});
