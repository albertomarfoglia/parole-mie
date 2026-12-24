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
 * Se la paziente sceglie un gruppo (HOME-5, decisione K1), la sessione ha solo gli esercizi di
 * quel gruppo e finisce con la stessa chiusura facile.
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
import { ESERCIZI_DEL_GRUPPO, GRUPPI, type GruppoEsercizi } from './gruppi';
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
  /** Gruppo scelto dalla paziente (HOME-5, decisione K1); assente = «Tutto». */
  gruppo?: GruppoEsercizi | undefined;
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
/** Gruppo «Leggere e scrivere»: al massimo 4 «Scrivi» (K1). */
export const MASSIMO_SCRIVI_GRUPPO = 4;
/** Gruppo «Frasi»: al massimo 6 frasi di «Chi fa cosa» (K1). */
export const MASSIMO_FRASI_GRUPPO = 6;
/** Gruppo «Dialoghi»: 2 dialoghi diversi (K1). */
export const DIALOGHI_GRUPPO = 2;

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

/** Esercizi cognitivi attivi e possibili con i contenuti che ci sono, nell'ordine della rotazione. */
function cognitiviPossibili<T extends ParolaSessione>(d: DatiSessione<T>): Cognitivo[] {
  const foto = [...new Set(d.fotoCognitive ?? [])];
  const ascolto = d.parole.map((p) => ({ ...p, kind: p.kind ?? 'noun' }));
  const possibile: Readonly<Record<Cognitivo, boolean>> = {
    'COG-SEQ': puoiRicordare(foto),
    'COG-ORD': (d.sequenze ?? []).some((s) => puoiOrdinare(s.passi)),
    'COG-ASF': puoiAscoltareEFermarti(ascolto),
    'COG-NBK': puoiConfrontare(foto),
  };
  return ROTAZIONE_COGNITIVA.filter((e) => d.eserciziAttivi.includes(e) && possibile[e]);
}

/** Un blocco di circa 3 minuti di un esercizio cognitivo (COG-1). */
function bloccoCognitivo<T extends ParolaSessione>(
  d: DatiSessione<T>,
  tocca: Cognitivo,
): PassoCognitivo[] {
  const foto = [...new Set(d.fotoCognitive ?? [])];
  switch (tocca) {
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
      return mescola(
        (d.sequenze ?? []).filter((s) => puoiOrdinare(s.passi)),
        d.casuale,
      )
        .slice(0, GIRI_ORDINE)
        .map((s) => ({ esercizio: 'COG-ORD', fase: 'riscaldamento', sequenza: s.id }));
  }
}

/**
 * Riscaldamento cognitivo di oggi, se tocca (H9, I7): `undefined` nei giorni senza. I giorni
 * cognitivi passano a turno gli esercizi attivi e possibili con i contenuti che ci sono.
 */
