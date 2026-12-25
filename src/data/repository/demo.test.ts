import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DIALOGHI_DEMO, FRASI_DEMO, type DialogoDemo } from '../../demo/frasi';
import { PAROLE_DEMO } from '../../demo/parole';
import { SEQUENZE_DEMO, type SequenzaDemo } from '../../demo/sequenze';
import { testi } from '../../i18n/it';
import { ParoleMieDB } from '../db';
import {
  aQuattroAllaVolta,
  caricaDialoghiDemo,
  caricaFrasiDemo,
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
  it('le sillabe dopo la prima hanno un file ciascuna, condiviso fra le parole (J7)', async () => {
    const conSillabe = (p: { sillabe: string[] }) =>
      Promise.resolve({
        immagine: new Blob(['img'], { type: 'image/webp' }),
        parola: new Blob(['p'], { type: 'audio/ogg' }),
        sillaba: new Blob(['s'], { type: 'audio/ogg' }),
        altreSillabe: p.sillabe.slice(1).map((s) => new Blob([s], { type: 'audio/ogg' })),
      });
    await caricaParoleDemo(db, NOMI, conSillabe);
    const nonna = await db.words.get(idParolaDemo('nonna'));
    const mamma = await db.words.get(idParolaDemo('mamma'));
    expect(nonna?.audioSyllableIds).toEqual([null, 'demo-sil-na']);
    expect(mamma?.audioSyllableIds?.[1]).toBe('demo-sil-ma');
    const nonno = await db.words.get(idParolaDemo('nonno'));
    expect(nonno?.audioSyllableIds).toEqual([null, 'demo-sil-no']);
    expect(await db.media.get('demo-sil-na')).toBeDefined();
    await togliParoleDemo(db);
    expect(await db.media.where('id').startsWith('demo-sil-').count()).toBe(0);
  });

  it('si caricano nei temi giusti, con immagine, due audio e progresso', async () => {
    expect(await ciSonoParoleDemo(db)).toBe(false);
    expect(await caricaParoleDemo(db, NOMI, fileFinti)).toBe(PAROLE_DEMO.length);
    expect(await ciSonoParoleDemo(db)).toBe(true);

    const temi = await elencoTemi(db);
    expect(temi).toHaveLength(4);
    const caffe = await db.words.get(idParolaDemo('caffe'));
    expect(caffe).toMatchObject({ text: 'caffè', syllables: ['caf', 'fè'], active: true });
    expect(temi.find((t) => t.id === caffe?.themeId)?.name).toBe('Cibo e bevande');
    expect(await db.media.count()).toBe(PAROLE_DEMO.length * 3);
    expect(await db.wordProgress.count()).toBe(PAROLE_DEMO.length);
  });

  it('caricarle due volte non crea doppioni', async () => {
    await caricaParoleDemo(db, NOMI, fileFinti);
    expect(await caricaParoleDemo(db, NOMI, fileFinti)).toBe(0);
    expect(await db.words.count()).toBe(PAROLE_DEMO.length);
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

    expect(await togliParoleDemo(db)).toBe(PAROLE_DEMO.length);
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

describe('frasi e dialoghi di prova (EX-FRA, EX-DIA, decisione I9)', () => {
  const audioFinto = () => Promise.resolve(new Blob(['a'], { type: 'audio/ogg' }));
  const fileDialogo = (d: DialogoDemo) =>
    Promise.resolve({
      immagine: new Blob(['img'], { type: 'image/webp' }),
      battute: d.battute.map(() => new Blob(['a'], { type: 'audio/ogg' })),
    });

  it('le frasi si caricano solo con le loro parole, una volta sola', async () => {
    expect(await caricaFrasiDemo(db, audioFinto)).toBe(0);
    await caricaParoleDemo(db, NOMI, fileFinti);
    expect(await caricaFrasiDemo(db, audioFinto)).toBe(FRASI_DEMO.length);
    expect(await caricaFrasiDemo(db, audioFinto)).toBe(0);
    const f = await db.sentences.get('demo-frase-nonna-acqua');
    expect(f).toMatchObject({
      verbId: 'demo-bere',
      agentId: 'demo-nonna',
      objectId: 'demo-acqua',
      text: 'La nonna beve l’acqua',
      agentFoilIds: ['demo-sedia', 'demo-sole'],
    });
    expect(await db.media.get(f?.audioId ?? '')).toBeDefined();
  });

  it('i dialoghi si caricano con foto e audio di ogni battuta', async () => {
    expect(await caricaDialoghiDemo(db, fileDialogo)).toBe(DIALOGHI_DEMO.length);
    expect(await caricaDialoghiDemo(db, fileDialogo)).toBe(0);
    const bar = await db.dialogues.get('demo-dialogo-bar');
    expect(bar?.title).toBe('Al bar');
    expect(bar?.lines.map((b) => b.who)).toEqual(['altro', 'lei', 'altro', 'lei']);
    for (const b of bar?.lines ?? []) expect(await db.media.get(b.audioId ?? '')).toBeDefined();
  });

  it('si tolgono con le parole di prova, con le frasi del caregiver fatte con quelle', async () => {
    await caricaParoleDemo(db, NOMI, fileFinti);
    await caricaFrasiDemo(db, audioFinto);
    await caricaDialoghiDemo(db, fileDialogo);
    await db.sentences.add({
      id: 'mia',
      verbId: 'demo-bere',
      agentId: 'demo-mamma',
      objectId: 'demo-vino',
      text: 'La mamma beve il vino',
    });
    await togliParoleDemo(db);
    expect(await db.sentences.count()).toBe(0);
    expect(await db.dialogues.count()).toBe(0);
    expect(await db.media.count()).toBe(0);
  });
});

describe('preparazione dei file di prova', () => {
  it('al massimo 4 alla volta, nell’ordine giusto', async () => {
    let inCorso = 0;
    let massimo = 0;
    const r = await aQuattroAllaVolta([1, 2, 3, 4, 5, 6, 7, 8, 9], async (n) => {
      inCorso++;
      massimo = Math.max(massimo, inCorso);
      await new Promise((ok) => setTimeout(ok, 10 - n));
      inCorso--;
      return n * 2;
    });
    expect(r).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18]);
    expect(massimo).toBe(4);
  });
});
