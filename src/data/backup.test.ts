import 'fake-indexeddb/auto';
import { strToU8, zipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BackupNonValido,
  esportaBackup,
  importaBackup,
  nomeFileBackup,
  serveUnBackup,
} from './backup';
import { ParoleMieDB } from './db';
import { leggiImpostazioni, salvaImpostazioni } from './repository/impostazioni';
import { salvaMedia } from './repository/media';
import { aggiungiParola } from './repository/parole';
import { iniziaSessione } from './repository/sessioni';
import { creaTemiIniziali, elencoTemi } from './repository/temi';
import { registraTentativo } from './repository/tentativi';

const ora = (s: string): number => new Date(s).getTime();
const aperte: ParoleMieDB[] = [];
let n = 0;
async function nuovoDb(): Promise<ParoleMieDB> {
  const db = new ParoleMieDB(`test-backup-${++n}`);
  aperte.push(db);
  await db.open();
  return db;
}

afterEach(async () => {
  for (const db of aperte.splice(0)) {
    db.close();
    await db.delete();
  }
});

async function popola(db: ParoleMieDB): Promise<void> {
  await creaTemiIniziali(db, ['Famiglia', 'Cibo']);
  const [tema] = await elencoTemi(db);
  const foto = await salvaMedia(
    db,
    'image',
    new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/webp' }),
  );
  const voce = await salvaMedia(
    db,
    'audio',
    new Blob([new Uint8Array([9, 8, 7])], { type: 'audio/webm' }),
  );
  const w = await aggiungiParola(db, {
    text: 'caffè',
    themeId: tema?.id ?? '',
    imageId: foto.id,
    audioWordId: voce.id,
    kind: 'noun',
    active: true,
  });
  const s = await iniziaSessione(db, ['NOM'], ora('2026-12-21T10:00'));
  for (const g of ['2026-12-21', '2026-12-22']) {
    await registraTentativo(db, {
      wordId: w.id,
      sessionId: s.id,
      exercise: 'NOM',
      level: 1,
      hintMode: 'prova',
      at: ora(`${g}T10:00`),
      hintsUsed: 0,
      result: 'said',
      source: 'self',
      durationMs: 2000,
    });
  }
  // M3: una frase, un dialogo e un impegno (schema 2).
  await db.sentences.add({
    id: 'f1',
    verbId: w.id,
    agentId: w.id,
    objectId: w.id,
    text: 'La mamma beve il caffè',
    audioId: voce.id,
  });
  await db.dialogues.add({
    id: 'd1',
    title: 'Al bar',
    lines: [
      { who: 'altro', text: 'Buongiorno!' },
      { who: 'lei', text: 'Un caffè, per favore.', audioId: voce.id },
    ],
  });
  await db.agenda.add({ id: 'a1', time: '10:30', weekdays: [1, 3], label: 'Medicina' });
  await salvaImpostazioni(db, {
    patientName: 'Prova',
    pinHash: 'pbkdf2-sha256$1$a$b',
    praiseAudioIds: [voce.id],
  });
}

async function istantanea(db: ParoleMieDB) {
  const media = await db.media.orderBy('id').toArray();
  return {
    words: await db.words.orderBy('id').toArray(),
    themes: await db.themes.orderBy('id').toArray(),
    sentences: await db.sentences.orderBy('id').toArray(),
    dialogues: await db.dialogues.orderBy('id').toArray(),
    agenda: await db.agenda.orderBy('id').toArray(),
    attempts: await db.attempts.orderBy('id').toArray(),
    sessions: await db.sessions.orderBy('id').toArray(),
    wordProgress: await db.wordProgress.orderBy('wordId').toArray(),
    settings: await leggiImpostazioni(db),
    media: await Promise.all(
      media.map(async (m) => ({
        id: m.id,
        kind: m.kind,
        mime: m.mime,
        byte: [...new Uint8Array(await m.blob.arrayBuffer())],
      })),
    ),
  };
}

