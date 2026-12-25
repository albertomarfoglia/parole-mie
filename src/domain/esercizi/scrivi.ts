/**
 * «Scrivi» (EX-SCR, Copy and Recall Treatment, SPEC §5): la paziente copia la parola 3 volte
 * con il modello visibile, poi la scrive a memoria e la ripete ad alta voce.
 *
 * Decisione H3: una lettera sbagliata non viene inserita e il tasto giusto si illumina piano.
 * Durante la copia non conta niente; nella scrittura a memoria ogni tasto illuminato è un aiuto.
 * Spazi, apostrofi e trattini si scrivono da soli. Le lettere si mostrano in maiuscolo.
 */
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export const COPIE = 3;

export type FaseScrivi = 'copia' | 'memoria' | 'fine';

export interface StatoScrivi {
  fase: FaseScrivi;
  /** Copie già finite (0…COPIE). */
  copie: number;
  /** Lettere già scritte nella parola in corso, contando anche quelle automatiche. */
  scritte: number;
  /** Tasti illuminati nella scrittura a memoria. */
  aiuti: number;
  /** Tasto da illuminare dopo una lettera sbagliata. */
  suggerito?: string;
}

export function maiuscolo(testo: string): string {
  return testo.toLocaleUpperCase('it');
}

/** Si scrive da sola: tutto ciò che non è una lettera. */
function automatico(c: string): boolean {
  return !/\p{L}/u.test(c);
}

export function caratteri(testo: string): string[] {
  return [...maiuscolo(testo.trim())];
}

function avanzaAutomatici(testo: string, da: number): number {
  const c = caratteri(testo);
  let i = da;
  while (i < c.length && automatico(c[i] ?? '')) i++;
  return i;
}

/** Toglie l'illuminazione dopo una scelta giusta. */
function senzaSuggerimento(stato: StatoScrivi): StatoScrivi {
  const copia = { ...stato };
  delete copia.suggerito;
  return copia;
}

export function inizioScrivi(testo: string): StatoScrivi {
  return { fase: 'copia', copie: 0, scritte: avanzaAutomatici(testo, 0), aiuti: 0 };
}

export function passoScrivi(stato: StatoScrivi, testo: string, tasto: string): StatoScrivi {
  if (stato.fase === 'fine') return stato;
  const c = caratteri(testo);
  const atteso = c[stato.scritte];
  if (atteso === undefined) return stato;
  if (maiuscolo(tasto) !== atteso) {
    return {
      ...stato,
      suggerito: atteso,
      aiuti: stato.fase === 'memoria' ? stato.aiuti + 1 : stato.aiuti,
    };
  }
  const scritte = avanzaAutomatici(testo, stato.scritte + 1);
  const resto = senzaSuggerimento(stato);
  if (scritte < c.length) return { ...resto, scritte };
  if (stato.fase === 'memoria') return { ...resto, scritte, fase: 'fine' };
  const copie = stato.copie + 1;
  const inizio = avanzaAutomatici(testo, 0);
  return copie >= COPIE
    ? { ...resto, copie, scritte: inizio, fase: 'memoria' }
    : { ...resto, copie, scritte: inizio };
}

export function esitoScrivi(stato: StatoScrivi): EsitoEsercizio {
  return esitoDaAiuti(stato.aiuti);
}

const QWERTY = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const ACCENTATE = ['À', 'È', 'É', 'Ì', 'Ò', 'Ù'];
const LETTERE_PER_RIGA_VERTICALE = 7;
/** Smartphone (A11Y-9, decisione L2): poche lettere, 3 tasti da 72 px per riga. */
export const TASTI_PER_RIGA_TELEFONO = 3;
const TASTI_MINIMI_TELEFONO = 9;
/** Lettere aggiunte sullo smartphone, dalle più comuni in italiano. */
const LETTERE_IN_PIU = 'AEIOLNRTSCDMPUVGBFZHQ';

export type DisposizioneTastiera = 'orizzontale' | 'verticale' | 'telefono';

/**
 * Tastiera dello smartphone (decisione L2): le lettere della parola più almeno due lettere in
 * più, fino a riempire righe da 3 (almeno 9 tasti), in ordine alfabetico. Le lettere in più
 * sono sempre le stesse per una parola, scelte tra le più comuni.
 */
function tastieraTelefono(nellaParola: ReadonlySet<string>): string[][] {
  const tasti = new Set(nellaParola);
  const totale = Math.max(
    TASTI_MINIMI_TELEFONO,
    Math.ceil((tasti.size + 2) / TASTI_PER_RIGA_TELEFONO) * TASTI_PER_RIGA_TELEFONO,
  );
  for (const c of LETTERE_IN_PIU) {
    if (tasti.size >= totale) break;
    tasti.add(c);
  }
  const lettere = [...tasti].sort((a, b) => a.localeCompare(b, 'it'));
  const righe: string[][] = [];
  for (let i = 0; i < lettere.length; i += TASTI_PER_RIGA_TELEFONO) {
    righe.push(lettere.slice(i, i + TASTI_PER_RIGA_TELEFONO));
  }
  return righe;
}

/**
 * Righe della tastiera a lettere grandi (decisione H2): QWERTY in orizzontale, ordine alfabetico
 * a 7 lettere per riga in verticale. Sempre la È, come nel mockup 07; le altre lettere accentate
 * solo se servono alla parola. Le altre lettere non latine della parola si aggiungono in fondo.
 * Sullo smartphone, invece, solo le lettere della parola e qualcuna in più (decisione L2).
 */
export function righeTastiera(testo: string, disposizione: DisposizioneTastiera): string[][] {
  const nellaParola = new Set(caratteri(testo).filter((c) => !automatico(c)));
  if (disposizione === 'telefono') return tastieraTelefono(nellaParola);
  const accentate = ACCENTATE.filter((a) => a === 'È' || nellaParola.has(a));
  const base = QWERTY.join('');
  const altre = [...nellaParola].filter((c) => !base.includes(c) && !ACCENTATE.includes(c));
  const extra = [...accentate, ...altre];
  if (disposizione === 'orizzontale') {
    const righe = QWERTY.map((r) => [...r]);
    righe[2]?.push(...extra);
    return righe;
  }
  const lettere = [...[...base].sort((a, b) => a.localeCompare(b, 'it')), ...extra];
  const righe: string[][] = [];
  for (let i = 0; i < lettere.length; i += LETTERE_PER_RIGA_VERTICALE) {
    righe.push(lettere.slice(i, i + LETTERE_PER_RIGA_VERTICALE));
  }
  return righe;
}
