/**
 * Generatore di sessione (PATH-2), secondo lo schema della SPEC §7.2:
 * 1. riscaldamento: «Ascolta e scegli» su parole già conquistate, per partire con un successo;
 *    a giorni alterni, se attivati (COG-5), un esercizio cognitivo di circa 3 minuti, alternando
 *    «Ricorda la sequenza» e «Metti in ordine» (COG-1, decisione H9);
 * 2. nucleo: «Dillo tu» sulle parole in scadenza (NAME-6), adatte al livello (EX-2);
 * 3. secondo canale: «Leggi e abbina» o «Scrivi» sulle stesse parole del nucleo; «Componi» per
 *    quelle che hanno avuto «Ancora» (decisione H4). Si sceglie a fine nucleo;
 * 4. chiusura: una parola facile (FB-5, decisione F1).
 *
 * Con «Dillo tu» disattivato il nucleo usa «Ascolta e scegli». La stessa parola non compare
 * mai due volte di fila. Con poche parole la sessione si accorcia.
 */
import { mescola, type Casuale } from './casuale';
import { eConquistata } from './conquista';
import { preparaScelte, puoiAscoltare } from './esercizi/ascolta';
import { puoiComporre } from './esercizi/componi';
import { adatteAlLivello, SILLABE_MASSIME } from './esercizi/dilloTu';
import { puoiOrdinare } from './esercizi/ordine';
import { puoiRicordare } from './esercizi/sequenza';
import { daRipassare } from './leitner';
import { LIVELLO_INIZIALE, type Livello } from './livelli';
import { giornoLocale } from './tempo';
import type { Attempt, ExerciseCode, HintMode, Word, WordProgress } from './types';

export type ParolaSessione = Pick<Word, 'id' | 'text' | 'syllables' | 'themeId' | 'audioWordId'>;

export type FaseSessione = 'riscaldamento' | 'nucleo' | 'secondo' | 'chiusura';

export type PassoParola<T extends ParolaSessione = ParolaSessione> =
  | { esercizio: 'ASC' | 'LEG'; fase: FaseSessione; parola: T; scelte: T[] }
  | { esercizio: 'NOM'; fase: FaseSessione; parola: T; modalita?: HintMode }
  | { esercizio: 'SCR' | 'SIL'; fase: FaseSessione; parola: T };

/** Esercizi cognitivi: non sono legati a una parola (§11, `Attempt.wordId` assente). */
export type PassoCognitivo =
  | { esercizio: 'COG-SEQ'; fase: 'riscaldamento'; foto: string[] }
  | { esercizio: 'COG-ORD'; fase: 'riscaldamento'; sequenza: string };

export type PassoSessione<T extends ParolaSessione = ParolaSessione> =
  PassoParola<T> | PassoCognitivo;

export interface SequenzaSessione {
  id: string;
  passi: number;
}

export interface DatiSessione<T extends ParolaSessione> {
  /** Parole attive con foto. */
  parole: readonly T[];
  progressi: ReadonlyMap<
    string,
    Pick<WordProgress, 'wordId' | 'box' | 'dueAt' | 'daysSaidUnaided'>
  >;
  /** Livello di ogni esercizio; quelli mancanti partono da `LIVELLO_INIZIALE`. */
  livelli: Readonly<Partial<Record<ExerciseCode, Livello>>>;
  eserciziAttivi: readonly ExerciseCode[];
  /** Parole del nucleo (`Settings.sessionSize`). */
  parolePerSessione: number;
  /** Parole riconosciute almeno una volta in «Ascolta e scegli» (per la chiusura, F1). */
  riconosciute: ReadonlySet<string>;
  now: number;
  /** Foto per «Ricorda la sequenza» (id dei media delle parole). */
  fotoCognitive?: readonly string[];
  /** Sequenze del caregiver per «Metti in ordine» (COG-3). */
  sequenze?: readonly SequenzaSessione[];
  /**
   * Tema scelto dalla paziente (HOME-4, decisione H6): il nucleo prende prima le parole di
   * questo tema, sempre nell'ordine della ripetizione spaziata. Assente = «Tutte».
   */
  tema?: string;
  casuale?: Casuale;
}

