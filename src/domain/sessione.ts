/**
 * Generatore di sessione (PATH-2), secondo lo schema della SPEC §7.2:
 * 1. riscaldamento: «Ascolta e scegli» su parole già conquistate, per partire con un successo;
 *    a giorni alterni, se attivati (COG-5), un esercizio cognitivo di circa 3 minuti, a turno
 *    tra quelli possibili: «Ricorda la sequenza», «Metti in ordine», «Ascolta e fermati» e
 *    «Era questa?» (COG-1, decisioni H9, I7);
 * 2. nucleo: «Dillo tu» sulle parole in scadenza (NAME-6), adatte al livello (EX-2); i verbi
 *    con un video fanno «Azioni» (EX-AZI, decisione I7);
 * 3. secondo canale: «Leggi e abbina» o «Scrivi» sulle stesse parole del nucleo; «Componi» per
 *    quelle che hanno avuto «Ancora» (decisione H4); al massimo 2 «Chi fa cosa» sui verbi che
 *    hanno una frase (EX-FRA, I7); se il caregiver lo attiva, al massimo 2 «Ritmo e melodia»
 *    sulle parole con «Ancora» o l'aiuto 3 (EX-RIT, decisione J7). Si sceglie a fine nucleo;
 * 4. dialogo: dalla fase 4, un dialogo per sessione (EX-DIA, I7);
 * 5. chiusura: una parola facile (FB-5, decisione F1).
 *
 * Con «Dillo tu» disattivato il nucleo usa «Ascolta e scegli». La stessa parola non compare
 * mai due volte di fila. Con poche parole la sessione si accorcia.
 */
import { mescola, type Casuale } from './casuale';
import { eConquistata, eDenominazione } from './conquista';
import { preparaScelte, puoiAscoltare } from './esercizi/ascolta';
import { puoiAscoltareEFermarti } from './esercizi/ascoltaFermati';
import { puoiComporre } from './esercizi/componi';
import { adatteAlLivello, SILLABE_MASSIME } from './esercizi/dilloTu';
import { puoiConfrontare } from './esercizi/eraQuesta';
import { puoiFareFrase, type FraseSessione } from './esercizi/frase';
import { puoiOrdinare } from './esercizi/ordine';
import { MASSIMO_RITMO, puoiFareRitmo } from './esercizi/ritmo';
import { puoiRicordare } from './esercizi/sequenza';
import { daRipassare } from './leitner';
import { LIVELLO_INIZIALE, type Livello } from './livelli';
import { giornoLocale } from './tempo';
import type { Attempt, ExerciseCode, HintMode, Word, WordProgress } from './types';

export type ParolaSessione = Pick<Word, 'id' | 'text' | 'syllables' | 'themeId' | 'audioWordId'> &
  Partial<Pick<Word, 'kind' | 'videoId'>>;

export type FaseSessione = 'riscaldamento' | 'nucleo' | 'secondo' | 'dialogo' | 'chiusura';

export type PassoParola<T extends ParolaSessione = ParolaSessione> =
  | { esercizio: 'ASC' | 'LEG'; fase: FaseSessione; parola: T; scelte: T[] }
  | { esercizio: 'NOM' | 'AZI'; fase: FaseSessione; parola: T; modalita?: HintMode }
  | { esercizio: 'SCR' | 'SIL' | 'RIT'; fase: FaseSessione; parola: T }
  /** «Chi fa cosa»: il tentativo conta sul verbo (decisione I3). */
  | { esercizio: 'FRA'; fase: FaseSessione; parola: T; frase: string };

/** Esercizi cognitivi: non sono legati a una parola (§11, `Attempt.wordId` assente). */
export type PassoCognitivo =
  | { esercizio: 'COG-SEQ' | 'COG-NBK'; fase: 'riscaldamento'; foto: string[] }
  | { esercizio: 'COG-ORD'; fase: 'riscaldamento'; sequenza: string }
  /** La serie si prepara nella schermata, dalle parole della sessione (decisione I5). */
  | { esercizio: 'COG-ASF'; fase: 'riscaldamento' };

/** Dialogo personale (EX-DIA): non ha `wordId` (decisione I4). */
export interface PassoDialogo {
  esercizio: 'DIA';
  fase: 'dialogo';
  dialogo: string;
}

