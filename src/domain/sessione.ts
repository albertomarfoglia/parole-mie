/**
 * Generatore di sessione (PATH-2), secondo lo schema della SPEC §7.2:
 * 1. riscaldamento: «Ascolta e scegli» su parole già conquistate, per partire con un successo;
 * 2. nucleo: «Dillo tu» sulle parole in scadenza (NAME-6), adatte al livello (EX-2);
 * 3. secondo canale: «Leggi e abbina» o «Scrivi» (M2; per ora si salta);
 * 4. chiusura: una parola facile (FB-5, decisione F1).
 *
 * Con «Dillo tu» disattivato il nucleo usa «Ascolta e scegli». La stessa parola non compare
 * mai due volte di fila. Con poche parole la sessione si accorcia.
 */
import { mescola, type Casuale } from './casuale';
import { eConquistata } from './conquista';
import { preparaScelte, puoiAscoltare } from './esercizi/ascolta';
import { adatteAlLivello } from './esercizi/dilloTu';
import { daRipassare } from './leitner';
import type { Livello } from './livelli';
import type { Attempt, ExerciseCode, HintMode, Word, WordProgress } from './types';

export type ParolaSessione = Pick<Word, 'id' | 'text' | 'syllables' | 'themeId' | 'audioWordId'>;

export type FaseSessione = 'riscaldamento' | 'nucleo' | 'chiusura';

export type PassoSessione<T extends ParolaSessione = ParolaSessione> =
  | { esercizio: 'ASC'; fase: FaseSessione; parola: T; scelte: T[] }
  | { esercizio: 'NOM'; fase: FaseSessione; parola: T; modalita?: HintMode };

export interface DatiSessione<T extends ParolaSessione> {
  /** Parole attive con foto. */
  parole: readonly T[];
  progressi: ReadonlyMap<
    string,
    Pick<WordProgress, 'wordId' | 'box' | 'dueAt' | 'daysSaidUnaided'>
  >;
  livelli: Readonly<Record<'ASC' | 'NOM', Livello>>;
  eserciziAttivi: readonly ExerciseCode[];
  /** Parole del nucleo (`Settings.sessionSize`). */
  parolePerSessione: number;
  /** Parole riconosciute almeno una volta in «Ascolta e scegli» (per la chiusura, F1). */
  riconosciute: ReadonlySet<string>;
  now: number;
  casuale?: Casuale;
}

/** Quante parole di riscaldamento (circa 2 minuti). */
export const PAROLE_RISCALDAMENTO = 2;

/** Chiusura da decidere a fine sessione: «Dillo tu» in «Facile» su una parola già detta (F1). */
export interface ChiusuraDallaSessione {
  esercizio: 'NOM';
  fase: 'chiusura';
  dallaSessione: true;
}

export interface PianoSessione<T extends ParolaSessione> {
  passi: PassoSessione<T>[];
  /** Ultimo passo: già scelto, oppure da scegliere con `risolviChiusura`. */
  chiusura: PassoSessione<T> | ChiusuraDallaSessione | undefined;
}

function conquistata<T extends ParolaSessione>(d: DatiSessione<T>, p: T): boolean {
  return eConquistata(d.progressi.get(p.id)?.daysSaidUnaided ?? []);
}

function passoAsc<T extends ParolaSessione>(
  d: DatiSessione<T>,
  parola: T,
  fase: FaseSessione,
): PassoSessione<T> {
  return {
    esercizio: 'ASC',
    fase,
    parola,
    scelte: preparaScelte(parola, d.parole, d.livelli.ASC, d.casuale),
  };
}

/** Parole per il nucleo: in scadenza e adatte al livello, poi (F5) quelle che scadono prima. */
function paroleNucleo<T extends ParolaSessione>(
  d: DatiSessione<T>,
  livello: Livello,
  quante: number,
): T[] {
  const perId = new Map(d.parole.map((p) => [p.id, p]));
  const progressi = d.parole.flatMap((p) => d.progressi.get(p.id) ?? []);
  const dovute = daRipassare(progressi, d.now).flatMap((p) => perId.get(p.wordId) ?? []);
  const nonDovute = [...progressi]
    .filter((p) => p.dueAt > d.now)
    .sort((a, b) => a.dueAt - b.dueAt || a.box - b.box)
    .flatMap((p) => perId.get(p.wordId) ?? []);
  const senzaProgresso = d.parole.filter((p) => !d.progressi.has(p.id));
  const ordinate = [...dovute, ...senzaProgresso, ...nonDovute];
  const adatte = adatteAlLivello(ordinate, livello);
  const scelte = [...adatte, ...ordinate.filter((p) => !adatte.includes(p))];
  return scelte.slice(0, quante);
}