/** Quante parole di riscaldamento (circa 2 minuti). */
export const PAROLE_RISCALDAMENTO = 2;
/** Giri di «Ricorda la sequenza» nel riscaldamento cognitivo (circa 3 minuti, COG-1). */
export const GIRI_SEQUENZA = 4;
/** Sequenze di «Metti in ordine» nel riscaldamento cognitivo. */
export const GIRI_ORDINE = 2;
/** Parole del secondo canale (circa 5 minuti, §7.2). */
export const PAROLE_SECONDO_CANALE = 4;
/** «Scrivi» è lungo: al massimo 2 parole per sessione. */
export const MASSIMO_SCRIVI = 2;

/** Chiusura da decidere a fine sessione: «Dillo tu» in «Facile» su una parola già detta (F1). */
export interface ChiusuraDallaSessione {
  esercizio: 'NOM';
  fase: 'chiusura';
  dallaSessione: true;
}

export interface PianoSessione<T extends ParolaSessione> {
  passi: PassoSessione<T>[];
  /** Parole del secondo canale, da scegliere a fine nucleo con `risolviSecondoCanale`. */
  secondoCanale: number;
  /** Ultimo passo: già scelto, oppure da scegliere con `risolviChiusura`. */
  chiusura: PassoSessione<T> | ChiusuraDallaSessione | undefined;
}

export function eLegatoAParola<T extends ParolaSessione>(p: PassoSessione<T>): p is PassoParola<T> {
  return 'parola' in p;
}

function idParola(p: PassoSessione | undefined): string | undefined {
  return p && eLegatoAParola(p) ? p.parola.id : undefined;
}

function livello<T extends ParolaSessione>(d: DatiSessione<T>, e: ExerciseCode): Livello {
  return d.livelli[e] ?? LIVELLO_INIZIALE;
}

function conquistata<T extends ParolaSessione>(d: DatiSessione<T>, p: T): boolean {
  return eConquistata(d.progressi.get(p.id)?.daysSaidUnaided ?? []);
}

function passoScelta<T extends ParolaSessione>(
  d: DatiSessione<T>,
  esercizio: 'ASC' | 'LEG',
  parola: T,
  fase: FaseSessione,
): PassoSessione<T> {
  return {
    esercizio,
    fase,
    parola,
    scelte: preparaScelte(parola, d.parole, livello(d, esercizio), d.casuale),
  };
}

/** Parole per il nucleo: in scadenza e adatte al livello, poi (F5) quelle che scadono prima. */
function paroleNucleo<T extends ParolaSessione>(
  d: DatiSessione<T>,
  liv: Livello,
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
  const adatte = adatteAlLivello(ordinate, liv);
  const altre = ordinate.filter((p) => !adatte.includes(p));
  // H6: prima le parole del tema adatte al livello, poi le altre adatte, poi il resto del tema.
  const diTema = (l: T[]) => l.filter((p) => p.themeId === d.tema);
  const fuoriTema = (l: T[]) => l.filter((p) => p.themeId !== d.tema);
  const scelte =
    d.tema === undefined
      ? [...adatte, ...altre]
      : [...diTema(adatte), ...fuoriTema(adatte), ...diTema(altre), ...fuoriTema(altre)];
  return scelte.slice(0, quante);
}

/** Sposta le voci in modo che due vicine non abbiano la stessa parola, se possibile. */
function senzaRipetizioni<T extends ParolaSessione>(passi: PassoSessione<T>[]): PassoSessione<T>[] {
  const risultato = [...passi];
  for (let i = 1; i < risultato.length; i++) {
    const qui = idParola(risultato[i]);
    if (qui === undefined || qui !== idParola(risultato[i - 1])) continue;
    const j = risultato.findIndex(
      (p, k) =>
        k > i &&
        p.fase === risultato[i]?.fase &&
        idParola(p) !== idParola(risultato[i - 1]) &&
        idParola(risultato[k + 1]) !== qui,
    );
    if (j > i)
      [risultato[i], risultato[j]] = [
        risultato[j] as PassoSessione<T>,
        risultato[i] as PassoSessione<T>,
      ];
  }
  return risultato;
}

/** Numero del giorno (locale) dall'epoca: serve per alternare i giorni (H9). */
function numeroGiorno(now: number): number {
  return Math.round(Date.parse(`${giornoLocale(now)}T00:00:00Z`) / 86_400_000);
}

