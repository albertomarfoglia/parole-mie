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
  it('ha le undici tabelle del modello dati', async () => {
    const db = apri('t-tabelle');
    await db.open();
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      [
        'agenda',
        'attempts',
        'dialogues',
        'media',
        'sentences',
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
        exerciseChoice: false,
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
    const attuale = apri(nome);
    await attuale.words.add(parola({ id: 'w1' }));
    attuale.close();

    // Esempio di versione futura: un nuovo indice e un campo calcolato sui dati esistenti.
    const ultime = MIGRATIONS.find((m) => m.version === SCHEMA_VERSION)?.stores ?? {};
    const futura: Migration = {
      version: SCHEMA_VERSION + 1,
      stores: { ...ultime, words: 'id, themeId, kind, createdAt, textLower' },
      upgrade: (tx) =>
        tx
          .table('words')
          .toCollection()
          .modify((w: Word & { textLower?: string }) => {
            w.textLower = w.text.toLowerCase();
          })
          .then(() => undefined),
    };
    const db = apri(nome, [...MIGRATIONS, futura]);
    await db.open();
    expect(db.verno).toBe(SCHEMA_VERSION + 1);
    expect(await db.table('words').where('textLower').equals('caffè').count()).toBe(1);
  });

  it('dalla versione 1 alla 2 (M3) le parole restano e le tabelle nuove sono vuote', async () => {
    const nome = 't-v1-v2';
    const v1 = apri(
      nome,
      MIGRATIONS.filter((m) => m.version === 1),
    );
    await v1.words.add(parola({ id: 'w1' }));
    v1.close();
    const db = apri(nome);
    await db.open();
    expect(db.verno).toBe(2);
    expect(await db.words.count()).toBe(1);
    expect(await db.sentences.count()).toBe(0);
    expect(await db.dialogues.count()).toBe(0);
    expect(await db.agenda.count()).toBe(0);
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
