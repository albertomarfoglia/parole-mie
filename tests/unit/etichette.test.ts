import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { etichetteParlate, testi } from '../../src/i18n/it';

/** Stessa cartella di `CARTELLA_ETICHETTE` in src/audio/etichette.ts. */
const cartella = resolve(import.meta.dirname, '../../public/audio/ui');

describe('frasi parlate (A11Y-1)', () => {
  it('ogni testo ha il suo file audio', () => {
    for (const chiave of Object.keys(etichetteParlate)) {
      expect(existsSync(resolve(cartella, `${chiave}.opus`)), chiave).toBe(true);
    }
  });

  it('i file sono stati generati con i testi attuali (altrimenti: npm run audio:etichette)', () => {
    const indice = JSON.parse(readFileSync(resolve(cartella, 'indice.json'), 'utf8')) as {
      testi: Record<string, string>;
    };
    expect(indice.testi).toEqual({ ...etichetteParlate });
  });

  it('nessun file in più', () => {
    const file = readdirSync(cartella).filter((f) => f.endsWith('.opus'));
    expect(file.sort()).toEqual(
      Object.keys(etichetteParlate)
        .map((k) => `${k}.opus`)
        .sort(),
    );
  });

  it('i pulsanti della paziente hanno al massimo 2 parole', () => {
    const e = testi.esercizi;
    // «I miei progressi» è l'unica eccezione (F2).
    const pulsanti = [
      testi.home.allenati,
      e.pausa,
      e.riprendi,
      e.casa,
      e.aiuto,
      e.altroAiuto,
      e.detta,
      e.ancora,
      e.ascolta,
      e.avanti,
      testi.progressi.indietro,
      testi.progressi.avanti,
      testi.fine.fine,
      testi.fine.ascoltaSorpresa,
      e.guarda,
      e.toccaTu,
      e.rivedi,
      testi.home.piuTardi,
      testi.tema.tutte,
      testi.tema.avanti,
      testi.tema.indietro,
      testi.cammino.indietro,
    ];
    for (const testo of pulsanti) expect(testo.split(/\s+/).length, testo).toBeLessThanOrEqual(2);
  });
});
