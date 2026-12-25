import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Attempt } from '../../domain/types';
import { ParoleMieDB } from '../db';
import { leggiImpostazioni, salvaImpostazioni } from './impostazioni';
import { leggiMedia, mediaInUso, salvaMedia } from './media';
import {
  SillabeNonValide,
  aggiornaParola,
  aggiungiParola,
  eliminaParola,
  impostaAttiva,
  paroleAttive,
  paroleDelTema,
  type NuovaParola,
} from './parole';
import { paroleDaRipassare, progressoParola, ricalcolaTutto } from './progressi';
import {
  aggiornaTempoAttivo,
  chiudiSessione,
  iniziaSessione,
  sessioniDal,
  tutteLeSessioni,
} from './sessioni';
import {
  aggiornaSequenza,
  aggiungiSequenza,
  elencoSequenze,
  eliminaSequenza,
  leggiSequenza,
} from './sequenze';
import { aggiungiTema, creaTemiIniziali, eliminaTema, elencoTemi, spostaTema } from './temi';
import {
  livelloEsercizio,
  registraTentativo,
  tentativiDellaParola,
  tentativiDellaSessione,
} from './tentativi';

const ora = (s: string): number => new Date(s).getTime();
let db: ParoleMieDB;
let contatore = 0;

beforeEach(async () => {
  db = new ParoleMieDB(`test-repo-${++contatore}`);
  await db.open();
});

afterEach(async () => {
  db.close();
  await db.delete();
});

async function parolaDiProva(over: Partial<NuovaParola> = {}) {
  const immagine = await salvaMedia(db, 'image', new Blob(['foto'], { type: 'image/webp' }));
  return aggiungiParola(
    db,
    { text: 'caffè', themeId: 't1', imageId: immagine.id, kind: 'noun', active: true, ...over },
    ora('2026-12-20T10:00'),
  );
}

function tentativo(
  wordId: string | undefined,
  quando: string,
  over: Partial<Attempt> = {},
): Omit<Attempt, 'id'> {
  return {
    ...(wordId === undefined ? {} : { wordId }),
    sessionId: 's1',
    exercise: 'NOM',
    level: 1,
    hintMode: 'prova',
    at: ora(quando),
    hintsUsed: 0,
    result: 'said',
    source: 'self',
    durationMs: 3000,
    ...over,
  };
}

describe('impostazioni', () => {
  it('al primo avvio restituisce i valori predefiniti', async () => {
    expect((await leggiImpostazioni(db)).enabledExercises).toEqual(['ASC', 'NOM']);
  });

  it('salva le modifiche e le rilegge', async () => {
    await salvaImpostazioni(db, { dailyGoalMin: 20, patientName: 'Prova' });
    expect(await leggiImpostazioni(db)).toMatchObject({
      dailyGoalMin: 20,
      patientName: 'Prova',
      sessionSize: 10,
    });
  });

  it('cambiando gli esercizi attivi ricalcola i gradini', async () => {
    const w = await parolaDiProva();
    for (const g of ['2026-12-21', '2026-12-22', '2026-12-23'])
      await registraTentativo(db, tentativo(w.id, `${g}T10:00`));
    expect((await progressoParola(db, w.id))?.ladderStep).toBe(4);
    await salvaImpostazioni(db, { enabledExercises: ['ASC', 'NOM', 'SCR'] });
    expect((await progressoParola(db, w.id))?.ladderStep).toBe(5);
  });
});

