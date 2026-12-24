/**
 * Riconoscimento vocale (SPEC §4.5): solo logica pura, senza microfono né Vosk.
 *
 * - ASR-2, decisione J4: la grammatica è la parola attesa più `[unk]`; la parola è
 *   riconosciuta se le sue parole compaiono di fila in ciò che si è sentito (anche con
 *   l'articolo davanti) e la confidenza più bassa tra loro raggiunge la soglia.
 * - ASR-3: l'esito è «riconosciuta» o «dubbio», mai «sbagliata». Col dubbio la paziente
 *   si autovaluta, come senza ASR.
 * - ASR-4, decisione J5: accordo con il caregiver e soglia suggerita.
 */

/** Parola sentita dal riconoscitore, con la sua confidenza tra 0 e 1. */
export interface ParolaSentita {
  word: string;
  conf: number;
}

/** Risultato di una frase sentita (forma di Vosk). */
export interface RisultatoAsr {
  text: string;
  result?: ParolaSentita[];
}

export interface EsitoAsr {
  riconosciuta: boolean;
  /** Confidenza più bassa tra le parole attese; assente se non le ha sentite. */
  confidenza?: number;
}

export const SOGLIA_MINIMA = 0.5;
export const SOGLIA_MASSIMA = 0.95;
/** Passo delle soglie proposte al caregiver e provate in taratura. */
export const PASSO_SOGLIA = 0.05;
/** ASR-4: parole della taratura. */
export const PAROLE_TARATURA = 20;

const SCONOSCIUTA = '[unk]';

/** Parole minuscole, senza punteggiatura; l'apostrofo separa («l'acqua» → «l», «acqua»). */
export function paroleDi(testo: string): string[] {
  return testo
    .normalize('NFC')
    .toLocaleLowerCase('it')
    .replace(/[’']/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((p) => p.length > 0);
}

/** ASR-2: vocabolario ristretto, in JSON come lo vuole Vosk. */
export function grammatica(testo: string): string {
  const attesa = paroleDi(testo).join(' ');
  return JSON.stringify(attesa ? [attesa, SCONOSCIUTA] : [SCONOSCIUTA]);
}

/** Soglia tenuta nei limiti, arrotondata al centesimo. */
export function sogliaValida(soglia: number): number {
  if (!Number.isFinite(soglia)) return 0.8;
  return Math.round(Math.min(SOGLIA_MASSIMA, Math.max(SOGLIA_MINIMA, soglia)) * 100) / 100;
}

/** Confidenza delle parole attese, se compaiono di fila in ciò che si è sentito. */
export function confidenzaAttesa(risultato: RisultatoAsr, testoAtteso: string): number | undefined {
  const attese = paroleDi(testoAtteso);
  if (attese.length === 0) return undefined;
  const sentite: ParolaSentita[] =
    risultato.result && risultato.result.length > 0
      ? risultato.result.map((p) => ({ word: paroleDi(p.word).join(' '), conf: p.conf }))
      : paroleDi(risultato.text).map((word) => ({ word, conf: 1 }));
  for (let i = 0; i + attese.length <= sentite.length; i++) {
    const tratto = sentite.slice(i, i + attese.length);
    if (tratto.every((p, j) => p.word === attese[j])) {
      return Math.min(...tratto.map((p) => p.conf));
    }
  }
  return undefined;
}

/** ASR-2, ASR-3: riconosciuta solo sopra soglia; altrimenti dubbio, mai «sbagliata». */
export function valutaAsr(risultato: RisultatoAsr, testoAtteso: string, soglia: number): EsitoAsr {
  const confidenza = confidenzaAttesa(risultato, testoAtteso);
  if (confidenza === undefined) return { riconosciuta: false };
  return { riconosciuta: confidenza >= sogliaValida(soglia), confidenza };
}

/** Un campione di taratura: che cosa ha sentito l'app e che cosa ha deciso il caregiver. */
export interface CampioneTaratura {
  /** Confidenza delle parole attese; assente se l'app non le ha sentite. */
  confidenza?: number;
  /** Il caregiver: l'ha detta? */
  detta: boolean;
}

/** Con questa soglia l'app avrebbe riconosciuto la parola? */
function riconosciutaCon(c: CampioneTaratura, soglia: number): boolean {
  return c.confidenza !== undefined && c.confidenza >= soglia;
}

/** ASR-4: quota di campioni in cui l'app e il caregiver sono d'accordo (0–1). */
export function accordo(campioni: readonly CampioneTaratura[], soglia: number): number {
  if (campioni.length === 0) return 0;
  const s = sogliaValida(soglia);
  const uguali = campioni.filter((c) => riconosciutaCon(c, s) === c.detta).length;
  return uguali / campioni.length;
}

/** Soglie che il caregiver può scegliere: 0,5, 0,55 … 0,95. */
export function soglieProposte(): number[] {
  const soglie: number[] = [];
  for (let s = SOGLIA_MINIMA; s <= SOGLIA_MASSIMA + 1e-9; s += PASSO_SOGLIA) {
    soglie.push(Math.round(s * 100) / 100);
  }
  return soglie;
}

export interface SogliaSuggerita {
  soglia: number;
  accordo: number;
}

/**
 * ASR-4, decisione J5: la soglia con più accordo; a parità la più alta, perché un falso
 * negativo porta solo all'autovalutazione, un falso positivo conterebbe una parola non detta.
 * Senza campioni non c'è suggerimento.
 */
export function suggerisciSoglia(
  campioni: readonly CampioneTaratura[],
): SogliaSuggerita | undefined {
  if (campioni.length === 0) return undefined;
  let migliore: SogliaSuggerita | undefined;
  for (const soglia of soglieProposte()) {
    const a = accordo(campioni, soglia);
    if (!migliore || a >= migliore.accordo) migliore = { soglia, accordo: a };
  }
  return migliore;
}
