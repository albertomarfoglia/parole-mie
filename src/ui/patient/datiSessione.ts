/**
 * Dati per il generatore di sessione (PATH-2), letti dalla base dati. Li usano la sessione e
 * la scelta dell'esercizio (HOME-5), così le schede mostrano solo i gruppi che la sessione
 * saprebbe davvero preparare.
 */
import type { ParoleMieDB } from '../../data/db';
import { leggiImpostazioni } from '../../data/repository/impostazioni';
import { paroleAttive } from '../../data/repository/parole';
import { livelloEsercizio } from '../../data/repository/tentativi';
import { dialogoValido } from '../../domain/esercizi/dialogo';
import type { Livello } from '../../domain/livelli';
import type { DatiSessione } from '../../domain/sessione';
import type {
  Dialogue,
  ExerciseCode,
  Sentence,
  Sequence,
  Settings,
  Theme,
  Word,
  WordProgress,
} from '../../domain/types';

export interface DatiCaricati {
  impostazioni: Settings;
  /** Parole attive con foto. */
  parole: Word[];
  progressi: Map<string, WordProgress>;
  livelli: Partial<Record<ExerciseCode, Livello>>;
  sequenze: Map<string, Sequence>;
  frasi: Map<string, Sentence>;
  /** Solo i dialoghi validi (EX-DIA). */
  dialoghi: Map<string, Dialogue>;
  temi: Theme[];
  /** Senza tema né gruppo: li aggiunge chi li conosce. */
  dati: DatiSessione<Word>;
}

export async function caricaDatiSessione(db: ParoleMieDB, now: number): Promise<DatiCaricati> {
  const impostazioni = await leggiImpostazioni(db);
  const livelli: Partial<Record<ExerciseCode, Livello>> = {};
  for (const e of impostazioni.enabledExercises) livelli[e] = await livelloEsercizio(db, e);
  const parole = (await paroleAttive(db)).filter((w) => w.imageId);
  const lista = await db.wordProgress.bulkGet(parole.map((w) => w.id));
  const progressi = new Map(lista.flatMap((p) => (p ? [[p.wordId, p] as const] : [])));
  const riconosciute = new Set(
    (await db.attempts.where('exercise').equals('ASC').toArray()).flatMap((a) =>
      a.result === 'said' && a.wordId ? [a.wordId] : [],
    ),
  );
  const sequenze = new Map((await db.sequences.toArray()).map((q) => [q.id, q]));
  const frasi = new Map((await db.sentences.toArray()).map((f) => [f.id, f]));
  const temi = await db.themes.toArray();
  const dialoghi = new Map(
    (await db.dialogues.toArray()).filter(dialogoValido).map((d) => [d.id, d]),
  );
  return {
    impostazioni,
    parole,
    progressi,
    livelli,
    sequenze,
    frasi,
    dialoghi,
    temi,
    dati: {
      parole,
      progressi,
      livelli,
      eserciziAttivi: impostazioni.enabledExercises,
      parolePerSessione: impostazioni.sessionSize,
      riconosciute,
      now,
      fotoCognitive: parole.map((w) => w.imageId),
      sequenze: [...sequenze.values()].map((q) => ({ id: q.id, passi: q.steps.length })),
      frasi: [...frasi.values()],
      dialoghi: [...dialoghi.values()],
    },
  };
}