describe('parole', () => {
  it('propone le sillabe e crea il progresso iniziale', async () => {
    const w = await parolaDiProva();
    expect(w.syllables).toEqual(['caf', 'fè']);
    expect(await progressoParola(db, w.id)).toMatchObject({ box: 1, dueAt: 0, ladderStep: 1 });
  });

  it('accetta sillabe corrette dal caregiver e rifiuta quelle incoerenti', async () => {
    const w = await parolaDiProva({ text: 'farmacia', syllables: ['far', 'ma', 'ci', 'a'] });
    expect(w.syllables).toEqual(['far', 'ma', 'ci', 'a']);
    await expect(parolaDiProva({ text: 'pane', syllables: ['pa', 'na'] })).rejects.toBeInstanceOf(
      SillabeNonValide,
    );
  });

  it('riproduce le sillabe se cambia il testo', async () => {
    const w = await parolaDiProva();
    expect((await aggiornaParola(db, w.id, { text: 'gatto' })).syllables).toEqual(['gat', 'to']);
  });

  it('filtra in memoria le parole attive e per tema', async () => {
    const a = await parolaDiProva({ text: 'pane' });
    const b = await parolaDiProva({ text: 'acqua', themeId: 't2' });
    await impostaAttiva(db, a.id, false);
    expect((await paroleAttive(db)).map((w) => w.text)).toEqual(['acqua']);
    expect((await paroleDelTema(db, 't2')).map((w) => w.id)).toEqual([b.id]);
  });

  it('eliminando una parola toglie progresso e media, ma tiene i tentativi', async () => {
    const w = await parolaDiProva();
    await registraTentativo(db, tentativo(w.id, '2026-12-21T10:00'));
    await eliminaParola(db, w.id);
    expect(await progressoParola(db, w.id)).toBeUndefined();
    expect(await leggiMedia(db, w.imageId)).toBeUndefined();
    expect(await tentativiDellaParola(db, w.id)).toHaveLength(1);
  });

  it('non elimina un media usato anche da un’altra parola', async () => {
    const w = await parolaDiProva();
    await aggiungiParola(db, {
      text: 'tazzina',
      themeId: 't1',
      imageId: w.imageId,
      kind: 'noun',
      active: true,
    });
    await eliminaParola(db, w.id);
    expect(await leggiMedia(db, w.imageId)).toBeDefined();
  });

  it('considera in uso i media delle sorprese (FB-7)', async () => {
    const m = await salvaMedia(db, 'image', new Blob(['sorpresa'], { type: 'image/webp' }));
    expect((await mediaInUso(db)).has(m.id)).toBe(false);
    await salvaImpostazioni(db, { surprises: [{ id: 's1', mediaId: m.id, kind: 'image' }] });
    expect((await mediaInUso(db)).has(m.id)).toBe(true);
  });

  it('eliminando una parola si tolgono le frasi che la usano e il loro audio (I3)', async () => {
    const verbo = await parolaDiProva({ text: 'bere', kind: 'verb' });
    const chi = await parolaDiProva({ text: 'mamma', kind: 'name' });
    const voce = await salvaMedia(db, 'audio', new Blob(['frase'], { type: 'audio/webm' }));
    await db.sentences.add({
      id: 'f1',
      verbId: verbo.id,
      agentId: chi.id,
      objectId: chi.id,
      text: 'La mamma beve',
      audioId: voce.id,
    });
    await db.dialogues.add({
      id: 'd1',
      title: 'Al bar',
      lines: [{ who: 'lei', text: 'Ciao', audioId: voce.id }],
    });
    await eliminaParola(db, chi.id);
    expect(await db.sentences.count()).toBe(0);
    // L'audio serve ancora al dialogo: resta.
    expect(await leggiMedia(db, voce.id)).toBeDefined();
    await db.dialogues.clear();
    await eliminaParola(db, verbo.id);
    expect((await mediaInUso(db)).has(voce.id)).toBe(false);
  });

  it('eliminando una foto sbagliata di una frase, la frase resta senza (I3)', async () => {
    const verbo = await parolaDiProva({ text: 'lavare', kind: 'verb' });
    const chi = await parolaDiProva({ text: 'mamma', kind: 'name' });
    const cane = await parolaDiProva({ text: 'cane', kind: 'noun' });
    await db.sentences.add({
      id: 'f1',
      verbId: verbo.id,
      agentId: chi.id,
      objectId: chi.id,
      text: 'La mamma lava',
      agentFoilIds: [cane.id],
      objectFoilIds: [cane.id],
    });
    await eliminaParola(db, cane.id);
    expect(await db.sentences.get('f1')).toMatchObject({ agentFoilIds: [], objectFoilIds: [] });
  });

  it('sostituendo la foto elimina quella vecchia', async () => {
    const w = await parolaDiProva();
    const nuova = await salvaMedia(db, 'image', new Blob(['nuova'], { type: 'image/webp' }));
    await aggiornaParola(db, w.id, { imageId: nuova.id });
    expect(await leggiMedia(db, w.imageId)).toBeUndefined();
    expect(await leggiMedia(db, nuova.id)).toBeDefined();
  });

  describe('registrazioni delle sillabe (decisione J7)', () => {
    const audio = (n: string) => salvaMedia(db, 'audio', new Blob([n], { type: 'audio/ogg' }));

    it('correggendo le sillabe restano solo quelle uguali, le altre si eliminano', async () => {
      const [b, c] = [await audio('chie'), await audio('re')];
      const w = await parolaDiProva({
        text: 'bicchiere',
        syllables: ['bic', 'chie', 're'],
        audioSyllableIds: [null, b.id, c.id],
      });
      expect(await mediaInUso(db)).toContain(c.id);
      const dopo = await aggiornaParola(db, w.id, { syllables: ['bic', 'chie', 'r', 'e'] });
      expect(dopo.audioSyllableIds).toEqual([null, b.id, null, null]);
      expect(await leggiMedia(db, b.id)).toBeDefined();
      expect(await leggiMedia(db, c.id)).toBeUndefined();
    });

    it('le registrazioni mandate dall’editor si salvano così come sono', async () => {
      const [b, c] = [await audio('ne'), await audio('ne-2')];
      const w = await parolaDiProva({
        text: 'pane',
        syllables: ['pa', 'ne'],
        audioSyllableIds: [null, b.id],
      });
      const dopo = await aggiornaParola(db, w.id, { audioSyllableIds: [null, c.id] });
      expect(dopo.audioSyllableIds).toEqual([null, c.id]);
      expect(await leggiMedia(db, b.id)).toBeUndefined();
    });

    it('eliminando la parola si eliminano anche le sue sillabe', async () => {
      const b = await audio('ne');
      const w = await parolaDiProva({
        text: 'pane',
        syllables: ['pa', 'ne'],
        audioSyllableIds: [null, b.id],
      });
      await eliminaParola(db, w.id);
      expect(await leggiMedia(db, b.id)).toBeUndefined();
    });
  });
});

