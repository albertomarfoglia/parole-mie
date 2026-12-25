import { describe, expect, it } from 'vitest';
import {
  adatteAlLivello,
  aiutiVisibili,
  inizioDilloTu,
  passoDilloTu,
  puoiChiedereAiuto,
  sillabaIniziale,
  type AzioneDilloTu,
  type StatoDilloTu,
} from './dilloTu';

function esegui(stato: StatoDilloTu, azioni: AzioneDilloTu[], aiutiAttivi = true): StatoDilloTu {
  return azioni.reduce((s, a) => passoDilloTu(s, a, aiutiAttivi), stato);
}

describe('Dillo tu · «Prova tu» (aiuti crescenti)', () => {
  it('parte dalla sola foto', () => {
    expect(inizioDilloTu('prova')).toEqual({ modalita: 'prova', aiuti: 0 });
  });

  it('detta senza aiuti', () => {
    expect(esegui(inizioDilloTu('prova'), ['detta']).esito).toEqual({
      result: 'said',
      hintsUsed: 0,
    });
  });

  it('gli aiuti arrivano in ordine e si fermano al 3 (NAME-2)', () => {
    const s = esegui(inizioDilloTu('prova'), ['aiuto', 'aiuto', 'aiuto', 'aiuto']);
    expect(s.aiuti).toBe(3);
    expect(puoiChiedereAiuto(s, true)).toBe(false);
    expect(passoDilloTu(s, 'detta').esito).toEqual({ result: 'said', hintsUsed: 3 });
  });

  it('«Ancora» chiude con gli aiuti usati fin lì', () => {
    expect(esegui(inizioDilloTu('prova'), ['aiuto', 'ancora']).esito).toEqual({
      result: 'again',
      hintsUsed: 1,
    });
  });

  it('con gli aiuti disattivati «Aiuto» non fa nulla', () => {
    const s = esegui(inizioDilloTu('prova'), ['aiuto'], false);
    expect(s.aiuti).toBe(0);
    expect(puoiChiedereAiuto(s, false)).toBe(false);
  });

  it('dopo l’esito nessuna azione cambia più lo stato', () => {
    const chiuso = esegui(inizioDilloTu('prova'), ['detta']);
    expect(esegui(chiuso, ['aiuto', 'ancora', 'detta'])).toEqual(chiuso);
  });
});

describe('Dillo tu · «Facile» (aiuti decrescenti, E1)', () => {
  it('parte dal modello', () => {
    const s = inizioDilloTu('facile');
    expect(s.aiuti).toBe(3);
    expect(puoiChiedereAiuto(s, true)).toBe(false);
  });

  it('modello → sillaba iniziale → sola foto; detta con la sola foto vale 0 aiuti', () => {
    const s1 = passoDilloTu(inizioDilloTu('facile'), 'detta');
    expect(s1).toMatchObject({ aiuti: 1, dettaCon: 3 });
    expect(s1.esito).toBeUndefined();
    const s2 = passoDilloTu(s1, 'detta');
    expect(s2).toMatchObject({ aiuti: 0, dettaCon: 1 });
    expect(passoDilloTu(s2, 'detta').esito).toEqual({ result: 'said', hintsUsed: 0 });
  });

  it('«Ancora» subito sul modello: non detta, aiuto 3', () => {
    expect(passoDilloTu(inizioDilloTu('facile'), 'ancora').esito).toEqual({
      result: 'again',
      hintsUsed: 3,
    });
  });

  it('«Ancora» dopo averla detta: conta l’aiuto più debole con cui l’ha detta', () => {
    expect(esegui(inizioDilloTu('facile'), ['detta', 'ancora']).esito).toEqual({
      result: 'said',
      hintsUsed: 3,
    });
    expect(esegui(inizioDilloTu('facile'), ['detta', 'detta', 'ancora']).esito).toEqual({
      result: 'said',
      hintsUsed: 1,
    });
  });
});

describe('Dillo tu · chiusura della sessione (FB-5, N1)', () => {
  it('in «Facile» parte dal modello e il primo «Detta!» chiude con il successo', () => {
    const s = inizioDilloTu('facile', true);
    expect(s.aiuti).toBe(3);
    expect(passoDilloTu(s, 'detta').esito).toEqual({ result: 'said', hintsUsed: 3 });
  });

  it('«Ancora» resta com’è: non detta, aiuto 3', () => {
    expect(passoDilloTu(inizioDilloTu('facile', true), 'ancora').esito).toEqual({
      result: 'again',
      hintsUsed: 3,
    });
  });

  it('in «Prova tu» non cambia nulla', () => {
    const s = esegui(inizioDilloTu('prova', true), ['aiuto', 'detta']);
    expect(s.esito).toEqual({ result: 'said', hintsUsed: 1 });
  });
});

describe('Dillo tu · aiuti e livelli', () => {
  it('gli aiuti visibili sono cumulativi', () => {
    expect(aiutiVisibili(0)).toEqual({ sillaba: false, parolaScritta: false, modello: false });
    expect(aiutiVisibili(1)).toEqual({ sillaba: true, parolaScritta: false, modello: false });
    expect(aiutiVisibili(2)).toEqual({ sillaba: true, parolaScritta: true, modello: false });
    expect(aiutiVisibili(3)).toEqual({ sillaba: true, parolaScritta: true, modello: true });
  });

  it('la sillaba iniziale è maiuscola con i puntini', () => {
    expect(sillabaIniziale({ text: 'caffè', syllables: ['caf', 'fè'] })).toBe('CAF…');
    expect(sillabaIniziale({ text: 'Lucia', syllables: [] })).toBe('LU…');
  });

  it('il livello limita la lunghezza delle parole (E2)', () => {
    const parole = [
      { id: 'a', syllables: ['pa', 'ne'] },
      { id: 'b', syllables: ['ta', 'vo', 'lo'] },
      { id: 'c', syllables: ['te', 'le', 'fo', 'no'] },
      { id: 'd', syllables: ['re'] },
    ];
    expect(adatteAlLivello(parole, 1).map((p) => p.id)).toEqual(['a', 'd']);
    expect(adatteAlLivello(parole, 2).map((p) => p.id)).toEqual(['a', 'b', 'd']);
    expect(adatteAlLivello(parole, 3)).toHaveLength(4);
  });
});
