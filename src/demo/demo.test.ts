import { describe, expect, it } from 'vitest';
import { sillaba, sillabeCoerenti } from '../domain/sillabe';
import { testi } from '../i18n/it';
import { audioDi, audioDiPasso, svgDi } from './file';
import { chiaveAudioBattuta, chiaveAudioFrase, DIALOGHI_DEMO, FRASI_DEMO } from './frasi';
import { PAROLE_DEMO } from './parole';
import { chiaveAudioPasso, SEQUENZE_DEMO } from './sequenze';

describe('pacchetto dimostrativo', () => {
  it('240 parole, soprattutto di casa e di cibo, con chiavi diverse', () => {
    expect(PAROLE_DEMO).toHaveLength(240);
    expect(new Set(PAROLE_DEMO.map((p) => p.chiave)).size).toBe(240);
    expect(PAROLE_DEMO.filter((p) => p.tipo === 'verb')).toHaveLength(30);
    expect(PAROLE_DEMO.filter((p) => p.tipo === 'name')).toHaveLength(12);
    const perTema = testi.caregiver.temi.iniziali.map(
      (_, tema) => PAROLE_DEMO.filter((p) => p.tema === tema).length,
    );
    expect(perTema).toEqual([29, 81, 69, 61]);
  });

  const tipoDi = (chiave: string) => PAROLE_DEMO.find((p) => p.chiave === chiave)?.tipo ?? 'noun';

  it('90 frasi, 28 dialoghi e 28 sequenze, con chiavi e testi diversi', () => {
    expect(new Set(FRASI_DEMO.map((f) => f.chiave)).size).toBe(90);
    expect(new Set(FRASI_DEMO.map((f) => f.testo)).size).toBe(90);
    expect(new Set(DIALOGHI_DEMO.map((d) => d.chiave)).size).toBe(28);
    expect(new Set(SEQUENZE_DEMO.map((q) => q.chiave)).size).toBe(28);
  });

  it('chi ha un mestiere fa solo le azioni del suo lavoro; gli altri sono familiari (N2)', () => {
    const famiglia = ['nonna', 'nonno', 'mamma', 'papa', 'nipote'];
    const delMestiere: Readonly<Record<string, readonly string[]>> = {
      poliziotto: ['guidare'],
      maestra: ['leggere', 'scrivere'],
      pittore: ['dipingere'],
      contadino: ['guidare'],
      dottore: [],
      infermiera: [],
      pompiere: [],
    };
    for (const f of FRASI_DEMO) {
      if (famiglia.includes(f.chi)) continue;
      expect(delMestiere[f.chi] ?? [], f.testo).toContain(f.azione);
    }
  });

  it.each(FRASI_DEMO.map((f) => [f.testo, f]))(
    'frase «%s»: persona, azione e oggetto del pacchetto, con audio (EX-FRA)',
    async (_, f) => {
      expect([tipoDi(f.chi), tipoDi(f.azione), tipoDi(f.cosa)]).toEqual(['name', 'verb', 'noun']);
      // Foto sbagliate senza dubbi (I3): 1–2 per parte, parole del pacchetto, mai persone.
      for (const sbagliate of [f.nonLoFa, f.nonCentra]) {
        expect(sbagliate.length).toBeGreaterThanOrEqual(1);
        expect(sbagliate.length).toBeLessThanOrEqual(2);
        for (const c of sbagliate) {
          expect(PAROLE_DEMO.some((p) => p.chiave === c)).toBe(true);
          expect(tipoDi(c)).toBe('noun');
          expect([f.chi, f.azione, f.cosa]).not.toContain(c);
        }
      }
      expect((await audioDiPasso(chiaveAudioFrase(f.chiave))).size).toBeGreaterThan(1000);
    },
  );

  it.each(DIALOGHI_DEMO.map((d) => [d.titolo, d]))(
    'dialogo «%s»: da 2 a 4 battute con audio, almeno una sua (EX-DIA)',
    async (_, d) => {
      expect(d.battute.length).toBeGreaterThanOrEqual(2);
      expect(d.battute.length).toBeLessThanOrEqual(4);
      expect(d.battute.some((b) => b.chi === 'lei')).toBe(true);
      expect(await svgDi(d)).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
      for (const i of d.battute.keys()) {
        expect((await audioDiPasso(chiaveAudioBattuta(d.chiave, i))).size).toBeGreaterThan(1000);
      }
    },
  );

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

  it.each(SEQUENZE_DEMO.map((q) => [q.titolo, q]))(
    'sequenza «%s»: 3–5 passi brevi, con immagine e audio (COG-ORD)',
    async (_, q) => {
      expect(q.passi.length).toBeGreaterThanOrEqual(3);
      expect(q.passi.length).toBeLessThanOrEqual(5);
      for (const [i, p] of q.passi.entries()) {
        expect(p.etichetta.split(/\s+/).length).toBeLessThanOrEqual(2);
        expect(await svgDi(p)).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
        expect((await audioDiPasso(chiaveAudioPasso(q.chiave, i))).size).toBeGreaterThan(1000);
      }
    },
  );
});