/** Riscaldamento cognitivo di oggi, se tocca (H9): `undefined` nei giorni senza. */
function riscaldamentoCognitivo<T extends ParolaSessione>(
  d: DatiSessione<T>,
): PassoCognitivo[] | undefined {
  const giorno = numeroGiorno(d.now);
  if (giorno % 2 !== 0) return undefined;
  const foto = [...new Set(d.fotoCognitive ?? [])];
  const seq = d.eserciziAttivi.includes('COG-SEQ') && puoiRicordare(foto);
  const sequenze = (d.sequenze ?? []).filter((s) => puoiOrdinare(s.passi));
  const ord = d.eserciziAttivi.includes('COG-ORD') && sequenze.length > 0;
  if (!seq && !ord) return undefined;
  const tocca: 'COG-SEQ' | 'COG-ORD' =
    seq && ord ? (giorno % 4 === 0 ? 'COG-SEQ' : 'COG-ORD') : seq ? 'COG-SEQ' : 'COG-ORD';
  if (tocca === 'COG-SEQ') {
    return Array.from({ length: GIRI_SEQUENZA }, () => ({
      esercizio: 'COG-SEQ',
      fase: 'riscaldamento',
      foto,
    }));
  }
  return mescola(sequenze, d.casuale)
    .slice(0, GIRI_ORDINE)
    .map((s) => ({ esercizio: 'COG-ORD', fase: 'riscaldamento', sequenza: s.id }));
}

function haSecondoCanale(attivi: readonly ExerciseCode[]): boolean {
  return attivi.includes('LEG') || attivi.includes('SCR') || attivi.includes('SIL');
}

export function generaSessione<T extends ParolaSessione>(d: DatiSessione<T>): PianoSessione<T> {
  const asc = d.eserciziAttivi.includes('ASC');
  const nom = d.eserciziAttivi.includes('NOM');
  const vuoto: PianoSessione<T> = { passi: [], secondoCanale: 0, chiusura: undefined };
  if (d.parole.length === 0 || (!asc && !nom)) return vuoto;

  const ascoltabili = d.parole.filter((p) => p.audioWordId && puoiAscoltare(p, d.parole));
  const passi: PassoSessione<T>[] = [];

  const cognitivo = riscaldamentoCognitivo(d);
  if (cognitivo) {
    passi.push(...cognitivo);
  } else if (asc && nom) {
    const conquistate = ascoltabili.filter((p) => conquistata(d, p));
    const insieme = conquistate.length > 0 ? conquistate : ascoltabili;
    for (const p of mescola(insieme, d.casuale).slice(0, PAROLE_RISCALDAMENTO)) {
      passi.push(passoScelta(d, 'ASC', p, 'riscaldamento'));
    }
  }

  const nucleo = nom
    ? paroleNucleo(d, livello(d, 'NOM'), d.parolePerSessione)
    : paroleNucleo({ ...d, parole: ascoltabili }, 3, d.parolePerSessione);
  for (const p of nucleo) {
    passi.push(
      nom ? { esercizio: 'NOM', fase: 'nucleo', parola: p } : passoScelta(d, 'ASC', p, 'nucleo'),
    );
  }

  const secondoCanale =
    nom && haSecondoCanale(d.eserciziAttivi) ? Math.min(PAROLE_SECONDO_CANALE, nucleo.length) : 0;

  const ultima = idParola(passi.at(-1));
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
  else if (facileAsc) chiusura = passoScelta(d, 'ASC', facileAsc, 'chiusura');
  else if (nom && nucleo.length > 0)
    chiusura = { esercizio: 'NOM', fase: 'chiusura', dallaSessione: true };

  return { passi: senzaRipetizioni(passi), secondoCanale, chiusura };
}

type TentativoSessione = Pick<Attempt, 'wordId' | 'exercise' | 'result' | 'hintsUsed'>;

function paroleDelNucleo<T extends ParolaSessione>(piano: PianoSessione<T>): T[] {
  return piano.passi
    .filter((p): p is PassoParola<T> => eLegatoAParola(p) && p.fase === 'nucleo')
    .map((p) => p.parola);
}

/**
 * Secondo canale scelto a fine nucleo (§7.2, H4): «Componi» per le parole che hanno avuto
 * «Ancora» in «Dillo tu», poi a turno «Leggi e abbina» e «Scrivi» (al massimo 2 «Scrivi»,
 * sulle parole adatte al suo livello). Le parole sono quelle del nucleo, nel loro ordine.
 */
