/**
 * Tipi del modello dati (SPEC §11). Solo tipi: nessuna dipendenza da UI o da Dexie.
 */

export const EXERCISE_CODES = [
  'ASC',
  'NOM',
  'LEG',
  'SCR',
  'SIL',
  'AZI',
  'FRA',
  'DIA',
  'RIT',
  'COG-ASF',
  'COG-SEQ',
  'COG-NBK',
  'COG-ORD',
] as const;

export type ExerciseCode = (typeof EXERCISE_CODES)[number];

export type HintMode = 'prova' | 'facile';

export interface Word {
  /** uuid */
  id: string;
  /** es. "caffè" */
  text: string;
  /** es. ["caf", "fè"] (SYL-1) */
  syllables: string[];
  themeId: string;
  /** -> Media */
  imageId: string;
  /** -> Media, voce del caregiver */
  audioWordId?: string;
  audioFirstSyllableId?: string;
  /**
   * -> Media, una registrazione per sillaba, nello stesso ordine di `syllables` (EX-RIT, SYL-2,
   * decisione J7). Facoltative; la prima sillaba usa `audioFirstSyllableId`, quindi al posto 0
   * c'è sempre `null`, come per una sillaba non registrata.
   */
  audioSyllableIds?: (string | null)[];
  /** -> Media, per EX-AZI (verbi) */
  videoId?: string;
  kind: 'noun' | 'verb' | 'name';
  /** Non indicizzabile in IndexedDB: si filtra in memoria (decisione D6). */
  active: boolean;
  createdAt: number;
}

export interface Theme {
  id: string;
  name: string;
  imageId?: string;
  order: number;
}

export interface Media {
  id: string;
  kind: 'image' | 'audio' | 'video';
  mime: string;
  blob: Blob;
}

/** Per COG-ORD. */
export interface Sequence {
  id: string;
  title: string;
  steps: { imageId: string; audioId?: string; label: string }[];
}

/** Per EX-FRA, «Chi fa cosa» (decisione I3). */
export interface Sentence {
  id: string;
  /** -> Word di tipo 'verb' */
  verbId: string;
  /** -> Word di tipo 'name': chi fa l'azione */
  agentId: string;
  /** -> Word: su che cosa */
  objectId: string;
  /** es. "La mamma cucina la pasta" */
  text: string;
  /** -> Media, la frase intera */
  audioId?: string;
  /**
   * -> Word: foto sbagliate per il «chi», scelte dal caregiver perché non ci siano dubbi
   * (il cane non lava la maglietta). Da 1 a 2; senza, la frase non va negli esercizi (I3).
   */
  agentFoilIds?: string[];
  /** -> Word: foto sbagliate per il «cosa» (il sole non si lava), da 1 a 2 (I3). */
  objectFoilIds?: string[];
}

/** Una battuta di un dialogo: dell'«altro» o della paziente («lei»), che la ripete. */
export interface DialogueLine {
  who: 'altro' | 'lei';
  text: string;
  /** -> Media */
  audioId?: string;
}

/** Per EX-DIA (SCR-1, decisione I4): da 2 a 4 battute. */
export interface Dialogue {
  id: string;
  title: string;
  /** -> Media */
  imageId?: string;
  lines: DialogueLine[];
}

/** Impegno dell'agenda illustrata (COG-4, decisione I8). */
export interface AgendaItem {
  id: string;
  /** "10:30" */
  time: string;
  /** "2026-12-28": una volta sola. */
  date?: string;
  /** 1 = lunedì … 7 = domenica: ogni settimana in questi giorni. */
  weekdays?: number[];
  label: string;
  /** -> Media */
  imageId?: string;
  /** -> Media */
  audioId?: string;
}

export interface Attempt {
  id: string;
  /** Assente per esercizi COG non legati a una parola. */
  wordId?: string;
  sessionId: string;
  exercise: ExerciseCode;
  level: 1 | 2 | 3;
  hintMode: HintMode;
  at: number;
  hintsUsed: 0 | 1 | 2 | 3;
  result: 'said' | 'again';
  source: 'self' | 'asr' | 'caregiver';
  asrConfidence?: number;
  durationMs: number;
}

export interface Session {
  id: string;
  startedAt: number;
  endedAt?: number;
  /** Esclude le pause oltre 60 s senza interazione. */
  activeMs: number;
  exercises: ExerciseCode[];
  mood?: 1 | 2 | 3;
}

/** Derivato, ricalcolabile dagli Attempt. */
export interface WordProgress {
  wordId: string;
  /** Leitner */
  box: 1 | 2 | 3 | 4 | 5;
  dueAt: number;
  /** Date ISO; "conquistata" a 3 (PROG-2). */
  daysSaidUnaided: string[];
  ladderStep: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface Settings {
  pinHash: string;
  patientName: string;
  /** Per i testi rivolti alla paziente: «Brava!» / «Bravo!» (decisione C2). */
  patientGender: 'f' | 'm';
  greetingAudioId?: string;
  dailyGoalMin: number;
  sessionSize: number;
  hintsEnabled: boolean;
  defaultHintMode: HintMode;
  enabledExercises: ExerciseCode[];
  phase: 1 | 2 | 3 | 4;
  praiseAudioIds: string[];
  soundsOn: boolean;
  /** Riconoscimento vocale (M4), spento di default. */
  asrEnabled: boolean;
  asrThreshold: number;
  /** es. "17:30" */
  reminderTime?: string;
  /** Ultima esportazione del backup (ms), per il promemoria settimanale (§14). */
  lastBackupAt?: number;
  /** Il caregiver ha confermato il parere del logopedista o del neuropsicologo (COG-5). */
  cogApproved: boolean;
  /** Termometro dell'umore a fine sessione (FB-8); la paziente può sempre saltarlo. */
  moodEnabled: boolean;
  /** «Allenati» fa prima scegliere un tema (HOME-4, decisione H6). */
  themeChoice: boolean;
  /** «Allenati» fa prima scegliere un gruppo di esercizi (HOME-5, decisione K1). */
  exerciseChoice: boolean;
  /** Sorprese scelte dal caregiver, mostrate una alla volta nell'ordine (FB-7, H7). */
  surprises: Surprise[];
}

/** Una foto o una canzone che arriva quando la paziente raggiunge i 4 giorni della settimana. */
export interface Surprise {
  id: string;
  /** -> Media, immagine o audio. */
  mediaId: string;
  kind: 'image' | 'audio';
  /** Quando è stata mostrata (ms); assente se deve ancora arrivare. */
  shownAt?: number;
}