function riscaldamentoCognitivo<T extends ParolaSessione>(
  d: DatiSessione<T>,
): PassoCognitivo[] | undefined {
  const giorno = numeroGiorno(d.now);
  if (giorno % 2 !== 0) return undefined;
  const disponibili = cognitiviPossibili(d);
  const tocca = disponibili[(giorno / 2) % disponibili.length];
  return tocca ? bloccoCognitivo(d, tocca) : undefined;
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
  if (d.gruppo === 'parole') {
    const delGruppo = ESERCIZI_DEL_GRUPPO.parole;
    return generaSessione({
      ...d,
      gruppo: undefined,
      eserciziAttivi: d.eserciziAttivi.filter((e) => delGruppo.includes(e)),
    });
  }
  if (d.gruppo) return sessioneDiGruppo(d, d.gruppo);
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

  const nelNucleo = new Set(nucleo.map((p) => p.id));
  let chiusura: PianoSessione<T>['chiusura'] = chiusuraFacile(d, passi, nelNucleo);
  if (!chiusura && nom && nucleo.length > 0)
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

/**
 * Chiusura già decisa (F1): una parola conquistata non ancora `usate`, altrimenti «Ascolta e
 * scegli» su una parola già riconosciuta. Mai la stessa parola dell'ultimo passo.
 */
function chiusuraFacile<T extends ParolaSessione>(
  d: DatiSessione<T>,
  passi: readonly PassoSessione<T>[],
  usate: ReadonlySet<string>,
): PassoSessione<T> | undefined {
  const ultima = idParola(passi.at(-1));
  if (d.eserciziAttivi.includes('NOM')) {
    const facile = mescola(
      d.parole.filter((p) => conquistata(d, p) && !usate.has(p.id) && p.id !== ultima),
      d.casuale,
    )[0];
    if (facile) return { esercizio: 'NOM', fase: 'chiusura', parola: facile };
  }
  if (d.eserciziAttivi.includes('ASC')) {
    const facile = mescola(
      d.parole.filter(
        (p) =>
          p.audioWordId &&
          puoiAscoltare(p, d.parole) &&
          d.riconosciute.has(p.id) &&
          p.id !== ultima,
      ),
      d.casuale,
    )[0];
    if (facile) return passoScelta(d, 'ASC', facile, 'chiusura');
  }
  return undefined;
}

/** Parole nell'ordine del ripasso (NAME-6), tutte, adatte al livello o no. */
function paroleInOrdine<T extends ParolaSessione>(d: DatiSessione<T>): T[] {
  return paroleNucleo(d, 3, d.parole.length);
}

/** «Leggere e scrivere» (K1): a turno «Leggi e abbina», «Scrivi» e «Componi». */
function passiLeggere<T extends ParolaSessione>(d: DatiSessione<T>): PassoSessione<T>[] {
  const attivi = new Set(d.eserciziAttivi);
  const passi: PassoSessione<T>[] = [];
  const turni = ['LEG', 'SCR', 'SIL'] as const;
  let scrivi = 0;
  let turno = 0;
  for (const p of paroleInOrdine(d)) {
    if (passi.length >= d.parolePerSessione) break;
    const possibile = {
      LEG: attivi.has('LEG') && puoiAscoltare(p, d.parole),
      SCR:
        attivi.has('SCR') &&
        scrivi < MASSIMO_SCRIVI_GRUPPO &&
        p.syllables.length <= SILLABE_MASSIME[livello(d, 'SCR')],
      SIL: attivi.has('SIL') && puoiComporre(p.syllables),
    };
    const ordine = [...turni.slice(turno % 3), ...turni.slice(0, turno % 3)];
    const tipo = ordine.find((e) => possibile[e]);
    if (!tipo) continue;
    turno++;
    if (tipo === 'LEG') passi.push(passoScelta(d, 'LEG', p, 'nucleo'));
    else {
      if (tipo === 'SCR') scrivi++;
      passi.push({ esercizio: tipo, fase: 'nucleo', parola: p });
    }
  }
  return passi;
}

/** «Frasi» (K1): fino a 6 «Chi fa cosa» e, se acceso, fino a 2 «Ritmo e melodia», alternati. */
function passiFrasi<T extends ParolaSessione>(d: DatiSessione<T>): PassoSessione<T>[] {
  const attivi = new Set(d.eserciziAttivi);
  const perId = new Map(d.parole.map((p) => [p.id, p]));
  const parolePerFrase = d.parole.map((p) => ({ ...p, kind: p.kind ?? 'noun' }));
  const frasi: PassoSessione<T>[] = attivi.has('FRA')
    ? mescola(
        (d.frasi ?? []).filter((f) => puoiFareFrase(f, parolePerFrase)),
        d.casuale,
      )
        .flatMap((f) => {
          const verbo = perId.get(f.verbId);
          return verbo
            ? [{ esercizio: 'FRA' as const, fase: 'nucleo' as const, parola: verbo, frase: f.id }]
            : [];
        })
        .slice(0, MASSIMO_FRASI_GRUPPO)
    : [];
  const ritmi: PassoSessione<T>[] = attivi.has('RIT')
    ? paroleInOrdine(d)
        .filter((p) => puoiFareRitmo(p))
        .slice(0, MASSIMO_RITMO)
        .map((p) => ({ esercizio: 'RIT' as const, fase: 'nucleo' as const, parola: p }))
    : [];
  // Un «Ritmo e melodia» ogni tre frasi, così i due esercizi si alternano.
  const passi: PassoSessione<T>[] = [];
  let r = 0;
  frasi.forEach((f, i) => {
    passi.push(f);
    if (i % 3 === 2 && r < ritmi.length) passi.push(ritmi[r++] as PassoSessione<T>);
  });
  return [...passi, ...ritmi.slice(r)];
}

/** «Memoria» (K1): un blocco per ogni cognitivo possibile; con uno solo, due blocchi. */
function passiMemoria<T extends ParolaSessione>(d: DatiSessione<T>): PassoSessione<T>[] {
  const disponibili = cognitiviPossibili(d);
  const blocchi = disponibili.length === 1 ? [...disponibili, ...disponibili] : disponibili;
  return blocchi.flatMap((e) => bloccoCognitivo(d, e));
}

/** Sessione di un gruppo diverso da «Parole» (HOME-5, decisione K1). */
function sessioneDiGruppo<T extends ParolaSessione>(
  d: DatiSessione<T>,
  gruppo: Exclude<GruppoEsercizi, 'parole'>,
): PianoSessione<T> {
  let passi: PassoSessione<T>[];
  switch (gruppo) {
    case 'leggere':
      passi = passiLeggere(d);
      break;
    case 'frasi':
      passi = passiFrasi(d);
      break;
    case 'dialoghi':
      passi = d.eserciziAttivi.includes('DIA')
        ? mescola(d.dialoghi ?? [], d.casuale)
            .slice(0, DIALOGHI_GRUPPO)
            .map((x) => ({ esercizio: 'DIA', fase: 'dialogo', dialogo: x.id }))
        : [];
      break;
    case 'memoria':
      passi = passiMemoria(d);
      break;
  }
  passi = senzaRipetizioni(passi);
  const chiusura = chiusuraDiGruppo(d, passi);
  // FB-5: senza un successo facile per chiudere, il gruppo non si propone.
  if (passi.length === 0 || !chiusura) return { passi: [], secondoCanale: 0, chiusura: undefined };
  return { passi, secondoCanale: 0, chiusura };
}

/**
 * Chiusura di un gruppo (FB-5, K1): come quella della sessione mista; senza nucleo di «Dillo
 * tu», l'ultima possibilità è «Dillo tu» in «Facile» sulla parola più corta.
 */
function chiusuraDiGruppo<T extends ParolaSessione>(
  d: DatiSessione<T>,
  passi: readonly PassoSessione<T>[],
): PassoSessione<T> | undefined {
  const facile = chiusuraFacile(d, passi, new Set(passi.flatMap((p) => idParola(p) ?? [])));
  if (facile || !d.eserciziAttivi.includes('NOM')) return facile;
  const ultima = idParola(passi.at(-1));
  const corta = [...d.parole]
    .filter((p) => p.id !== ultima)
    .sort((a, b) => a.syllables.length - b.syllables.length)[0];
  return corta && { esercizio: 'NOM', fase: 'chiusura', parola: corta, modalita: 'facile' };
}

/**
 * Gruppi che oggi hanno qualcosa da fare (HOME-5): esercizi accesi e contenuti pronti. Una
 * scheda si mostra solo se la sua sessione non è vuota.
 */
export function gruppiDisponibili<T extends ParolaSessione>(d: DatiSessione<T>): GruppoEsercizi[] {
  return GRUPPI.filter((gruppo) => generaSessione({ ...d, gruppo }).passi.length > 0);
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