describe('temi', () => {
  it('aggiunge in fondo e mantiene l’ordine', async () => {
    await aggiungiTema(db, 'Famiglia');
    await aggiungiTema(db, 'Casa');
    expect((await elencoTemi(db)).map((t) => [t.name, t.order])).toEqual([
      ['Famiglia', 0],
      ['Casa', 1],
    ]);
  });

  it('elimina solo un tema vuoto', async () => {
    const pieno = await aggiungiTema(db, 'Cibo');
    const vuoto = await aggiungiTema(db, 'Vuoto');
    await parolaDiProva({ themeId: pieno.id });
    expect(await eliminaTema(db, pieno.id)).toBe(false);
    expect(await eliminaTema(db, vuoto.id)).toBe(true);
    expect((await elencoTemi(db)).map((t) => t.name)).toEqual(['Cibo']);
  });
});

describe('temi iniziali e ordine (C4, CARE-3)', () => {
  it('crea i temi di partenza solo se non ce ne sono', async () => {
    await creaTemiIniziali(db, ['Famiglia', 'Casa']);
    await creaTemiIniziali(db, ['Altro']);
    expect((await elencoTemi(db)).map((t) => t.name)).toEqual(['Famiglia', 'Casa']);
  });

  it('sposta un tema su e giù, senza uscire dai bordi', async () => {
    await creaTemiIniziali(db, ['A', 'B', 'C']);
    const [a, , c] = await elencoTemi(db);
    await spostaTema(db, c?.id ?? '', -1);
    expect((await elencoTemi(db)).map((t) => t.name)).toEqual(['A', 'C', 'B']);
    await spostaTema(db, a?.id ?? '', -1);
    expect((await elencoTemi(db)).map((t) => t.name)).toEqual(['A', 'C', 'B']);
  });
});

describe('tentativi (EX-1, NAME-4)', () => {
  it('salva il tentativo e aggiorna il progresso', async () => {
    const w = await parolaDiProva();
    const esito = await registraTentativo(db, tentativo(w.id, '2026-12-21T10:00'));
    expect(esito.tentativo.id).toBeTruthy();
    expect(esito.progresso).toMatchObject({ box: 2, daysSaidUnaided: ['2026-12-21'] });
    expect(await tentativiDellaSessione(db, 's1')).toHaveLength(1);
  });

  it('segnala la conquista solo al terzo giorno', async () => {
    const w = await parolaDiProva();
    const esiti = [];
    for (const g of ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']) {
      esiti.push((await registraTentativo(db, tentativo(w.id, `${g}T10:00`))).nuovaConquista);
    }
    expect(esiti).toEqual([false, false, true, false]);
  });

  it('registra anche i tentativi COG senza parola', async () => {
    const esito = await registraTentativo(
      db,
      tentativo(undefined, '2026-12-21T10:00', { exercise: 'COG-SEQ' }),
    );
    expect(esito.progresso).toBeUndefined();
    expect(esito.nuovaConquista).toBe(false);
  });

  it('calcola il livello dell’esercizio', async () => {
    const w = await parolaDiProva();
    for (let i = 0; i < 10; i++)
      await registraTentativo(db, tentativo(w.id, `2026-12-21T10:${String(i).padStart(2, '0')}`));
    expect(await livelloEsercizio(db, 'NOM')).toBe(2);
    expect(await livelloEsercizio(db, 'ASC')).toBe(1);
  });
});

