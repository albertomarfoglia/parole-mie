/**
 * Backup ed esportazione in un unico file .zip (CARE-4, §11).
 *
 *   manifest.json   app, formato, schemaVersion, data, conteggi
 *   dati.json       tutte le tabelle (i media senza i file)
 *   media/<id>      foto e audio, non compressi (lo sono già)
 *
 * L'importazione sostituisce tutti i dati (decisione C3) e ricalcola i progressi.
 */
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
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
import { SETTINGS_KEY, type ParoleMieDB } from './db';
import { SCHEMA_VERSION } from './migrations';
import { ricalcolaTutto } from './repository/progressi';

export const FORMATO_BACKUP = 1;
const SETTIMANA_MS = 7 * 24 * 3_600_000;

export interface Manifesto {
  app: 'parole-mie';
  formato: number;
  schemaVersion: number;
  esportatoIl: number;
  conteggi: Record<string, number>;
}

interface DatiBackup {
  words: Word[];
  themes: Theme[];
  sequences: Sequence[];
  /** Dallo schema 2 (M3); assenti nei backup dello schema 1. */
  sentences: Sentence[];
  dialogues: Dialogue[];
  agenda: AgendaItem[];
  attempts: Attempt[];
  sessions: Session[];
  wordProgress: WordProgress[];
  settings: Settings | null;
  media: Omit<Media, 'blob'>[];
}

export type MotivoBackupNonValido = 'formato' | 'versione';

export class BackupNonValido extends Error {
  constructor(
    readonly motivo: MotivoBackupNonValido,
    dettaglio: string,
  ) {
    super(dettaglio);
    this.name = 'BackupNonValido';
  }
}

export function nomeFileBackup(now: number): string {
  const d = new Date(now);
  const due = (n: number): string => String(n).padStart(2, '0');
  return `parole-mie-${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}.parolemie.zip`;
}

/** §14: promemoria se l'ultimo backup ha più di 7 giorni, o se non c'è mai stato e ci sono dati. */
export function serveUnBackup(
  ultimo: number | undefined,
  now: number,
  ciSonoDati: boolean,
): boolean {
  if (ultimo === undefined) return ciSonoDati;
  return now - ultimo > SETTIMANA_MS;
}

export async function esportaBackup(
  db: ParoleMieDB,
  now: number = Date.now(),
): Promise<{ bytes: Uint8Array; manifesto: Manifesto }> {
  const [
    words,
    themes,
    sequences,
    sentences,
    dialogues,
    agenda,
    attempts,
    sessions,
    wordProgress,
    settings,
    media,
  ] = await db.transaction('r', db.tables, () =>
    Promise.all([
      db.words.toArray(),
      db.themes.toArray(),
      db.sequences.toArray(),
      db.sentences.toArray(),
      db.dialogues.toArray(),
      db.agenda.toArray(),
      db.attempts.toArray(),
      db.sessions.toArray(),
      db.wordProgress.toArray(),
      db.settings.get(SETTINGS_KEY),
      db.media.toArray(),
    ]),
  );

  const dati: DatiBackup = {
    words,
    themes,
    sequences,
    sentences,
    dialogues,
    agenda,
    attempts,
    sessions,
    wordProgress,
    settings: settings ?? null,
    media: media.map(({ id, kind, mime }) => ({ id, kind, mime })),
  };
  const manifesto: Manifesto = {
    app: 'parole-mie',
    formato: FORMATO_BACKUP,
    schemaVersion: SCHEMA_VERSION,
    esportatoIl: now,
    conteggi: {
      parole: words.length,
      temi: themes.length,
      media: media.length,
      tentativi: attempts.length,
    },
  };

  const file: Zippable = {
    'manifest.json': [strToU8(JSON.stringify(manifesto, null, 2)), { level: 6 }],
    'dati.json': [strToU8(JSON.stringify(dati)), { level: 6 }],
  };
  for (const m of media)
    file[`media/${m.id}`] = [new Uint8Array(await m.blob.arrayBuffer()), { level: 0 }];

  return { bytes: zipSync(file), manifesto };
}

function leggiJson<T>(file: Record<string, Uint8Array>, nome: string): T {
  const contenuto = file[nome];
  if (!contenuto) throw new BackupNonValido('formato', `Manca ${nome}`);
  try {
    return JSON.parse(strFromU8(contenuto)) as T;
  } catch {
    throw new BackupNonValido('formato', `${nome} non è JSON valido`);
  }
}

function verificaManifesto(m: Partial<Manifesto>): Manifesto {
  if (
    m.app !== 'parole-mie' ||
    m.formato !== FORMATO_BACKUP ||
    !Number.isInteger(m.schemaVersion)
  ) {
    throw new BackupNonValido('formato', 'Manifesto non riconosciuto');
  }
  if ((m.schemaVersion ?? 0) > SCHEMA_VERSION) {
    throw new BackupNonValido(
      'versione',
      `Schema ${m.schemaVersion} più nuovo di ${SCHEMA_VERSION}`,
    );
  }
  return m as Manifesto;
}

const TABELLE = [
  'words',
  'themes',
  'sequences',
  'attempts',
  'sessions',
  'wordProgress',
  'media',
] as const;

export async function importaBackup(db: ParoleMieDB, bytes: Uint8Array): Promise<Manifesto> {
  let file: Record<string, Uint8Array>;
  try {
    file = unzipSync(bytes);
  } catch {
    throw new BackupNonValido('formato', 'Il file non è uno zip');
  }
  const manifesto = verificaManifesto(leggiJson<Partial<Manifesto>>(file, 'manifest.json'));
  const dati = leggiJson<DatiBackup>(file, 'dati.json');
  if (TABELLE.some((t) => !Array.isArray(dati[t])))
    throw new BackupNonValido('formato', 'Tabelle mancanti');
  // Schema 1 → 2 (M3): le tabelle nuove non c'erano e partono vuote.
  if (manifesto.schemaVersion < 2) {
    dati.sentences = [];
    dati.dialogues = [];
    dati.agenda = [];
  }
  if ([dati.sentences, dati.dialogues, dati.agenda].some((t) => !Array.isArray(t)))
    throw new BackupNonValido('formato', 'Tabelle mancanti');

  const media: Media[] = dati.media.map((m) => {
    const contenuto = file[`media/${m.id}`];
    if (!contenuto) throw new BackupNonValido('formato', `Manca il file del media ${m.id}`);
    return { ...m, blob: new Blob([new Uint8Array(contenuto)], { type: m.mime }) };
  });

  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    await db.words.bulkAdd(dati.words);
    await db.themes.bulkAdd(dati.themes);
    await db.sequences.bulkAdd(dati.sequences);
    await db.sentences.bulkAdd(dati.sentences);
    await db.dialogues.bulkAdd(dati.dialogues);
    await db.agenda.bulkAdd(dati.agenda);
    await db.attempts.bulkAdd(dati.attempts);
    await db.sessions.bulkAdd(dati.sessions);
    await db.media.bulkAdd(media);
    if (dati.settings) await db.settings.put(dati.settings, SETTINGS_KEY);
    // I progressi sono derivati: si ricalcolano invece di fidarsi del file.
    await ricalcolaTutto(db);
  });
  return manifesto;
}
