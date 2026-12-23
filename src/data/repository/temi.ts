import type { Theme } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { eliminaMediaNonUsati } from './media';

export async function aggiungiTema(
  db: ParoleMieDB,
  name: string,
  imageId?: string,
): Promise<Theme> {
  return db.transaction('rw', db.themes, async () => {
    const ultimo = await db.themes.orderBy('order').last();
    const tema: Theme = {
      id: nuovoId(),
      name,
      order: (ultimo?.order ?? -1) + 1,
      ...(imageId ? { imageId } : {}),
    };
    await db.themes.add(tema);
    return tema;
  });
}

export async function elencoTemi(db: ParoleMieDB): Promise<Theme[]> {
  return db.themes.orderBy('order').toArray();
}

export async function aggiornaTema(
  db: ParoleMieDB,
  id: string,
  modifiche: Partial<Omit<Theme, 'id'>>,
): Promise<void> {
  await db.themes.update(id, modifiche);
}

/** Si elimina solo un tema vuoto, per non lasciare parole senza tema. Restituisce se l'ha eliminato. */
export async function eliminaTema(db: ParoleMieDB, id: string): Promise<boolean> {
  return db.transaction(
    'rw',
    [db.themes, db.words, db.media, db.sequences, db.settings],
    async () => {
      if ((await db.words.where('themeId').equals(id).count()) > 0) return false;
      const tema = await db.themes.get(id);
      await db.themes.delete(id);
      await eliminaMediaNonUsati(db, [tema?.imageId]);
      return true;
    },
  );
}

/** Decisione C4: al primo accesso, se non ci sono temi, crea quelli di partenza. */
export async function creaTemiIniziali(db: ParoleMieDB, nomi: readonly string[]): Promise<void> {
  await db.transaction('rw', db.themes, async () => {
    if ((await db.themes.count()) > 0) return;
    await db.themes.bulkAdd(nomi.map((name, order) => ({ id: nuovoId(), name, order })));
  });
}

/** Scambia la posizione di un tema con quello sopra (-1) o sotto (+1). */
export async function spostaTema(db: ParoleMieDB, id: string, direzione: -1 | 1): Promise<void> {
  await db.transaction('rw', db.themes, async () => {
    const temi = await db.themes.orderBy('order').toArray();
    const i = temi.findIndex((t) => t.id === id);
    const j = i + direzione;
    const a = temi[i];
    const b = temi[j];
    if (!a || !b) return;
    await db.themes.bulkPut([
      { ...a, order: b.order },
      { ...b, order: a.order },
    ]);
  });
}
