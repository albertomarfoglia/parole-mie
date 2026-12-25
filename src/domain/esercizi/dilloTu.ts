/**
 * Esercizio «Dillo tu» (EX-NOM, SPEC §4.2): stati, aiuti ed esito del tentativo.
 *
 * Aiuti cumulativi (NAME-2): 1 = sillaba iniziale scritta e ascoltata; 2 = anche la parola
 * scritta; 3 = anche l'audio della parola intera, da ripetere.
 *
 * Modalità (FB-2):
 * - «Prova tu» (crescente): si parte dalla sola foto; «Aiuto» aggiunge un aiuto alla volta.
 * - «Facile» (decrescente, decisione E1): si parte dal modello (aiuto 3); dopo un «Detta!»
 *   resta la sola sillaba iniziale (aiuto 1), dopo un altro la sola foto. «Ancora» chiude
 *   la parola; il tentativo registra l'aiuto più debole con cui la parola è stata detta.
 *   Nella chiusura della sessione (FB-5, decisione N1) basta il primo «Detta!»: togliere
 *   un aiuto sembrerebbe un aiuto in più, e l'ultima parola dev'essere un successo semplice.
 */
import type { Attempt, HintMode, Word } from '../types';

export type Aiuti = Attempt['hintsUsed'];

export interface EsitoDilloTu {
  result: Attempt['result'];
  hintsUsed: Aiuti;
  /** «Detta!» riconosciuta dal riconoscimento vocale (ASR-1, decisione J3). */
  source?: 'asr';
  asrConfidence?: number;
}

export interface StatoDilloTu {
  modalita: HintMode;
  /** Aiuti visibili adesso. */
  aiuti: Aiuti;
  /** Chiusura della sessione (FB-5, N1): in «Facile» il primo «Detta!» chiude la parola. */
  chiusura?: true;
  /** Solo in «Facile»: aiuto più debole con cui l'ha già detta. */
  dettaCon?: Aiuti;
  /** Presente quando la parola è chiusa: si mostra la risposta giusta (FB-1). */
  esito?: EsitoDilloTu;
}

export type AzioneDilloTu = 'aiuto' | 'detta' | 'ancora';

/** Passi della modalità «Facile», dal più aiutato al meno aiutato. */
const PASSI_FACILE: readonly Aiuti[] = [3, 1, 0];

export function inizioDilloTu(modalita: HintMode, chiusura = false): StatoDilloTu {
  const stato: StatoDilloTu = { modalita, aiuti: modalita === 'facile' ? 3 : 0 };
  return chiusura ? { ...stato, chiusura: true } : stato;
}

/** Si può chiedere un altro aiuto? Solo in «Prova tu», con gli aiuti attivi e sotto il 3. */
export function puoiChiedereAiuto(stato: StatoDilloTu, aiutiAttivi: boolean): boolean {
  return aiutiAttivi && !stato.esito && stato.modalita === 'prova' && stato.aiuti < 3;
}

export function passoDilloTu(
  stato: StatoDilloTu,
  azione: AzioneDilloTu,
  aiutiAttivi = true,
): StatoDilloTu {
  if (stato.esito) return stato;

  if (azione === 'aiuto') {
    if (!puoiChiedereAiuto(stato, aiutiAttivi)) return stato;
    return { ...stato, aiuti: (stato.aiuti + 1) as Aiuti };
  }

  if (stato.modalita === 'prova') {
    const result = azione === 'detta' ? 'said' : 'again';
    return { ...stato, esito: { result, hintsUsed: stato.aiuti } };
  }

  // «Facile»
  if (azione === 'ancora') {
    const esito: EsitoDilloTu =
      stato.dettaCon === undefined
        ? { result: 'again', hintsUsed: 3 }
        : { result: 'said', hintsUsed: stato.dettaCon };
    return { ...stato, esito };
  }
  const prossimo = PASSI_FACILE[PASSI_FACILE.indexOf(stato.aiuti) + 1];
  if (prossimo === undefined || stato.chiusura) {
    return { ...stato, dettaCon: stato.aiuti, esito: { result: 'said', hintsUsed: stato.aiuti } };
  }
  return { ...stato, dettaCon: stato.aiuti, aiuti: prossimo };
}

/** Cosa mostrare con gli aiuti visibili (cumulativi, NAME-2). */
export function aiutiVisibili(aiuti: Aiuti): {
  sillaba: boolean;
  parolaScritta: boolean;
  modello: boolean;
} {
  return { sillaba: aiuti >= 1, parolaScritta: aiuti >= 2, modello: aiuti >= 3 };
}

/** Testo dell'aiuto 1, es. «CA…» per «caffè» (mockup 02). */
export function sillabaIniziale(parola: Pick<Word, 'syllables' | 'text'>): string {
  const prima = parola.syllables[0] ?? parola.text.slice(0, 2);
  return `${prima.toLocaleUpperCase('it')}…`;
}

/**
 * Livelli di «Dillo tu» (EX-2, decisione E2): il livello decide la lunghezza delle parole.
 * 1 = fino a 2 sillabe, 2 = fino a 3, 3 = tutte.
 */
export const SILLABE_MASSIME: Readonly<Record<Attempt['level'], number>> = {
  1: 2,
  2: 3,
  3: Number.POSITIVE_INFINITY,
};

export function adatteAlLivello<T extends Pick<Word, 'syllables'>>(
  parole: readonly T[],
  livello: Attempt['level'],
): T[] {
  return parole.filter((p) => p.syllables.length <= SILLABE_MASSIME[livello]);
}
