/**
 * Report per il logopedista (CARE-6): dati aggregati dai tentativi e dalle sessioni, da
 * mostrare in una pagina stampabile e da esportare in CSV. Gli errori stanno solo qui, mai
 * nelle schermate della paziente (FB-4). Per gli esercizi cognitivi solo minuti e livello
 * raggiunto, con la nota che non è un test (COG-2). «Azioni» conta con «Dillo tu» (EX-AZI); i
 * dialoghi, che non sono legati a una parola, hanno una tabella a sé (EX-DIA).
 */
import { eDenominazione } from './conquista';
import { eCognitivo } from './fasi';
import { eSuccesso, livelloCorrente, type Livello } from './livelli';
import {
  aggiungiGiorni,
  giornoLocale,
  inizioGiorno,
  inizioSettimana,
  type GiornoIso,
} from './tempo';
import { inMinuti, MINUTI_GIORNO_DI_PRATICA, msDelGiorno } from './tempoAttivo';
import type { Attempt, ExerciseCode, Session, Word, WordProgress } from './types';

type TentativoReport = Pick<
  Attempt,
  'wordId' | 'exercise' | 'result' | 'hintsUsed' | 'at' | 'durationMs'
>;
type SessioneReport = Pick<Session, 'startedAt' | 'activeMs' | 'mood'>;

/** Andamento dell'aiuto medio: ultime 2 settimane contro le 2 prima. */
export type Andamento = 'cala' | 'sale' | 'stabile' | 'pochi-dati';
export const GIORNI_ANDAMENTO = 14;
export const TENTATIVI_MINIMI_ANDAMENTO = 3;
/** Differenza dell'aiuto medio sotto la quale l'andamento è stabile. */
export const SOGLIA_ANDAMENTO = 0.25;

export interface RigaParola {
  parola: string;
  tema: string;
  gradino: WordProgress['ladderStep'] | undefined;
  conquistata: boolean;
  esercizio: ExerciseCode;
  tentativi: number;
  senzaAiuti: number;
  /** Quota di tentativi riusciti senza aiuti (0–1). */
  accuratezza: number;
  aiutoMedio: number;
  andamento: Andamento;
}

export interface RigaSettimana {
  /** Lunedì della settimana. */
  dal: GiornoIso;
  minuti: number;
  giorniPratica: number;
  tentativiNom: number;
  /** Quota di «Dillo tu» senza aiuti (0–1); `undefined` senza tentativi. */
  accuratezzaNom: number | undefined;
  aiutoMedioNom: number | undefined;
  /** Media delle faccine (1–3); `undefined` se nessuna. */
  umore: number | undefined;
}

export interface RigaCognitivo {
  esercizio: ExerciseCode;
  minuti: number;
  livello: Livello;
}

/** Esercizi di linguaggio senza parola (oggi solo i dialoghi): ogni battuta è un tentativo. */
export interface RigaSenzaParola {
  esercizio: ExerciseCode;
  tentativi: number;
  senzaAiuti: number;
  accuratezza: number;
  aiutoMedio: number;
  minuti: number;
  livello: Livello;
}

const media = (valori: readonly number[]): number | undefined =>
  valori.length === 0 ? undefined : valori.reduce((a, b) => a + b, 0) / valori.length;

export function andamentoAiuti(
  tentativi: readonly Pick<Attempt, 'hintsUsed' | 'at'>[],
  now: number,
): Andamento {
  const oggi = inizioGiorno(now);
  const da = aggiungiGiorni(oggi, -(GIORNI_ANDAMENTO - 1));
  const daPrima = aggiungiGiorni(da, -GIORNI_ANDAMENTO);
  const recenti = tentativi.filter((t) => t.at >= da && t.at <= now).map((t) => t.hintsUsed);
  const prima = tentativi.filter((t) => t.at >= daPrima && t.at < da).map((t) => t.hintsUsed);
  if (recenti.length < TENTATIVI_MINIMI_ANDAMENTO || prima.length < TENTATIVI_MINIMI_ANDAMENTO) {
    return 'pochi-dati';
  }
  const differenza = (media(recenti) ?? 0) - (media(prima) ?? 0);
  if (differenza <= -SOGLIA_ANDAMENTO) return 'cala';
  if (differenza >= SOGLIA_ANDAMENTO) return 'sale';
  return 'stabile';
}