describe('progressi', () => {
  it('propone solo le parole attive in scadenza, prima le più difficili', async () => {
    const facile = await parolaDiProva({ text: 'pane' });
    const difficile = await parolaDiProva({ text: 'acqua' });
    const spenta = await parolaDiProva({ text: 'sale' });
    await impostaAttiva(db, spenta.id, false);
    await registraTentativo(db, tentativo(facile.id, '2026-12-21T10:00')); // scatola 2, domani
    expect((await paroleDaRipassare(db, ora('2026-12-21T12:00'))).map((w) => w.text)).toEqual([
      'acqua',
    ]);
    expect((await paroleDaRipassare(db, ora('2026-12-22T08:00'))).map((w) => w.id)).toEqual([
      difficile.id,
      facile.id,
    ]);
  });

  it('ricalcolaTutto rigenera i progressi e toglie quelli orfani', async () => {
    const w = await parolaDiProva();
    await registraTentativo(db, tentativo(w.id, '2026-12-21T10:00'));
    await db.wordProgress.clear();
    await db.wordProgress.put({
      wordId: 'sparita',
      box: 1,
      dueAt: 0,
      daysSaidUnaided: [],
      ladderStep: 1,
    });
    await ricalcolaTutto(db);
    expect(await progressoParola(db, w.id)).toMatchObject({ box: 2 });
    expect(await progressoParola(db, 'sparita')).toBeUndefined();
  });
});

describe('sessioni', () => {
  it('inizia, aggiorna il tempo attivo e chiude', async () => {
    const s = await iniziaSessione(db, ['ASC', 'NOM'], ora('2026-12-21T10:00'));
    await aggiornaTempoAttivo(db, s.id, 60_000);
    expect((await tutteLeSessioni(db))[0]?.activeMs).toBe(60_000);
    await chiudiSessione(db, s.id, {
      endedAt: ora('2026-12-21T10:20'),
      activeMs: 900_000,
      mood: 3,
    });
    expect((await tutteLeSessioni(db))[0]).toMatchObject({ activeMs: 900_000, mood: 3 });
  });

  it('trova le sessioni da una certa data', async () => {
    await iniziaSessione(db, ['NOM'], ora('2026-12-14T10:00'));
    await iniziaSessione(db, ['NOM'], ora('2026-12-21T10:00'));
    expect(await sessioniDal(db, ora('2026-12-21T00:00'))).toHaveLength(1);
  });
});

describe('sequenze (COG-3)', () => {
  async function passo(nome: string) {
    const img = await salvaMedia(db, 'image', new Blob([nome], { type: 'image/webp' }));
    return { imageId: img.id, label: nome };
  }

  it('si aggiungono, si elencano per titolo e si eliminano con i loro media', async () => {
    const [uno, due, tre] = [await passo('uno'), await passo('due'), await passo('tre')];
    const b = await aggiungiSequenza(db, { title: 'Vestirsi', steps: [uno, due, tre] });
    await aggiungiSequenza(db, { title: 'Apparecchiare', steps: [uno] });
    expect((await elencoSequenze(db)).map((s) => s.title)).toEqual(['Apparecchiare', 'Vestirsi']);
    await eliminaSequenza(db, b.id);
    // La prima foto resta: la usa ancora l'altra sequenza.
    expect(await leggiMedia(db, uno.imageId)).toBeDefined();
    expect(await leggiMedia(db, due.imageId)).toBeUndefined();
  });

  it('modificandola elimina le foto tolte', async () => {
    const [uno, due, tre] = [await passo('uno'), await passo('due'), await passo('tre')];
    const s = await aggiungiSequenza(db, { title: 'Vestirsi', steps: [uno, due, tre] });
    await aggiornaSequenza(db, s.id, { title: 'Vestirsi', steps: [uno, due] });
    expect((await leggiSequenza(db, s.id))?.steps).toHaveLength(2);
    expect(await leggiMedia(db, tre.imageId)).toBeUndefined();
  });
});
