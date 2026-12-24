import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Word } from '../domain/types';
import { ParoleMieDB, SETTINGS_KEY, nuovoId, richiediArchiviazionePersistente } from './db';
import { MIGRATIONS, SCHEMA_VERSION, type Migration } from './migrations';

const aperte: ParoleMieDB[] = [];
function apri(nome: string, migrazioni: readonly Migration[] = MIGRATIONS): ParoleMieDB {
  const db = new ParoleMieDB(nome, migrazioni);
  aperte.push(db);
  return db;
}

afterEach(async () => {
  for (const db of aperte.splice(0)) {
    db.close();
    await db.delete();
  }
});

function parola(over: Partial<Word> = {}): Word {
  return {
    id: nuovoId(),
    text: 'caffè',
    syllables: ['caf', 'fè'],
    themeId: 't1',
    imageId: 'm1',
    kind: 'noun',
    active: true,
    createdAt: 1,
    ...over,
  };
}

describe('schema Dexie (§11)', () => {
  it('ha le otto tabelle del modello dati', async () => {
    const db = apri('t-tabelle');
    await db.open();
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      [
        'attempts',
        'media',
        'sequences',
        'sessions',
        'settings',
        'themes',
        'wordProgress',
        'words',
      ].sort(),
    );
    expect(db.verno).toBe(SCHEMA_VERSION);
  });

  it('salva e rilegge parole, tentativi, media e impostazioni', async () => {
    const db = apri('t-crud');
    const w = parola();
    await db.words.add(w);
    await db.attempts.add({
      id: nuovoId(),
      wordId: w.id,
      sessionId: 's1',
      exercise: 'NOM',
      level: 1,
      hintMode: 'prova',
      at: 10,
      hintsUsed: 1,
      result: 'said',
      source: 'self',
      durationMs: 4000,
    });
    await db.media.add({ id: 'm1', kind: 'image', mime: 'image/webp', blob: new Blob(['x']) });
    await db.settings.put(
      {
        pinHash: '',
        patientName: 'Prova',
        patientGender: 'f',
        dailyGoalMin: 15,
        sessionSize: 10,
        hintsEnabled: true,
        defaultHintMode: 'prova',
        enabledExercises: ['ASC', 'NOM'],
        phase: 1,
        praiseAudioIds: [],
        soundsOn: true,
        asrEnabled: false,
        asrThreshold: 0.8,
        cogApproved: false,
        moodEnabled: true,
        themeChoice: false,
        surprises: [],
      },
      SETTINGS_KEY,
    );

    expect(await db.words.get(w.id)).toEqual(w);
    expect(await db.attempts.where({ wordId: w.id, exercise: 'NOM' }).count()).toBe(1);
    expect((await db.media.get('m1'))?.mime).toBe('image/webp');
    expect((await db.settings.get(SETTINGS_KEY))?.dailyGoalMin).toBe(15);
  });

  it('applica una migrazione futura ai dati esistenti', async () => {
    const nome = 't-migrazione';
    const v1 = apri(nome);
    await v1.words.add(parola({ id: 'w1' }));
    v1.close();

    // Esempio di versione 2: un nuovo indice e un campo calcolato sui dati esistenti.
    const v1Stores = MIGRATIONS.find((m) => m.version === 1)?.stores ?? {};
    const v2: Migration = {
      version: 2,
      stores: { ...v1Stores, words: 'id, themeId, kind, createdAt, textLower' },
      upgrade: (tx) =>
        tx
          .table('words')
          .toCollection()
          .modify((w: Word & { textLower?: string }) => {
            w.textLower = w.text.toLowerCase();
          })
          .then(() => undefined),
    };
    const db = apri(nome, [...MIGRATIONS, v2]);
    await db.open();
    expect(db.verno).toBe(2);
    expect(await db.table('words').where('textLower').equals('caffè').count()).toBe(1);
  });

  it('SCHEMA_VERSION è l’ultima versione', () => {
    expect(SCHEMA_VERSION).toBe(Math.max(...MIGRATIONS.map((m) => m.version)));
  });
});

describe('archiviazione persistente (PRIV-2)', () => {
  it('chiede la persistenza se non c’è ancora', async () => {
    let chiesta = false;
    const storage = {
      persisted: () => Promise.resolve(false),
      persist: () => {
        chiesta = true;
        return Promise.resolve(true);
      },
    } as unknown as StorageManager;
    expect(await richiediArchiviazionePersistente(storage)).toBe(true);
    expect(chiesta).toBe(true);
  });

  it('non fallisce se il browser non la supporta', async () => {
    expect(await richiediArchiviazionePersistente(undefined)).toBe(false);
  });
});
