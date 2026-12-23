import { describe, expect, it } from 'vitest';
import { sillaba, sillabeCoerenti } from '../domain/sillabe';
import { testi } from '../i18n/it';
import { audioDi, svgDi } from './file';
import { PAROLE_DEMO } from './parole';

describe('pacchetto dimostrativo', () => {
  it('48 parole, 12 per tema, con chiavi diverse', () => {
    expect(PAROLE_DEMO).toHaveLength(48);
    expect(new Set(PAROLE_DEMO.map((p) => p.chiave)).size).toBe(48);
    for (let tema = 0; tema < testi.caregiver.temi.iniziali.length; tema++) {
      expect(PAROLE_DEMO.filter((p) => p.tema === tema)).toHaveLength(12);
    }
  });

  it.each(PAROLE_DEMO.map((p) => [p.testo, p]))('«%s»: sillabe, immagine e audio', (_, p) => {
    expect(sillabeCoerenti(p.testo, p.sillabe)).toBe(true);
    expect(p.sillabe).toEqual(sillaba(p.testo));
    expect(svgDi(p)).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
    // Nessuna risorsa esterna dentro gli SVG (PRIV-1).
    expect(svgDi(p)).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(audioDi(p, 'parola').size).toBeGreaterThan(1000);
    expect(audioDi(p, 'sillaba').size).toBeGreaterThan(1000);
  });
});
