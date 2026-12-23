import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { etichetteParlate } from '../../src/i18n/it';

/** Stessa cartella di `CARTELLA_ETICHETTE` in src/audio/etichette.ts. */
const cartella = resolve(import.meta.dirname, '../../public/audio/ui');

describe('etichette parlate (A11Y-1)', () => {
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

  it('le etichette dei pulsanti hanno al massimo 2 parole', () => {
    // Frasi che si sentono, non etichette di pulsanti; «I miei progressi» è l'eccezione F2.
    const frasi: string[] = ['riproviamo', 'cheBella', 'traguardo', 'progressi'];
    for (const [chiave, testo] of Object.entries(etichetteParlate)) {
      if (frasi.includes(chiave)) continue;
      expect(testo.split(/\s+/).length, chiave).toBeLessThanOrEqual(2);
    }
  });
});
