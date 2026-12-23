import { completaImpostazioni } from '../../domain/impostazioni';
import type { Settings } from '../../domain/types';
import { SETTINGS_KEY, type ParoleMieDB } from '../db';
import { ricalcolaTutto } from './progressi';

/** Impostazioni sempre complete: i campi mancanti prendono il valore predefinito. */
export async function leggiImpostazioni(db: ParoleMieDB): Promise<Settings> {
  return completaImpostazioni(await db.settings.get(SETTINGS_KEY));
}

/**
 * Salva le modifiche. Se cambiano gli esercizi attivi, i gradini della scala si ricalcolano
 * (i gradini senza esercizio attivo si saltano, PATH-1).
 */
export async function salvaImpostazioni(
  db: ParoleMieDB,
  modifiche: Partial<Settings>,
): Promise<Settings> {
  return db.transaction('rw', [db.settings, db.words, db.attempts, db.wordProgress], async () => {
    const prima = await leggiImpostazioni(db);
    const dopo: Settings = { ...prima, ...modifiche };
    await db.settings.put(dopo, SETTINGS_KEY);
    const stessi =
      prima.enabledExercises.length === dopo.enabledExercises.length &&
      prima.enabledExercises.every((e) => dopo.enabledExercises.includes(e));
    if (!stessi) await ricalcolaTutto(db);
    return dopo;
  });
}