export type PassoSessione<T extends ParolaSessione = ParolaSessione> =
  PassoParola<T> | PassoCognitivo | PassoDialogo;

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
  /** Frasi del caregiver per «Chi fa cosa» (EX-FRA). */
  frasi?: readonly FraseSessione[];
  /** Dialoghi validi del caregiver (EX-DIA). */
  dialoghi?: readonly { id: string }[];
  casuale?: Casuale;
}

/** Quante parole di riscaldamento (circa 2 minuti). */
export const PAROLE_RISCALDAMENTO = 2;
/** Giri di «Ricorda la sequenza» nel riscaldamento cognitivo (circa 3 minuti, COG-1). */
export const GIRI_SEQUENZA = 4;
/** Sequenze di «Metti in ordine» nel riscaldamento cognitivo. */
export const GIRI_ORDINE = 2;
/** Serie di «Ascolta e fermati» nel riscaldamento cognitivo (circa 3 minuti). */
export const GIRI_ASCOLTO = 4;
/** Serie di «Era questa?» nel riscaldamento cognitivo. */
export const GIRI_CONFRONTO = 3;
/** Parole del secondo canale (circa 5 minuti, §7.2). */
export const PAROLE_SECONDO_CANALE = 4;
/** «Scrivi» è lungo: al massimo 2 parole per sessione. */
export const MASSIMO_SCRIVI = 2;
/** «Chi fa cosa»: al massimo 2 frasi per sessione (decisione I7). */
export const MASSIMO_FRASI = 2;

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
  /** Dialogo della fase 4, dopo il secondo canale e prima della chiusura (decisione I7). */
  dialogo?: PassoDialogo;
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

type Cognitivo = 'COG-SEQ' | 'COG-ORD' | 'COG-ASF' | 'COG-NBK';
/** Ordine della rotazione: con solo sequenza e ordine resta l'alternanza di H9. */
const ROTAZIONE_COGNITIVA: readonly Cognitivo[] = ['COG-SEQ', 'COG-ORD', 'COG-ASF', 'COG-NBK'];

/**
 * Riscaldamento cognitivo di oggi, se tocca (H9, I7): `undefined` nei giorni senza. I giorni
 * cognitivi passano a turno gli esercizi attivi e possibili con i contenuti che ci sono.
 */
function riscaldamentoCognitivo<T extends ParolaSessione>(
  d: DatiSessione<T>,
): PassoCognitivo[] | undefined {
  const giorno = numeroGiorno(d.now);
  if (giorno % 2 !== 0) return undefined;
  const foto = [...new Set(d.fotoCognitive ?? [])];
  const sequenze = (d.sequenze ?? []).filter((s) => puoiOrdinare(s.passi));
  const ascolto = d.parole.map((p) => ({ ...p, kind: p.kind ?? 'noun' }));
  const possibile: Readonly<Record<Cognitivo, boolean>> = {
    'COG-SEQ': puoiRicordare(foto),
    'COG-ORD': sequenze.length > 0,
    'COG-ASF': puoiAscoltareEFermarti(ascolto),
    'COG-NBK': puoiConfrontare(foto),
  };
  const disponibili = ROTAZIONE_COGNITIVA.filter(
    (e) => d.eserciziAttivi.includes(e) && possibile[e],
  );
  const tocca = disponibili[(giorno / 2) % disponibili.length];
  switch (tocca) {
    case undefined:
      return undefined;
    case 'COG-SEQ':
    case 'COG-NBK':
      return Array.from({ length: tocca === 'COG-SEQ' ? GIRI_SEQUENZA : GIRI_CONFRONTO }, () => ({
        esercizio: tocca,
        fase: 'riscaldamento',
        foto,
      }));
    case 'COG-ASF':
      return Array.from({ length: GIRI_ASCOLTO }, () => ({
        esercizio: 'COG-ASF',
        fase: 'riscaldamento',
      }));
    case 'COG-ORD':
      return mescola(sequenze, d.casuale)
        .slice(0, GIRI_ORDINE)
        .map((s) => ({ esercizio: 'COG-ORD', fase: 'riscaldamento', sequenza: s.id }));
  }
}

