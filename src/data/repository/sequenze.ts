/**
 * Sequenze per «Metti in ordine» (COG-ORD, COG-3): titolo e passi in ordine, ognuno con foto,
 * etichetta e audio facoltativo. Le foto e gli audio non più usati si eliminano.
 */
import type { Sequence } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { eliminaMediaNonUsati } from './media';

export type DatiSequenza = Omit<Sequence, 'id'>;

function mediaDi(s: Sequence | undefined): string[] {
  return (s?.steps ?? []).flatMap((p) => [p.imageId, ...(p.audioId ? [p.audioId] : [])]);
}

export async function elencoSequenze(db: ParoleMieDB): Promise<Sequence[]> {
  const tutte = await db.sequences.toArray();
  return tutte.sort((a, b) => a.title.localeCompare(b.title, 'it'));
}

export async function leggiSequenza(db: ParoleMieDB, id: string): Promise<Sequence | undefined> {
  return db.sequences.get(id);
}

export async function aggiungiSequenza(db: ParoleMieDB, dati: DatiSequenza): Promise<Sequence> {
  const s: Sequence = { id: nuovoId(), ...dati };
  await db.sequences.add(s);
  return s;
}

export async function aggiornaSequenza(
  db: ParoleMieDB,
  id: string,
  dati: DatiSequenza,
): Promise<void> {
  const prima = await db.sequences.get(id);
  await db.sequences.put({ id, ...dati });
  await eliminaMediaNonUsati(db, mediaDi(prima));
}

export async function eliminaSequenza(db: ParoleMieDB, id: string): Promise<void> {
  const prima = await db.sequences.get(id);
  await db.sequences.delete(id);
  await eliminaMediaNonUsati(db, mediaDi(prima));
}
