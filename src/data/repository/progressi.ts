import { daRipassare } from '../../domain/leitner';
import { ricalcolaProgresso } from '../../domain/progresso';
import type { ExerciseCode, Word, WordProgress } from '../../domain/types';
import type { ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';

export async function progressoParola(
  db: ParoleMieDB,
  wordId: string,
): Promise<WordProgress | undefined> {
  return db.wordProgress.get(wordId);
}

/** Ricalcola e salva il progresso di una parola dai suoi tentativi. */
export async function ricalcolaParola(
  db: ParoleMieDB,
  wordId: string,
  eserciziAttivi: readonly ExerciseCode[],
): Promise<WordProgress> {
  const tentativi = await db.attempts.where('wordId').equals(wordId).toArray();
  const progresso = ricalcolaProgresso(wordId, tentativi, eserciziAttivi);
  await db.wordProgress.put(progresso);
  return progresso;
}

/**
 * Rigenera tutti i dati derivati dai tentativi: dopo un'importazione del backup
 * o un cambio degli esercizi attivi. Toglie i progressi di parole che non esistono più.
 */
export async function ricalcolaTutto(db: ParoleMieDB): Promise<void> {
  await db.transaction('rw', [db.settings, db.words, db.attempts, db.wordProgress], async () => {
    const { enabledExercises } = await leggiImpostazioni(db);
    const parole = await db.words.toArray();
    const ids = new Set(parole.map((p) => p.id));
    const orfani = (await db.wordProgress.toCollection().primaryKeys()).filter(
      (id) => !ids.has(id),
    );
    await db.wordProgress.bulkDelete(orfani);
    for (const p of parole) await ricalcolaParola(db, p.id, enabledExercises);
  });
}

/** Parole attive da ripassare adesso, prima le più difficili (NAME-6). */
export async function paroleDaRipassare(db: ParoleMieDB, now: number): Promise<Word[]> {
  const parole = (await db.words.toArray()).filter((w) => w.active);
  const progressi = await db.wordProgress.bulkGet(parole.map((w) => w.id));
  const perId = new Map(parole.map((w) => [w.id, w]));
  const pronti = daRipassare(
    progressi.filter((p): p is WordProgress => p !== undefined),
    now,
  );
  return pronti.flatMap((p) => perId.get(p.wordId) ?? []);
}
