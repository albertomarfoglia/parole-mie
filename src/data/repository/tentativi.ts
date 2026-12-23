import { eNuovaConquista } from '../../domain/conquista';
import { livelloCorrente, type Livello } from '../../domain/livelli';
import type { Attempt, ExerciseCode, WordProgress } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';
import { ricalcolaParola } from './progressi';

export interface EsitoTentativo {
  tentativo: Attempt;
  /** Progresso della parola dopo il tentativo; assente per gli esercizi COG senza parola. */
  progresso?: WordProgress;
  /** La parola è appena diventata conquistata: festa grande (FB-3). */
  nuovaConquista: boolean;
}

/**
 * Registra un tentativo (EX-1, NAME-4) e aggiorna il progresso della parola,
 * nella stessa transazione: o si salvano entrambi o nessuno.
 */
export async function registraTentativo(
  db: ParoleMieDB,
  dati: Omit<Attempt, 'id'>,
): Promise<EsitoTentativo> {
  return db.transaction('rw', [db.attempts, db.wordProgress, db.settings], async () => {
    const tentativo: Attempt = { ...dati, id: nuovoId() };
    await db.attempts.add(tentativo);
    if (tentativo.wordId === undefined) return { tentativo, nuovaConquista: false };

    const prima = await db.wordProgress.get(tentativo.wordId);
    const { enabledExercises } = await leggiImpostazioni(db);
    const progresso = await ricalcolaParola(db, tentativo.wordId, enabledExercises);
    return {
      tentativo,
      progresso,
      nuovaConquista: eNuovaConquista(prima?.daysSaidUnaided ?? [], progresso.daysSaidUnaided),
    };
  });
}

export async function tentativiDellaSessione(
  db: ParoleMieDB,
  sessionId: string,
): Promise<Attempt[]> {
  return db.attempts.where('sessionId').equals(sessionId).sortBy('at');
}

export async function tentativiDellaParola(db: ParoleMieDB, wordId: string): Promise<Attempt[]> {
  return db.attempts.where('wordId').equals(wordId).sortBy('at');
}

/** Livello attuale di un esercizio (EX-2, EX-3), ricalcolato dai suoi tentativi. */
export async function livelloEsercizio(db: ParoleMieDB, esercizio: ExerciseCode): Promise<Livello> {
  return livelloCorrente(await db.attempts.where('exercise').equals(esercizio).toArray());
}