export function risolviSecondoCanale<T extends ParolaSessione>(
  piano: PianoSessione<T>,
  d: DatiSessione<T>,
  tentativiSessione: readonly TentativoSessione[],
): PassoSessione<T>[] {
  if (piano.secondoCanale === 0) return [];
  const attivi = new Set(d.eserciziAttivi);
  const conAncora = new Set(
    tentativiSessione
      .filter((t) => t.exercise === 'NOM' && t.result === 'again')
      .flatMap((t) => (t.wordId ? [t.wordId] : [])),
  );
  const nucleo = paroleDelNucleo(piano);
  const prima = [
    ...nucleo.filter((p) => conAncora.has(p.id)),
    ...nucleo.filter((p) => !conAncora.has(p.id)),
  ].slice(0, piano.secondoCanale);

  const passi: PassoSessione<T>[] = [];
  let scrivi = 0;
  let turno = 0;
  for (const p of prima) {
    if (attivi.has('SIL') && conAncora.has(p.id) && puoiComporre(p.syllables)) {
      passi.push({ esercizio: 'SIL', fase: 'secondo', parola: p });
      continue;
    }
    const scriviAdatta =
      attivi.has('SCR') &&
      scrivi < MASSIMO_SCRIVI &&
      p.syllables.length <= SILLABE_MASSIME[livello(d, 'SCR')];
    const leggiAdatta = attivi.has('LEG') && puoiAscoltare(p, d.parole);
    const vorrebbeScrivere = turno % 2 === 1 || !leggiAdatta;
    turno++;
    if (scriviAdatta && vorrebbeScrivere) {
      scrivi++;
      passi.push({ esercizio: 'SCR', fase: 'secondo', parola: p });
    } else if (leggiAdatta) {
      passi.push(passoScelta(d, 'LEG', p, 'secondo'));
    } else if (attivi.has('SIL') && puoiComporre(p.syllables)) {
      passi.push({ esercizio: 'SIL', fase: 'secondo', parola: p });
    }
  }
  return senzaRipetizioni(passi);
}

/**
 * Chiusura scelta a fine sessione (F1, terza regola): «Dillo tu» in «Facile» su una parola
 * del nucleo detta in questa sessione, preferendo quella detta con meno aiuti.
 */
export function risolviChiusura<T extends ParolaSessione>(
  piano: PianoSessione<T>,
  tentativiSessione: readonly TentativoSessione[],
  progressi: DatiSessione<T>['progressi'],
  ultimoPasso: PassoSessione<T> | undefined = piano.passi.at(-1),
): PassoSessione<T> | undefined {
  const c = piano.chiusura;
  if (!c || !('dallaSessione' in c)) return c;
  const nucleo = paroleDelNucleo(piano);
  const ultima = idParola(ultimoPasso);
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

/** Numero di passi previsti, secondo canale e chiusura compresi (per i pallini). */
export function passiPrevisti(piano: PianoSessione<ParolaSessione>): number {
  return piano.passi.length + piano.secondoCanale + (piano.chiusura ? 1 : 0);
}

/** Parole consecutive con l'aiuto 3 dopo cui si passa a parole più facili (NAME-7). */
export const AIUTI_MASSIMI_DI_FILA = 3;

/** Le ultime 3 parole di «Dillo tu» (in «Prova») hanno richiesto tutte l'aiuto 3 (NAME-7). */
export function troppiAiutiDiFila(
  tentativiSessione: readonly Pick<Attempt, 'exercise' | 'hintMode' | 'hintsUsed'>[],
): boolean {
  const nom = tentativiSessione.filter((t) => t.exercise === 'NOM');
  const ultimi = nom.slice(-AIUTI_MASSIMI_DI_FILA);
  return (
    ultimi.length === AIUTI_MASSIMI_DI_FILA &&
    ultimi.every((t) => t.hintMode === 'prova' && t.hintsUsed === 3)
  );
}

/**
 * NAME-7: le parole del nucleo ancora da fare, dalla più corta alla più lunga (a parità,
 * nell'ordine di prima). I passi già fatti e quelli delle altre fasi non si spostano.
 */
export function piuFacili<T extends ParolaSessione>(
  passi: readonly PassoSessione<T>[],
  da: number,
): PassoSessione<T>[] {
  const fatti = passi.slice(0, da);
  const rimasti = passi.slice(da);
  const nucleo = rimasti
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.esercizio === 'NOM' && p.fase === 'nucleo');
  const ordinati = [...nucleo].sort(
    (a, b) =>
      (a.p as PassoParola<T>).parola.syllables.length -
        (b.p as PassoParola<T>).parola.syllables.length || a.i - b.i,
  );
  const nuovi = [...rimasti];
  nucleo.forEach(({ i }, k) => {
    nuovi[i] = (ordinati[k] as { p: PassoSessione<T> }).p;
  });
  return [...fatti, ...nuovi];
}
