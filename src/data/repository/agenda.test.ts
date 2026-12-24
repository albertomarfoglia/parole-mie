import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ParoleMieDB } from '../db';
import {
  aggiornaImpegno,
  aggiungiImpegno,
  elencoImpegni,
  eliminaImpegno,
  leggiImpegno,
} from './agenda';
import { leggiMedia, salvaMedia } from './media';

let db: ParoleMieDB;
beforeEach(() => {
  db = new ParoleMieDB(`agenda-${Math.random()}`);
});
afterEach(async () => {
  await db.delete();
});

const blob = (tipo: string) => new Blob(['x'], { type: tipo });

describe('agenda (COG-4)', () => {
  it('gli impegni si elencano in ordine di ora', async () => {
    await aggiungiImpegno(db, { time: '16:00', label: 'Logopedista', weekdays: [2] });
    const i = await aggiungiImpegno(db, { time: '09:30', label: 'Pastiglia', weekdays: [1, 2] });
    expect((await elencoImpegni(db)).map((x) => x.label)).toEqual(['Pastiglia', 'Logopedista']);
    expect(await leggiImpegno(db, i.id)).toEqual(i);
  });

  it('foto e audio tolti o di un impegno eliminato si cancellano', async () => {
    const foto = await salvaMedia(db, 'image', blob('image/webp'));
    const voce = await salvaMedia(db, 'audio', blob('audio/ogg'));
    const i = await aggiungiImpegno(db, {
      time: '10:00',
      label: 'Arriva Marta',
      date: '2026-12-25',
      imageId: foto.id,
      audioId: voce.id,
    });
    await aggiornaImpegno(db, i.id, {
      time: '10:00',
      label: 'Arriva Marta',
      date: '2026-12-25',
      audioId: voce.id,
    });
    expect(await leggiMedia(db, foto.id)).toBeUndefined();
    expect(await leggiMedia(db, voce.id)).toBeDefined();
    await eliminaImpegno(db, i.id);
    expect(await leggiMedia(db, voce.id)).toBeUndefined();
  });
});
