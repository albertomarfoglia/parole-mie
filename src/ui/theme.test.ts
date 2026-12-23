import { describe, expect, it } from 'vitest';
import { colori, coppieIcona, coppieTesto, contrasto, eRosso, misure, variabiliCss } from './theme';

describe('tema', () => {
  it.each(coppieTesto)('testo %s su %s ha contrasto ≥ 4,5:1 (A11Y-4, D1)', (testo, sfondo) => {
    expect(contrasto(colori[testo], colori[sfondo])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(coppieIcona)('icona %s su %s ha contrasto ≥ 3:1 (A11Y-4, D1)', (icona, sfondo) => {
    expect(contrasto(colori[icona], colori[sfondo])).toBeGreaterThanOrEqual(3);
  });

  it('non contiene rossi (§8, criterio §13)', () => {
    const rossi = Object.entries(colori).filter(([, valore]) => eRosso(valore));
    expect(rossi).toEqual([]);
  });

  it('riconosce davvero un rosso', () => {
    expect(eRosso('#D32F2F')).toBe(true);
    expect(eRosso('#E91E63')).toBe(true);
    expect(eRosso(colori.aiuto)).toBe(false);
  });

  it('usa i colori fissati in CLAUDE.md', () => {
    expect(colori).toMatchObject({
      primario: '#0F7C6E',
      aiuto: '#E8901F',
      ascolto: '#3E7BC4',
      cognitivo: '#7A4FB0',
      sfondo: '#F3F5F7',
      testo: '#1B2430',
    });
  });

  it('rispetta le misure minime A11Y-2 e A11Y-3', () => {
    expect(parseInt(misure.bersaglioMin)).toBeGreaterThanOrEqual(72);
    expect(parseInt(misure.spazioMin)).toBeGreaterThanOrEqual(24);
    expect(parseInt(misure.testoEtichetta)).toBeGreaterThanOrEqual(28);
    expect(parseInt(misure.testoParola)).toBeGreaterThanOrEqual(48);
  });

  it('genera le variabili CSS', () => {
    expect(variabiliCss()).toMatchObject({
      '--colore-primario': '#0F7C6E',
      '--colore-ascolto-forte': '#356BAD',
      '--misura-bersaglio-min': '72px',
    });
  });

  it('calcola il contrasto come WCAG', () => {
    expect(contrasto('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrasto('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
});
