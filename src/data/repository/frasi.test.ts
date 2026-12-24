import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ParoleMieDB } from '../db';
import { aggiornaFrase, aggiungiFrase, elencoFrasi, eliminaFrase, leggiFrase } from './frasi';
import { leggiMedia, salvaMedia } from './media';

let db: ParoleMieDB;
beforeEach(() => {
  db = new ParoleMieDB(`frasi-${Math.random()}`);
});
afterEach(async () => {
  await db.delete();
});

const audio = () => new Blob(['voce'], { type: 'audio/ogg' });
const base = { verbId: 'v', agentId: 'a', objectId: 'o' };

describe('frasi di «Chi fa cosa» (EX-FRA, decisione I3)', () => {
  it('si aggiungono e si elencano in ordine alfabetico', async () => {
    await aggiungiFrase(db, { ...base, text: 'Papà beve il tè' });
    const f = await aggiungiFrase(db, { ...base, text: 'La mamma cucina la pasta' });
    expect((await elencoFrasi(db)).map((x) => x.text)).toEqual([
      'La mamma cucina la pasta',
      'Papà beve il tè',
    ]);
    expect(await leggiFrase(db, f.id)).toEqual(f);
  });

  it('un audio sostituito o di una frase eliminata si cancella', async () => {
    const primo = await salvaMedia(db, 'audio', audio());
    const f = await aggiungiFrase(db, { ...base, text: 'Frase', audioId: primo.id });
    const secondo = await salvaMedia(db, 'audio', audio());
    await aggiornaFrase(db, f.id, { ...base, text: 'Frase', audioId: secondo.id });
    expect(await leggiMedia(db, primo.id)).toBeUndefined();
    expect(await leggiMedia(db, secondo.id)).toBeDefined();
    await eliminaFrase(db, f.id);
    expect(await leggiMedia(db, secondo.id)).toBeUndefined();
    expect(await elencoFrasi(db)).toEqual([]);
  });
});
