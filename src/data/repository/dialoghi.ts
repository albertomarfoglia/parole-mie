/**
 * Dialoghi personali (EX-DIA, SCR-1, decisione I4): titolo, foto facoltativa e da 2 a 4
 * battute con testo e voce. La foto e gli audio non più usati si eliminano.
 */
import type { Dialogue } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { eliminaMediaNonUsati, tabelleDeiMedia } from './media';

export type DatiDialogo = Omit<Dialogue, 'id'>;

function mediaDi(d: Dialogue | undefined): (string | undefined)[] {
  return [d?.imageId, ...(d?.lines ?? []).map((b) => b.audioId)];
}

export async function elencoDialoghi(db: ParoleMieDB): Promise<Dialogue[]> {
  const tutti = await db.dialogues.toArray();
  return tutti.sort((a, b) => a.title.localeCompare(b.title, 'it'));
}

export async function leggiDialogo(db: ParoleMieDB, id: string): Promise<Dialogue | undefined> {
  return db.dialogues.get(id);
}

export async function aggiungiDialogo(db: ParoleMieDB, dati: DatiDialogo): Promise<Dialogue> {
  const d: Dialogue = { id: nuovoId(), ...dati };
  await db.dialogues.add(d);
  return d;
}

export async function aggiornaDialogo(
  db: ParoleMieDB,
  id: string,
  dati: DatiDialogo,
): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.dialogues.get(id);
    await db.dialogues.put({ id, ...dati });
    await eliminaMediaNonUsati(db, mediaDi(prima));
  });
}

export async function eliminaDialogo(db: ParoleMieDB, id: string): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.dialogues.get(id);
    await db.dialogues.delete(id);
    await eliminaMediaNonUsati(db, mediaDi(prima));
  });
}
