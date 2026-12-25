import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  chiaveAudioBattuta,
  chiaveAudioFrase,
  DIALOGHI_DEMO,
  FRASI_DEMO,
} from '../../src/demo/frasi';
import { chiaveAudioSillaba, PAROLE_DEMO } from '../../src/demo/parole';
import { chiaveAudioPasso, SEQUENZE_DEMO } from '../../src/demo/sequenze';

describe('audio delle parole, sequenze, frasi e dialoghi di prova', () => {
  it('generati con i testi attuali (altrimenti: npm run audio:genera)', () => {
    const indice = JSON.parse(
      readFileSync(resolve(import.meta.dirname, '../../src/demo/audio/indice.json'), 'utf8'),
    ) as { testi: Record<string, string> };
    const attesi = Object.fromEntries(
      PAROLE_DEMO.flatMap((p) => [
        [`${p.chiave}-parola`, p.testo],
        [`${p.chiave}-sillaba`, p.sillabe[0]],
      ]),
    );
    // Le sillabe dopo la prima, un file ciascuna (decisione J7).
    for (const p of PAROLE_DEMO) {
      for (const s of p.sillabe.slice(1)) attesi[chiaveAudioSillaba(s)] = s.toLowerCase();
    }
    for (const q of SEQUENZE_DEMO) {
      q.passi.forEach((p, i) => (attesi[chiaveAudioPasso(q.chiave, i)] = p.etichetta));
    }
    for (const f of FRASI_DEMO) attesi[chiaveAudioFrase(f.chiave)] = f.testo;
    for (const d of DIALOGHI_DEMO) {
      d.battute.forEach((b, i) => (attesi[chiaveAudioBattuta(d.chiave, i)] = b.testo));
    }
    expect(indice.testi).toEqual(attesi);
  });
});