describe('backup (CARE-4, criterio §13)', () => {
  it('esporta e reimporta in una base dati vuota con dati identici', async () => {
    const origine = await nuovoDb();
    await popola(origine);
    const { bytes, manifesto } = await esportaBackup(origine, ora('2026-12-23T12:00'));
    expect(manifesto.conteggi).toEqual({ parole: 1, temi: 2, media: 2, tentativi: 2 });

    const destinazione = await nuovoDb();
    await importaBackup(destinazione, bytes);
    expect(await istantanea(destinazione)).toEqual(await istantanea(origine));
  });

  it('importa un backup dello schema 1, senza le tabelle di M3', async () => {
    const origine = await nuovoDb();
    await popola(origine);
    const { bytes } = await esportaBackup(origine);
    // Si riscrive il backup come lo avrebbe fatto M2: schema 1, niente frasi, dialoghi, agenda.
    const { unzipSync } = await import('fflate');
    const file = unzipSync(bytes);
    const leggi = (nome: string) =>
      JSON.parse(new TextDecoder().decode(file[nome])) as Record<string, unknown>;
    const dati = leggi('dati.json');
    delete dati['sentences'];
    delete dati['dialogues'];
    delete dati['agenda'];
    const manifesto = { ...leggi('manifest.json'), schemaVersion: 1 };
    file['dati.json'] = strToU8(JSON.stringify(dati));
    file['manifest.json'] = strToU8(JSON.stringify(manifesto));

    const destinazione = await nuovoDb();
    await importaBackup(destinazione, zipSync(file));
    expect(await destinazione.words.count()).toBe(1);
    expect(await destinazione.sentences.count()).toBe(0);
    expect(await destinazione.agenda.count()).toBe(0);
  });

  it('l’importazione sostituisce i dati esistenti (C3)', async () => {
    const origine = await nuovoDb();
    await popola(origine);
    const { bytes } = await esportaBackup(origine);

    const destinazione = await nuovoDb();
    await creaTemiIniziali(destinazione, ['Da cancellare']);
    await importaBackup(destinazione, bytes);
    expect((await elencoTemi(destinazione)).map((t) => t.name)).toEqual(['Famiglia', 'Cibo']);
  });

  it('rifiuta un file che non è un backup', async () => {
    const db = await nuovoDb();
    await expect(importaBackup(db, strToU8('non sono uno zip'))).rejects.toMatchObject({
      motivo: 'formato',
    });
    const zipEstraneo = zipSync({ 'altro.txt': strToU8('ciao') });
    await expect(importaBackup(db, zipEstraneo)).rejects.toBeInstanceOf(BackupNonValido);
  });

  it('rifiuta un backup di una versione più nuova dell’app', async () => {
    const db = await nuovoDb();
    const manifesto = {
      app: 'parole-mie',
      formato: 1,
      schemaVersion: 99,
      esportatoIl: 0,
      conteggi: {},
    };
    const zip = zipSync({
      'manifest.json': strToU8(JSON.stringify(manifesto)),
      'dati.json': strToU8('{}'),
    });
    await expect(importaBackup(db, zip)).rejects.toMatchObject({ motivo: 'versione' });
  });

  it('se il backup è rovinato non tocca i dati attuali', async () => {
    const origine = await nuovoDb();
    await popola(origine);
    const { bytes } = await esportaBackup(origine);
    const rovinato = bytes.slice(0, Math.floor(bytes.length / 2));
    await expect(importaBackup(origine, rovinato)).rejects.toBeInstanceOf(BackupNonValido);
    expect(await origine.words.count()).toBe(1);
  });
});

describe('promemoria e nome del file', () => {
  const NOW = ora('2026-12-23T12:00');

  it('ricorda il backup dopo più di 7 giorni', () => {
    expect(serveUnBackup(ora('2026-12-20T12:00'), NOW, true)).toBe(false);
    expect(serveUnBackup(ora('2026-12-15T12:00'), NOW, true)).toBe(true);
  });

  it('senza backup lo ricorda solo se ci sono dati', () => {
    expect(serveUnBackup(undefined, NOW, false)).toBe(false);
    expect(serveUnBackup(undefined, NOW, true)).toBe(true);
  });

  it('dà al file un nome con la data, escluso da git', () => {
    expect(nomeFileBackup(NOW)).toBe('parole-mie-2026-12-23.parolemie.zip');
  });
});
