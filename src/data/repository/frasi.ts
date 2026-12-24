/**
 * Frasi di «Chi fa cosa» (EX-FRA, decisione I3): verbo + chi + cosa, con il testo coniugato
 * e la voce del caregiver che legge la frase intera. L'audio non più usato si elimina.
 */
import type { Sentence } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { eliminaMediaNonUsati, tabelleDeiMedia } from './media';

export type DatiFrase = Omit<Sentence, 'id'>;

export async function elencoFrasi(db: ParoleMieDB): Promise<Sentence[]> {
  const tutte = await db.sentences.toArray();
  return tutte.sort((a, b) => a.text.localeCompare(b.text, 'it'));
}

export async function leggiFrase(db: ParoleMieDB, id: string): Promise<Sentence | undefined> {
  return db.sentences.get(id);
}

export async function aggiungiFrase(db: ParoleMieDB, dati: DatiFrase): Promise<Sentence> {
  const f: Sentence = { id: nuovoId(), ...dati };
  await db.sentences.add(f);
  return f;
}

export async function aggiornaFrase(db: ParoleMieDB, id: string, dati: DatiFrase): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.sentences.get(id);
    await db.sentences.put({ id, ...dati });
    await eliminaMediaNonUsati(db, [prima?.audioId]);
  });
}

export async function eliminaFrase(db: ParoleMieDB, id: string): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.sentences.get(id);
    await db.sentences.delete(id);
    await eliminaMediaNonUsati(db, [prima?.audioId]);
  });
}