/** Sposta le voci in modo che due vicine non abbiano la stessa parola, se possibile. */
function senzaRipetizioni<T extends ParolaSessione>(passi: PassoSessione<T>[]): PassoSessione<T>[] {
  const risultato = [...passi];
  for (let i = 1; i < risultato.length; i++) {
    if (risultato[i]?.parola.id !== risultato[i - 1]?.parola.id) continue;
    const j = risultato.findIndex(
      (p, k) =>
        k > i &&
        p.fase === risultato[i]?.fase &&
        p.parola.id !== risultato[i - 1]?.parola.id &&
        risultato[k + 1]?.parola.id !== risultato[i]?.parola.id,
    );
    if (j > i)
      [risultato[i], risultato[j]] = [
        risultato[j] as PassoSessione<T>,
        risultato[i] as PassoSessione<T>,
      ];
  }
  return risultato;
}

export function generaSessione<T extends ParolaSessione>(d: DatiSessione<T>): PianoSessione<T> {
  const asc = d.eserciziAttivi.includes('ASC');
  const nom = d.eserciziAttivi.includes('NOM');
  if (d.parole.length === 0 || (!asc && !nom)) return { passi: [], chiusura: undefined };

  const ascoltabili = d.parole.filter((p) => p.audioWordId && puoiAscoltare(p, d.parole));
  const passi: PassoSessione<T>[] = [];

  // 1. Riscaldamento
  if (asc && nom) {
    const conquistate = ascoltabili.filter((p) => conquistata(d, p));
    const insieme = conquistate.length > 0 ? conquistate : ascoltabili;
    for (const p of mescola(insieme, d.casuale).slice(0, PAROLE_RISCALDAMENTO)) {
      passi.push(passoAsc(d, p, 'riscaldamento'));
    }
  }

  // 2. Nucleo
  const nucleo = nom
    ? paroleNucleo(d, d.livelli.NOM, d.parolePerSessione)
    : paroleNucleo({ ...d, parole: ascoltabili }, 3, d.parolePerSessione);
  for (const p of nucleo) {
    passi.push(nom ? { esercizio: 'NOM', fase: 'nucleo', parola: p } : passoAsc(d, p, 'nucleo'));
  }

  // 4. Chiusura (F1)
  const ultima = passi.at(-1)?.parola.id;
  const usate = new Set(nucleo.map((p) => p.id));
  let chiusura: PianoSessione<T>['chiusura'];
  const facileNom = nom
    ? mescola(
        d.parole.filter((p) => conquistata(d, p) && !usate.has(p.id) && p.id !== ultima),
        d.casuale,
      )[0]
    : undefined;
  const facileAsc = asc
    ? mescola(
        ascoltabili.filter((p) => d.riconosciute.has(p.id) && p.id !== ultima),
        d.casuale,
      )[0]
    : undefined;
  if (facileNom) chiusura = { esercizio: 'NOM', fase: 'chiusura', parola: facileNom };
  else if (facileAsc) chiusura = passoAsc(d, facileAsc, 'chiusura');
  else if (nom && nucleo.length > 0)
    chiusura = { esercizio: 'NOM', fase: 'chiusura', dallaSessione: true };

  return { passi: senzaRipetizioni(passi), chiusura };
}

/**
 * Chiusura scelta a fine sessione (F1, terza regola): «Dillo tu» in «Facile» su una parola
 * del nucleo già detta in questa sessione, la più facile; se nessuna è stata detta, la parola
 * del nucleo più avanti nella ripetizione spaziata. Mai l'ultima appena vista, se c'è scelta.
 */
export function risolviChiusura<T extends ParolaSessione>(
  piano: PianoSessione<T>,
  tentativiSessione: readonly Pick<Attempt, 'wordId' | 'exercise' | 'result' | 'hintsUsed'>[],
  progressi: DatiSessione<T>['progressi'],
): PassoSessione<T> | undefined {
  const c = piano.chiusura;
  if (!c || !('dallaSessione' in c)) return c;
  const nucleo = piano.passi.filter((p) => p.fase === 'nucleo').map((p) => p.parola);
  const ultima = piano.passi.at(-1)?.parola.id;
  const aiutiMinimi = (id: string): number =>
    Math.min(
      ...tentativiSessione
        .filter((t) => t.wordId === id && t.exercise === 'NOM' && t.result === 'said')
        .map((t) => t.hintsUsed),
    );
  const ordinate = [...nucleo].sort(
    (a, b) =>
      aiutiMinimi(a.id) - aiutiMinimi(b.id) ||
      (progressi.get(b.id)?.box ?? 1) - (progressi.get(a.id)?.box ?? 1),
  );
  const scelta = ordinate.find((p) => p.id !== ultima) ?? ordinate[0];
  return scelta && { esercizio: 'NOM', fase: 'chiusura', parola: scelta, modalita: 'facile' };
}

/** Numero di passi previsti, chiusura compresa (per i pallini dell'avanzamento). */
export function passiPrevisti(piano: PianoSessione<ParolaSessione>): number {
  return piano.passi.length + (piano.chiusura ? 1 : 0);
}
