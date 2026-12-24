/**
 * Il modello italiano di Vosk nel tablet (ASR-1, PERF-4, decisione J1).
 *
 * Si scarica dallo stesso sito dell'app (cartella `models/`, fuori dalla precache) solo quando
 * il caregiver lo chiede. vosk-browser lo estrae e lo conserva in IndexedDB, nel database
 * `/vosk`, sotto un percorso che dipende dall'indirizzo del modello; da lì lo ritrova anche
 * in modalità aereo. Qui si legge solo se c'è, senza avviare il Worker.
 */

export const NOME_MODELLO = 'vosk-model-small-it-0.22';

/** Database IndexedDB e archivio dei file di vosk-browser (IDBFS di Emscripten). */
const DATABASE = '/vosk';
const ARCHIVIO = 'FILE_DATA';

/**
 * Indirizzo assoluto del modello. Il Worker di vosk-browser nasce da un `blob:` e risolverebbe
 * un indirizzo relativo nel posto sbagliato; deve anche restare uguale nel tempo, perché il
 * modello estratto si ritrova proprio da questo indirizzo.
 */
export function indirizzoModello(base: string = document.baseURI): string {
  return new URL(`models/${NOME_MODELLO}.tar.gz`, base).href;
}

/** Percorso del modello estratto, calcolato come fa vosk-browser. */
export function percorsoModello(indirizzo: string): string {
  return `${DATABASE}/${indirizzo.replace(/[\W]/g, '_')}`;
}

function apri(): Promise<IDBDatabase | undefined> {
  return new Promise((risolvi) => {
    const richiesta = indexedDB.open(DATABASE);
    // Il database non c'era: lo si lascia vuoto, vosk-browser lo prepara con la sua versione.
    richiesta.onupgradeneeded = () => richiesta.transaction?.abort();
    richiesta.onsuccess = () => risolvi(richiesta.result);
    richiesta.onerror = () => risolvi(undefined);
  });
}

/** Il modello è già estratto nel tablet? */
export async function modelloPronto(indirizzo: string = indirizzoModello()): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false;
  const db = await apri();
  if (!db) return false;
  try {
    if (!db.objectStoreNames.contains(ARCHIVIO)) return false;
    const chiave = `${percorsoModello(indirizzo)}/extracted.ok`;
    return await new Promise<boolean>((risolvi) => {
      const r = db.transaction(ARCHIVIO, 'readonly').objectStore(ARCHIVIO).count(chiave);
      r.onsuccess = () => risolvi(r.result > 0);
      r.onerror = () => risolvi(false);
    });
  } finally {
    db.close();
  }
}

/** «Togli»: cancella il modello estratto (circa 90 MB). */
export function cancellaModello(): Promise<void> {
  return new Promise((risolvi) => {
    if (typeof indexedDB === 'undefined') {
      risolvi();
      return;
    }
    const r = indexedDB.deleteDatabase(DATABASE);
    r.onsuccess = () => risolvi();
    r.onerror = () => risolvi();
    r.onblocked = () => risolvi();
  });
}