/** Una riga per ogni parola ed esercizio di linguaggio con almeno un tentativo. */
export function righeParole(dati: {
  parole: readonly Pick<Word, 'id' | 'text' | 'themeId'>[];
  temi: ReadonlyMap<string, string>;
  progressi: ReadonlyMap<string, Pick<WordProgress, 'ladderStep' | 'daysSaidUnaided'>>;
  tentativi: readonly TentativoReport[];
  now: number;
}): RigaParola[] {
  const righe: RigaParola[] = [];
  const perParola = new Map<string, TentativoReport[]>();
  for (const t of dati.tentativi) {
    if (!t.wordId || eCognitivo(t.exercise)) continue;
    perParola.set(t.wordId, [...(perParola.get(t.wordId) ?? []), t]);
  }
  const parole = [...dati.parole].sort((a, b) => a.text.localeCompare(b.text, 'it'));
  for (const p of parole) {
    const suoi = perParola.get(p.id) ?? [];
    const esercizi = [...new Set(suoi.map((t) => t.exercise))].sort();
    const progresso = dati.progressi.get(p.id);
    for (const esercizio of esercizi) {
      const elenco = suoi.filter((t) => t.exercise === esercizio);
      const senzaAiuti = elenco.filter(eSuccesso).length;
      righe.push({
        parola: p.text,
        tema: dati.temi.get(p.themeId) ?? '',
        gradino: progresso?.ladderStep,
        conquistata: (progresso?.daysSaidUnaided.length ?? 0) >= 3,
        esercizio,
        tentativi: elenco.length,
        senzaAiuti,
        accuratezza: senzaAiuti / elenco.length,
        aiutoMedio: media(elenco.map((t) => t.hintsUsed)) ?? 0,
        andamento: andamentoAiuti(elenco, dati.now),
      });
    }
  }
  return righe;
}

/** Una riga per settimana, dalla prima con una sessione fino a quella di `now`. */
export function righeSettimane(
  sessioni: readonly SessioneReport[],
  tentativi: readonly TentativoReport[],
  now: number,
): RigaSettimana[] {
  if (sessioni.length === 0) return [];
  const prima = Math.min(...sessioni.map((s) => s.startedAt));
  const righe: RigaSettimana[] = [];
  for (let lunedi = inizioSettimana(prima); lunedi <= now; lunedi = aggiungiGiorni(lunedi, 7)) {
    const fine = aggiungiGiorni(lunedi, 7);
    const sue = sessioni.filter((s) => s.startedAt >= lunedi && s.startedAt < fine);
    const giorni = new Set(sue.map((s) => giornoLocale(s.startedAt)));
    const giorniPratica = [...giorni].filter(
      (g) => inMinuti(msDelGiorno(sue, g)) >= MINUTI_GIORNO_DI_PRATICA,
    ).length;
    const nom = tentativi.filter(
      (t) => eDenominazione(t.exercise) && t.at >= lunedi && t.at < fine,
    );
    const faccine = sue.flatMap((s) => (s.mood === undefined ? [] : [s.mood]));
    righe.push({
      dal: giornoLocale(lunedi),
      minuti: inMinuti(sue.reduce((a, s) => a + s.activeMs, 0)),
      giorniPratica,
      tentativiNom: nom.length,
      accuratezzaNom: nom.length === 0 ? undefined : nom.filter(eSuccesso).length / nom.length,
      aiutoMedioNom: media(nom.map((t) => t.hintsUsed)),
      umore: media(faccine),
    });
  }
  return righe;
}

/** Esercizi di linguaggio non legati a una parola, come i dialoghi (EX-DIA). */
export function righeSenzaParola(tentativi: readonly TentativoReport[]): RigaSenzaParola[] {
  const esercizi = [
    ...new Set(
      tentativi.filter((t) => !t.wordId && !eCognitivo(t.exercise)).map((t) => t.exercise),
    ),
  ].sort();
  return esercizi.map((esercizio) => {
    const suoi = tentativi.filter((t) => t.exercise === esercizio && !t.wordId);
    const senzaAiuti = suoi.filter((t) => t.result === 'said' && t.hintsUsed === 0).length;
    return {
      esercizio,
      tentativi: suoi.length,
      senzaAiuti,
      accuratezza: senzaAiuti / suoi.length,
      aiutoMedio: media(suoi.map((t) => t.hintsUsed)) ?? 0,
      minuti: inMinuti(suoi.reduce((a, t) => a + t.durationMs, 0)),
      livello: livelloCorrente(suoi),
    };
  });
}

/** Esercizi cognitivi: minuti svolti e livello raggiunto, nient'altro (COG-2). */
export function righeCognitivi(tentativi: readonly TentativoReport[]): RigaCognitivo[] {
  const esercizi = [...new Set(tentativi.map((t) => t.exercise).filter(eCognitivo))].sort();
  return esercizi.map((esercizio) => {
    const suoi = tentativi.filter((t) => t.exercise === esercizio);
    return {
      esercizio,
      minuti: inMinuti(suoi.reduce((a, t) => a + t.durationMs, 0)),
      livello: livelloCorrente(suoi),
    };
  });
}

export type ValoreCsv = string | number | undefined;

function cellaCsv(v: ValoreCsv): string {
  if (v === undefined) return '';
  // Separatore «;» e virgola decimale: così il file si apre bene in un foglio di calcolo italiano.
  const testo = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : v;
  return /[;"\n\r]/.test(testo) ? `"${testo.replace(/"/g, '""')}"` : testo;
}

/** CSV con «;» come separatore e righe CRLF. */
export function inCsv(
  intestazione: readonly string[],
  righe: readonly (readonly ValoreCsv[])[],
): string {
  return [intestazione, ...righe].map((r) => r.map(cellaCsv).join(';')).join('\r\n') + '\r\n';
}