function haSecondoCanale(attivi: readonly ExerciseCode[]): boolean {
  return (
    attivi.includes('LEG') ||
    attivi.includes('SCR') ||
    attivi.includes('SIL') ||
    attivi.includes('FRA') ||
    attivi.includes('RIT')
  );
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
  const azi = nom && d.eserciziAttivi.includes('AZI');
  for (const p of nucleo) {
    if (!nom) passi.push(passoScelta(d, 'ASC', p, 'nucleo'));
    else if (azi && p.kind === 'verb' && p.videoId)
      passi.push({ esercizio: 'AZI', fase: 'nucleo', parola: p });
    else passi.push({ esercizio: 'NOM', fase: 'nucleo', parola: p });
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

  const primoDialogo =
    nom && d.eserciziAttivi.includes('DIA') ? mescola(d.dialoghi ?? [], d.casuale)[0] : undefined;
  const dialogo: PassoDialogo | undefined = primoDialogo && {
    esercizio: 'DIA',
    fase: 'dialogo',
    dialogo: primoDialogo.id,
  };

  return {
    passi: senzaRipetizioni(passi),
    secondoCanale,
    ...(dialogo ? { dialogo } : {}),
    chiusura,
  };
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
      .filter((t) => eDenominazione(t.exercise) && t.result === 'again')
      .flatMap((t) => (t.wordId ? [t.wordId] : [])),
  );
  // EX-RIT, decisione J7: per le parole più difficili, «Ancora» o l'aiuto 3.
  const difficili = new Set([
    ...conAncora,
    ...tentativiSessione
      .filter((t) => eDenominazione(t.exercise) && t.hintsUsed === 3)
      .flatMap((t) => (t.wordId ? [t.wordId] : [])),
  ]);
  const ritmo = attivi.has('RIT');
  const parolePerFrase = d.parole.map((p) => ({ ...p, kind: p.kind ?? 'noun' }));
  const frasiPossibili = attivi.has('FRA')
    ? (d.frasi ?? []).filter((f) => puoiFareFrase(f, parolePerFrase))
    : [];
  const conFrase = new Set(frasiPossibili.map((f) => f.verbId));

  // Prima le parole con «Ancora» (H4), poi i verbi con una frase (I7), poi le altre.
  const nucleo = paroleDelNucleo(piano);
  const gruppo = (p: T): number =>
    conAncora.has(p.id) || (ritmo && difficili.has(p.id)) ? 0 : conFrase.has(p.id) ? 1 : 2;
  const prima = nucleo
    .map((p, i) => ({ p, i }))
    .sort((a, b) => gruppo(a.p) - gruppo(b.p) || a.i - b.i)
    .map(({ p }) => p)
    .slice(0, piano.secondoCanale);
  const passi: PassoSessione<T>[] = [];
  let scrivi = 0;
  let frasi = 0;
  let ritmi = 0;
  let turno = 0;
  for (const p of prima) {
    const frase =
      frasi < MASSIMO_FRASI
        ? mescola(
            frasiPossibili.filter((f) => f.verbId === p.id),
            d.casuale,
          )[0]
        : undefined;
    if (frase) {
      frasi++;
      passi.push({ esercizio: 'FRA', fase: 'secondo', parola: p, frase: frase.id });
      continue;
    }
    if (ritmo && ritmi < MASSIMO_RITMO && difficili.has(p.id) && puoiFareRitmo(p)) {
      ritmi++;
      passi.push({ esercizio: 'RIT', fase: 'secondo', parola: p });
      continue;
    }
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
        .filter((t) => t.wordId === id && eDenominazione(t.exercise) && t.result === 'said')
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

/** Numero di passi previsti, secondo canale, dialogo e chiusura compresi (per i pallini). */
export function passiPrevisti(piano: PianoSessione<ParolaSessione>): number {
  return (
    piano.passi.length + piano.secondoCanale + (piano.dialogo ? 1 : 0) + (piano.chiusura ? 1 : 0)
  );
}

/** Parole consecutive con l'aiuto 3 dopo cui si passa a parole più facili (NAME-7). */
export const AIUTI_MASSIMI_DI_FILA = 3;

/**
 * Le ultime 3 parole di «Dillo tu» o «Azioni» (in «Prova») hanno richiesto tutte l'aiuto 3
 * (NAME-7).
 */
export function troppiAiutiDiFila(
  tentativiSessione: readonly Pick<Attempt, 'exercise' | 'hintMode' | 'hintsUsed'>[],
): boolean {
  const nom = tentativiSessione.filter((t) => eDenominazione(t.exercise));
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
    .filter(({ p }) => eDenominazione(p.esercizio) && p.fase === 'nucleo');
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
