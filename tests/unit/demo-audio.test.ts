import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAROLE_DEMO } from '../../src/demo/parole';
import { chiaveAudioPasso, SEQUENZE_DEMO } from '../../src/demo/sequenze';

describe('audio delle parole e delle sequenze di prova', () => {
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
    for (const q of SEQUENZE_DEMO) {
      q.passi.forEach((p, i) => (attesi[chiaveAudioPasso(q.chiave, i)] = p.etichetta));
    }
    expect(indice.testi).toEqual(attesi);
  });
});
