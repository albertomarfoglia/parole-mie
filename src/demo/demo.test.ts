import { describe, expect, it } from 'vitest';
import { sillaba, sillabeCoerenti } from '../domain/sillabe';
import { testi } from '../i18n/it';
import { audioDi, svgDi } from './file';
import { PAROLE_DEMO } from './parole';

describe('pacchetto dimostrativo', () => {
  it('80 parole, soprattutto di casa e di cibo, con chiavi diverse', () => {
    expect(PAROLE_DEMO).toHaveLength(80);
    expect(new Set(PAROLE_DEMO.map((p) => p.chiave)).size).toBe(80);
    const perTema = testi.caregiver.temi.iniziali.map(
      (_, tema) => PAROLE_DEMO.filter((p) => p.tema === tema).length,
    );
    expect(perTema).toEqual([12, 28, 28, 12]);
  });

  it.each(PAROLE_DEMO.map((p) => [p.testo, p]))('«%s»: sillabe, immagine e audio', async (_, p) => {
    expect(sillabeCoerenti(p.testo, p.sillabe)).toBe(true);
    expect(p.sillabe).toEqual(sillaba(p.testo));
    const svg = await svgDi(p);
    expect(svg).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
    // Nessuna risorsa esterna dentro gli SVG (PRIV-1).
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect((await audioDi(p, 'parola')).size).toBeGreaterThan(1000);
    expect((await audioDi(p, 'sillaba')).size).toBeGreaterThan(1000);
  });
});
