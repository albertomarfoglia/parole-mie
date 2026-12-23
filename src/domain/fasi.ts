/**
 * Fasi del programma (§7.3, PATH-3). Una fase sbloccata non chiude le precedenti: i suoi
 * esercizi si aggiungono a quelli delle fasi prima. Lo sblocco lo conferma sempre il caregiver;
 * la soglia di parole conquistate è solo una proposta, il logopedista può decidere prima.
 *
 * Gli esercizi cognitivi della fase si attivano solo dopo il parere del logopedista o del
 * neuropsicologo (COG-5): fuori da quel caso non compaiono mai.
 */
import type { ExerciseCode, Settings } from './types';

export type Fase = Settings['phase'];

export const FASI: readonly Fase[] = [1, 2, 3, 4];

/** Esercizi di linguaggio che ogni fase aggiunge. */
export const LINGUAGGIO_DELLA_FASE: Readonly<Record<Fase, readonly ExerciseCode[]>> = {
  1: ['ASC', 'NOM'],
  2: ['LEG', 'SCR', 'SIL'],
  3: ['AZI', 'FRA'],
  4: ['DIA'],
};

/** Esercizi cognitivi che ogni fase aggiunge (COG-5: solo con il parere del professionista). */
export const COGNITIVI_DELLA_FASE: Readonly<Record<Fase, readonly ExerciseCode[]>> = {
  1: [],
  2: ['COG-SEQ', 'COG-ORD'],
  3: ['COG-ASF', 'COG-NBK'],
  4: [],
};

/** Parole conquistate con cui si propone di sbloccare la fase (proposta da tarare, §7.3). */
export const PAROLE_PER_SBLOCCO: Readonly<Partial<Record<Fase, number>>> = { 2: 20, 3: 40 };

/** Esercizi disponibili fino alla fase indicata, nell'ordine delle fasi. */
export function eserciziFinoAllaFase(fase: Fase, cognitiviApprovati: boolean): ExerciseCode[] {
  return FASI.filter((f) => f <= fase).flatMap((f) => [
    ...LINGUAGGIO_DELLA_FASE[f],
    ...(cognitiviApprovati ? COGNITIVI_DELLA_FASE[f] : []),
  ]);
}

export function eCognitivo(e: ExerciseCode): boolean {
  return e.startsWith('COG-');
}

export interface ProssimaTappa {
  fase: Fase;
  /** Parole conquistate richieste; assente se la fase si sblocca solo su decisione. */
  soglia?: number;
  /** Parole che mancano alla soglia (0 se raggiunta). */
  mancano?: number;
  /** La soglia è raggiunta: il caregiver può confermare lo sblocco. */
  pronta: boolean;
}

/** La fase dopo quella attuale, con quante parole mancano. `undefined` all'ultima fase. */
export function prossimaTappa(fase: Fase, conquistate: number): ProssimaTappa | undefined {
  const successiva = FASI.find((f) => f > fase);
  if (successiva === undefined) return undefined;
  const soglia = PAROLE_PER_SBLOCCO[successiva];
  if (soglia === undefined) return { fase: successiva, pronta: false };
  const mancano = Math.max(0, soglia - conquistate);
  return { fase: successiva, soglia, mancano, pronta: mancano === 0 };
}

/**
 * Impostazioni dopo lo sblocco di una fase confermato dal caregiver: si aggiungono gli esercizi
 * nuovi e si tengono quelli che il caregiver aveva già scelto, compresi quelli spenti a mano.
 */
export function sbloccaFase(
  s: Pick<Settings, 'phase' | 'enabledExercises' | 'cogApproved'>,
  nuova: Fase,
): Pick<Settings, 'phase' | 'enabledExercises'> {
  if (nuova <= s.phase) return { phase: s.phase, enabledExercises: [...s.enabledExercises] };
  const nuovi = FASI.filter((f) => f > s.phase && f <= nuova).flatMap((f) => [
    ...LINGUAGGIO_DELLA_FASE[f],
    ...(s.cogApproved ? COGNITIVI_DELLA_FASE[f] : []),
  ]);
  return {
    phase: nuova,
    enabledExercises: [...new Set([...s.enabledExercises, ...nuovi])],
  };
}

/** Esercizi cognitivi da aggiungere quando il caregiver conferma il parere del professionista. */
export function approvaCognitivi(
  s: Pick<Settings, 'phase' | 'enabledExercises'>,
): Pick<Settings, 'cogApproved' | 'enabledExercises'> {
  const cognitivi = FASI.filter((f) => f <= s.phase).flatMap((f) => COGNITIVI_DELLA_FASE[f]);
  return {
    cogApproved: true,
    enabledExercises: [...new Set([...s.enabledExercises, ...cognitivi])],
  };
}
