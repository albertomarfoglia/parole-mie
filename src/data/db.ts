import Dexie, { type EntityTable, type Table } from 'dexie';
import type {
  AgendaItem,
  Attempt,
  Dialogue,
  Media,
  Sentence,
  Sequence,
  Session,
  Settings,
  Theme,
  Word,
  WordProgress,
} from '../domain/types';
import { MIGRATIONS, type Migration } from './migrations';

export const DB_NAME = 'parole-mie';

/** Chiave dell'unico record della tabella `settings`. */
export const SETTINGS_KEY = 'main';

export class ParoleMieDB extends Dexie {
  words!: EntityTable<Word, 'id'>;
  themes!: EntityTable<Theme, 'id'>;
  media!: EntityTable<Media, 'id'>;
  sequences!: EntityTable<Sequence, 'id'>;
  attempts!: EntityTable<Attempt, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  wordProgress!: EntityTable<WordProgress, 'wordId'>;
  settings!: Table<Settings, string>;
  sentences!: EntityTable<Sentence, 'id'>;
  dialogues!: EntityTable<Dialogue, 'id'>;
  agenda!: EntityTable<AgendaItem, 'id'>;

  constructor(nome: string = DB_NAME, migrazioni: readonly Migration[] = MIGRATIONS) {
    super(nome);
    const ordinate = [...migrazioni].sort((a, b) => a.version - b.version);
    for (const m of ordinate) {
      const versione = this.version(m.version).stores(m.stores);
      if (m.upgrade) versione.upgrade(m.upgrade);
    }
  }
}

let istanza: ParoleMieDB | undefined;

/** Base dati dell'app, creata al primo uso. */
export function getDb(): ParoleMieDB {
  istanza ??= new ParoleMieDB();
  return istanza;
}

/**
 * PRIV-2: chiede al browser di non cancellare i dati in automatico.
 * Restituisce `true` se lo spazio è persistente (o lo era già).
 */
export async function richiediArchiviazionePersistente(
  storage: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  if (!storage?.persist) return false;
  try {
    if (await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}

export function nuovoId(): string {
  return crypto.randomUUID();
}
