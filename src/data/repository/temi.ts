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
