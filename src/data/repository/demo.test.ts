import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PAROLE_DEMO } from '../../demo/parole';
import { SEQUENZE_DEMO, type SequenzaDemo } from '../../demo/sequenze';
import { testi } from '../../i18n/it';
import { ParoleMieDB } from '../db';
import {
  caricaParoleDemo,
  caricaSequenzeDemo,
  ciSonoParoleDemo,
  idParolaDemo,
  togliParoleDemo,
} from './demo';
import { aggiungiParola } from './parole';
import { salvaMedia } from './media';
import { registraTentativo } from './tentativi';
import { aggiornaTema, creaTemiIniziali, elencoTemi } from './temi';

const NOMI = testi.caregiver.temi.iniziali;
const fileFinti = () =>
  Promise.resolve({
    immagine: new Blob(['img'], { type: 'image/webp' }),
    parola: new Blob(['p'], { type: 'audio/ogg' }),
    sillaba: new Blob(['s'], { type: 'audio/ogg' }),
  });

let db: ParoleMieDB;
let contatore = 0;

beforeEach(async () => {
  db = new ParoleMieDB(`test-demo-${++contatore}`);
  await db.open();
  await creaTemiIniziali(db, NOMI);
});

afterEach(async () => {
  db.close();
  await db.delete();
});

describe('parole di prova', () => {
  it('si caricano nei temi giusti, con immagine, due audio e progresso', async () => {
    expect(await ciSonoParoleDemo(db)).toBe(false);
    expect(await caricaParoleDemo(db, NOMI, fileFinti)).toBe(80);
    expect(await ciSonoParoleDemo(db)).toBe(true);

    const temi = await elencoTemi(db);
    expect(temi).toHaveLength(4);
    const caffe = await db.words.get(idParolaDemo('caffe'));
    expect(caffe).toMatchObject({ text: 'caffè', syllables: ['caf', 'fè'], active: true });
    expect(temi.find((t) => t.id === caffe?.themeId)?.name).toBe('Cibo e bevande');
    expect(await db.media.count()).toBe(240);
    expect(await db.wordProgress.count()).toBe(80);
  });

  it('caricarle due volte non crea doppioni', async () => {
    await caricaParoleDemo(db, NOMI, fileFinti);
    expect(await caricaParoleDemo(db, NOMI, fileFinti)).toBe(0);
    expect(await db.words.count()).toBe(80);
  });

  it('se un tema è stato rinominato, lo ricrea con il nome iniziale', async () => {
    const famiglia = (await elencoTemi(db)).find((t) => t.name === 'Famiglia');
    await aggiornaTema(db, famiglia?.id ?? '', { name: 'I miei' });
    await caricaParoleDemo(db, NOMI, fileFinti);
    const temi = await elencoTemi(db);
    expect(temi.map((t) => t.name)).toEqual([
      'I miei',
      'Casa',
      'Cibo e bevande',
      'Fuori casa',
      'Famiglia',
    ]);
    const nonna = await db.words.get(idParolaDemo('nonna'));
    expect(temi.find((t) => t.id === nonna?.themeId)?.name).toBe('Famiglia');
    // Le persone di famiglia sono di tipo «Persona», per «Ascolta e fermati» (I9).
    expect(nonna?.kind).toBe('name');
  });

  it('togliendole restano le parole vere, con i loro media e tentativi', async () => {
    await caricaParoleDemo(db, NOMI, fileFinti);
    const foto = await salvaMedia(db, 'image', new Blob(['vera'], { type: 'image/webp' }));
    const tema = (await elencoTemi(db))[0]?.id ?? '';
    const vera = await aggiungiParola(db, {
      text: 'Lucia',
      themeId: tema,
      imageId: foto.id,
      kind: 'name',
      active: true,
    });
    const tentativo = {
      sessionId: 's',
      exercise: 'NOM' as const,
      level: 1 as const,
      hintMode: 'prova' as const,
      at: 1,
      hintsUsed: 0 as const,
      result: 'said' as const,
      source: 'self' as const,
      durationMs: 1,
    };
    await registraTentativo(db, { ...tentativo, wordId: idParolaDemo('pane') });
    await registraTentativo(db, { ...tentativo, wordId: vera.id });

    expect(await togliParoleDemo(db)).toBe(80);
    expect(await ciSonoParoleDemo(db)).toBe(false);
    expect((await db.words.toArray()).map((w) => w.id)).toEqual([vera.id]);
    expect((await db.media.toArray()).map((m) => m.id)).toEqual([foto.id]);
    expect((await db.attempts.toArray()).map((a) => a.wordId)).toEqual([vera.id]);
    expect(await db.wordProgress.count()).toBe(1);
    expect(await db.themes.count()).toBe(4);
  });

  it('ogni parola del pacchetto ha un id che non si confonde con un uuid', () => {
    for (const p of PAROLE_DEMO) expect(idParolaDemo(p.chiave)).toMatch(/^demo-[a-z]+$/);
  });
});

describe('sequenze di prova (COG-3)', () => {
  const fileSequenza = (q: SequenzaDemo) =>
    Promise.resolve(
      q.passi.map(() => ({
        immagine: new Blob(['img'], { type: 'image/webp' }),
        audio: new Blob(['a'], { type: 'audio/ogg' }),
      })),
    );

  it('si caricano una volta sola, con foto e audio di ogni passo', async () => {
    expect(await caricaSequenzeDemo(db, fileSequenza)).toBe(SEQUENZE_DEMO.length);
    expect(await caricaSequenzeDemo(db, fileSequenza)).toBe(0);
    const caffe = await db.sequences.get('demo-seq-caffe');
    expect(caffe?.title).toBe('Fare il caffè');
    expect(caffe?.steps.map((p) => p.label)).toEqual([
      'L’acqua',
      'Sul fuoco',
      'Nella tazzina',
      'Mescola',
    ]);
    for (const p of caffe?.steps ?? []) {
      expect(await db.media.get(p.imageId)).toBeDefined();
      expect(await db.media.get(p.audioId ?? '')).toBeDefined();
    }
  });

  it('si tolgono insieme alle parole di prova, con i loro media', async () => {
    await caricaParoleDemo(db, NOMI, fileFinti);
    await caricaSequenzeDemo(db, fileSequenza);
    await togliParoleDemo(db);
    expect(await db.sequences.count()).toBe(0);
    expect(await db.media.count()).toBe(0);
  });
});
