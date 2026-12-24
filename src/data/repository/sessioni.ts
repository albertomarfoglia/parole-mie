import type { ExerciseCode, Session } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';

export async function iniziaSessione(
  db: ParoleMieDB,
  exercises: ExerciseCode[],
  now: number = Date.now(),
): Promise<Session> {
  const sessione: Session = { id: nuovoId(), startedAt: now, activeMs: 0, exercises };
  await db.sessions.add(sessione);
  return sessione;
}

/** Salva il tempo attivo man mano: se l'app si chiude, i minuti fatti restano. */
export async function aggiornaTempoAttivo(
  db: ParoleMieDB,
  id: string,
  activeMs: number,
): Promise<void> {
  await db.sessions.update(id, { activeMs });
}

export async function chiudiSessione(
  db: ParoleMieDB,
  id: string,
  fine: { endedAt: number; activeMs: number; mood?: NonNullable<Session['mood']> },
): Promise<void> {
  await db.sessions.update(id, fine);
}

/** Termometro dell'umore a fine sessione (FB-8): si può cambiare finché la schermata è aperta. */
export async function salvaUmore(
  db: ParoleMieDB,
  id: string,
  mood: NonNullable<Session['mood']>,
): Promise<void> {
  await db.sessions.update(id, { mood });
}

/** Sessioni iniziate da `da` in poi (ms), dalla più vecchia. */
export async function sessioniDal(db: ParoleMieDB, da: number): Promise<Session[]> {
  return db.sessions.where('startedAt').aboveOrEqual(da).toArray();
}

export async function tutteLeSessioni(db: ParoleMieDB): Promise<Session[]> {
  return db.sessions.orderBy('startedAt').toArray();
}
