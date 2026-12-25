import { describe, expect, it } from 'vitest';
import {
  COPIE,
  esitoScrivi,
  inizioScrivi,
  passoScrivi,
  righeTastiera,
  type StatoScrivi,
} from './scrivi';

const scrivi = (stato: StatoScrivi, testo: string, tasti: string): StatoScrivi =>
  [...tasti].reduce((s, t) => passoScrivi(s, testo, t), stato);

describe('Scrivi (EX-SCR, CART)', () => {
  it('3 copie, poi a memoria, poi fine', () => {
    let s = inizioScrivi('pane');
    for (let i = 0; i < COPIE; i++) {
      expect(s.fase).toBe('copia');
      s = scrivi(s, 'pane', 'pane');
    }
    expect(s).toMatchObject({ fase: 'memoria', copie: 3, scritte: 0 });
    s = scrivi(s, 'pane', 'PANE');
    expect(s.fase).toBe('fine');
    expect(esitoScrivi(s)).toEqual({ result: 'said', hintsUsed: 0 });
  });

  it('una lettera sbagliata non entra e il tasto giusto si illumina (H3)', () => {
    const s = passoScrivi(inizioScrivi('pane'), 'pane', 'B');
    expect(s).toMatchObject({ scritte: 0, suggerito: 'P', aiuti: 0 });
    expect(passoScrivi(s, 'pane', 'P')).not.toHaveProperty('suggerito');
  });

  it('nella copia gli errori non contano, a memoria sì', () => {
    let s = scrivi(inizioScrivi('sole'), 'sole', 'xsolexsolesole');
    expect(s).toMatchObject({ fase: 'memoria', aiuti: 0 });
    s = scrivi(s, 'sole', 'saxole');
    expect(esitoScrivi(s)).toEqual({ result: 'again', hintsUsed: 2 });
  });

  it('le lettere accentate devono essere quelle giuste', () => {
    const s = passoScrivi(scrivi(inizioScrivi('caffè'), 'caffè', 'caff'), 'caffè', 'E');
    expect(s.suggerito).toBe('È');
  });

  it('spazi e apostrofi si scrivono da soli', () => {
    const s = scrivi(inizioScrivi("l'acqua"), "l'acqua", 'L');
    expect(s.scritte).toBe(2);
    expect(scrivi(inizioScrivi('zia Rosa'), 'zia Rosa', 'ZIAROSA').copie).toBe(1);
  });

  it('tastiera: QWERTY in orizzontale, alfabetica a 7 per riga in verticale', () => {
    const o = righeTastiera('pane', 'orizzontale');
    expect(o[0]?.join('')).toBe('QWERTYUIOP');
    expect(o[2]).toEqual(['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'È']);
    const v = righeTastiera('pane', 'verticale');
    expect(v[0]).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(v.every((r) => r.length <= 7)).toBe(true);
  });

  it('smartphone: lettere della parola e qualcuna in più, 3 per riga (L2)', () => {
    const t = righeTastiera('caffè', 'telefono');
    const tasti = t.flat();
    expect(tasti).toHaveLength(9);
    expect(t.every((r) => r.length === 3)).toBe(true);
    for (const c of ['C', 'A', 'F', 'È']) expect(tasti).toContain(c);
    expect(new Set(tasti).size).toBe(tasti.length);
    expect(tasti).toEqual([...tasti].sort((a, b) => a.localeCompare(b, 'it')));
    expect(righeTastiera('caffè', 'telefono')).toEqual(t);
  });

  it('smartphone: parole con molte lettere diverse hanno più righe, mai meno di 2 in più', () => {
    const t = righeTastiera('televisore', 'telefono');
    const tasti = t.flat();
    for (const c of 'TELVISOR') expect(tasti).toContain(c);
    expect(tasti).toHaveLength(12);
    expect(righeTastiera("l'acqua", 'telefono').flat()).not.toContain("'");
  });

  it('le altre lettere accentate compaiono solo se servono', () => {
    expect(righeTastiera('papà', 'orizzontale').flat()).toContain('À');
    expect(righeTastiera('pane', 'orizzontale').flat()).not.toContain('À');
  });
});
