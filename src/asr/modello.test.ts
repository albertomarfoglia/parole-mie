import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { cancellaModello, indirizzoModello, modelloPronto, percorsoModello } from './modello';

const BASE = 'app://esempio/parole-mie/';
const INDIRIZZO = indirizzoModello(BASE);

/** Scrive i file come li lascerebbe vosk-browser (IDBFS di Emscripten, versione 21). */
function simulaVosk(chiavi: string[]): Promise<void> {
  return new Promise((risolvi, rifiuta) => {
    const r = indexedDB.open('/vosk', 21);
    r.onupgradeneeded = () => r.result.createObjectStore('FILE_DATA');
    r.onsuccess = () => {
      const tx = r.result.transaction('FILE_DATA', 'readwrite');
      for (const k of chiavi) tx.objectStore('FILE_DATA').put({ contents: 1 }, k);
      tx.oncomplete = () => {
        r.result.close();
        risolvi();
      };
    };
    r.onerror = () => rifiuta(r.error);
  });
}

afterEach(() => cancellaModello());

describe('modello del riconoscimento nel tablet (ASR-1, PERF-4, decisione J1)', () => {
  it('l’indirizzo è assoluto, nella cartella models/ del sito', () => {
    expect(INDIRIZZO).toBe('app://esempio/parole-mie/models/vosk-model-small-it-0.22.tar.gz');
  });

  it('il percorso è quello che calcola vosk-browser', () => {
    expect(percorsoModello('app://a.it/m.tar.gz')).toBe('/vosk/app___a_it_m_tar_gz');
  });

  it('senza modello non è pronto, e non crea il database', async () => {
    expect(await modelloPronto(INDIRIZZO)).toBe(false);
    const nomi = (await indexedDB.databases()).map((d) => d.name);
    expect(nomi).not.toContain('/vosk');
  });

  it('è pronto quando vosk-browser l’ha estratto', async () => {
    await simulaVosk([`${percorsoModello(INDIRIZZO)}/downloaded.ok`]);
    expect(await modelloPronto(INDIRIZZO)).toBe(false);
    await simulaVosk([`${percorsoModello(INDIRIZZO)}/extracted.ok`]);
    expect(await modelloPronto(INDIRIZZO)).toBe(true);
  });

  it('«Togli» lo cancella', async () => {
    await simulaVosk([`${percorsoModello(INDIRIZZO)}/extracted.ok`]);
    await cancellaModello();
    expect(await modelloPronto(INDIRIZZO)).toBe(false);
  });
});
