import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ParoleMieDB } from '../db';
import {
  aggiornaDialogo,
  aggiungiDialogo,
  elencoDialoghi,
  eliminaDialogo,
  leggiDialogo,
} from './dialoghi';
import { leggiMedia, salvaMedia } from './media';

let db: ParoleMieDB;
beforeEach(() => {
  db = new ParoleMieDB(`dialoghi-${Math.random()}`);
});
afterEach(async () => {
  await db.delete();
});

const blob = (tipo: string) => new Blob(['x'], { type: tipo });

describe('dialoghi (EX-DIA, SCR-1)', () => {
  it('si aggiungono e si elencano per titolo', async () => {
    await aggiungiDialogo(db, { title: 'Dal medico', lines: [] });
    const d = await aggiungiDialogo(db, { title: 'Al bar', lines: [] });
    expect((await elencoDialoghi(db)).map((x) => x.title)).toEqual(['Al bar', 'Dal medico']);
    expect(await leggiDialogo(db, d.id)).toEqual(d);
  });

  it('foto e audio tolti o di un dialogo eliminato si cancellano', async () => {
    const foto = await salvaMedia(db, 'image', blob('image/webp'));
    const a1 = await salvaMedia(db, 'audio', blob('audio/ogg'));
    const a2 = await salvaMedia(db, 'audio', blob('audio/ogg'));
    const d = await aggiungiDialogo(db, {
      title: 'Al bar',
      imageId: foto.id,
      lines: [
        { who: 'altro', text: 'Buongiorno', audioId: a1.id },
        { who: 'lei', text: 'Un caffè', audioId: a2.id },
      ],
    });
    await aggiornaDialogo(db, d.id, {
      title: 'Al bar',
      lines: [
        { who: 'altro', text: 'Buongiorno', audioId: a1.id },
        { who: 'lei', text: 'Un caffè, per favore' },
      ],
    });
    expect(await leggiMedia(db, foto.id)).toBeUndefined();
    expect(await leggiMedia(db, a2.id)).toBeUndefined();
    expect(await leggiMedia(db, a1.id)).toBeDefined();
    await eliminaDialogo(db, d.id);
    expect(await leggiMedia(db, a1.id)).toBeUndefined();
  });
});
