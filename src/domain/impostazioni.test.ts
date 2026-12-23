import { describe, expect, it } from 'vitest';
import { completaImpostazioni, impostazioniPredefinite, pinImpostato } from './impostazioni';

describe('impostazioni', () => {
  it('partono dalla fase 1 con Ascolta e scegli e Dillo tu, ASR spento', () => {
    const s = impostazioniPredefinite();
    expect(s.enabledExercises).toEqual(['ASC', 'NOM']);
    expect(s).toMatchObject({
      phase: 1,
      dailyGoalMin: 15,
      sessionSize: 10,
      defaultHintMode: 'prova',
      asrEnabled: false,
    });
  });

  it('al primo avvio il PIN non è impostato', () => {
    expect(pinImpostato(impostazioniPredefinite())).toBe(false);
    expect(pinImpostato({ pinHash: 'abc' })).toBe(true);
  });

  it('completa i campi mancanti senza toccare quelli salvati', () => {
    const s = completaImpostazioni({ dailyGoalMin: 20, patientName: 'Prova' });
    expect(s.dailyGoalMin).toBe(20);
    expect(s.patientName).toBe('Prova');
    expect(s.sessionSize).toBe(10);
    expect(completaImpostazioni(undefined)).toEqual(impostazioniPredefinite());
  });

  it('restituisce ogni volta un oggetto nuovo', () => {
    const a = impostazioniPredefinite();
    a.enabledExercises.push('LEG');
    expect(impostazioniPredefinite().enabledExercises).toEqual(['ASC', 'NOM']);
  });
});
