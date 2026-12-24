import type { Transaction } from 'dexie';

/**
 * Versioni dello schema Dexie (SPEC §11). Regole:
 * - non modificare mai una versione già pubblicata: aggiungerne una nuova in fondo;
 * - in ogni versione elencare tutte le tabelle con i loro indici (chiave primaria per prima);
 * - `upgrade` trasforma i dati esistenti quando serve.
 *
 * I booleani non sono indicizzabili in IndexedDB: `Word.active` si filtra in memoria (D6).
 */
export interface Migration {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void> | void;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    stores: {
      words: 'id, themeId, kind, createdAt',
      themes: 'id, order',
      media: 'id, kind',
      sequences: 'id',
      attempts: 'id, wordId, sessionId, exercise, at, [wordId+exercise]',
      sessions: 'id, startedAt',
      wordProgress: 'wordId, dueAt, box',
      /** Un solo record con chiave esterna `SETTINGS_KEY`. */
      settings: '',
    },
  },
  {
    // M3: frasi di «Chi fa cosa», dialoghi e agenda (EX-FRA, EX-DIA, COG-4). Tabelle nuove e
    // vuote: nessun dato da trasformare.
    version: 2,
    stores: {
      words: 'id, themeId, kind, createdAt',
      themes: 'id, order',
      media: 'id, kind',
      sequences: 'id',
      attempts: 'id, wordId, sessionId, exercise, at, [wordId+exercise]',
      sessions: 'id, startedAt',
      wordProgress: 'wordId, dueAt, box',
      settings: '',
      sentences: 'id, verbId',
      dialogues: 'id',
      agenda: 'id',
    },
  },
];

export function ultimaVersione(migrazioni: readonly Migration[]): number {
  return migrazioni.reduce((max, m) => Math.max(max, m.version), 0);
}

/** Versione dello schema, salvata anche nel backup (§11). */
export const SCHEMA_VERSION = ultimaVersione(MIGRATIONS);
