/**
 * Tabelle del report (CARE-6) con le intestazioni e i nomi in italiano: le stesse righe servono
 * alla pagina stampabile e ai file CSV, così le due cose dicono sempre lo stesso.
 */
import {
  inCsv,
  type RigaCognitivo,
  type RigaParola,
  type RigaSenzaParola,
  type RigaSettimana,
  type ValoreCsv,
} from '../../domain/report';
import { testi } from '../../i18n/it';

const r = testi.caregiver.report;
const c = r.colonne;
const nomeEsercizio = (e: RigaParola['esercizio']): string =>
  (testi.caregiver.impostazioni.nomiEsercizi as Partial<Record<string, string>>)[e] ?? e;
const percento = (v: number | undefined): ValoreCsv =>
  v === undefined ? undefined : Math.round(v * 100);

export interface Tabella {
  intestazione: string[];
  righe: ValoreCsv[][];
}

/** Le percentuali sono numeri da 0 a 100: nel CSV restano numeri, a schermo hanno il «%». */
export const COLONNE_PERCENTUALI = new Set<string>([c.accuratezzaNom, c.accuratezza]);

export function tabellaSettimane(righe: readonly RigaSettimana[]): Tabella {
  return {
    intestazione: [
      c.settimana,
      c.minuti,
      c.giorni,
      c.tentativiNom,
      c.accuratezzaNom,
      c.aiutoNom,
      c.umore,
    ],
    righe: righe.map((s) => [
      s.dal,
      s.minuti,
      s.giorniPratica,
      s.tentativiNom,
      percento(s.accuratezzaNom),
      s.aiutoMedioNom,
      s.umore,
    ]),
  };
}

export function tabellaParole(righe: readonly RigaParola[]): Tabella {
  return {
    intestazione: [
      c.parola,
      c.tema,
      c.gradino,
      c.conquistata,
      c.esercizio,
      c.tentativi,
      c.senzaAiuti,
      c.accuratezza,
      c.aiutoMedio,
      c.andamento,
    ],
    righe: righe.map((p) => [
      p.parola,
      p.tema,
      p.gradino === undefined
        ? undefined
        : `${p.gradino} · ${testi.caregiver.parole.gradini[p.gradino]}`,
      p.conquistata ? r.si : r.no,
      nomeEsercizio(p.esercizio),
      p.tentativi,
      p.senzaAiuti,
      percento(p.accuratezza),
      p.aiutoMedio,
      r.andamenti[p.andamento],
    ]),
  };
}

export function tabellaDialoghi(righe: readonly RigaSenzaParola[]): Tabella {
  return {
    intestazione: [
      c.esercizio,
      c.battute,
      c.senzaAiuti,
      c.accuratezza,
      c.aiutoMedio,
      c.minuti,
      c.livello,
    ],
    righe: righe.map((d) => [
      nomeEsercizio(d.esercizio),
      d.tentativi,
      d.senzaAiuti,
      percento(d.accuratezza),
      d.aiutoMedio,
      d.minuti,
      d.livello,
    ]),
  };
}

export function tabellaCognitivi(righe: readonly RigaCognitivo[]): Tabella {
  return {
    intestazione: [c.esercizio, c.minuti, c.livello],
    righe: righe.map((g) => [nomeEsercizio(g.esercizio), g.minuti, g.livello]),
  };
}

export function csvDi(t: Tabella): string {
  return inCsv(t.intestazione, t.righe);
}

/** Valore come appare nella pagina: virgola decimale, «%» sulle percentuali, «—» se manca. */
export function cellaPagina(valore: ValoreCsv, colonna: string | undefined): string {
  if (valore === undefined) return '—';
  if (typeof valore === 'string') return valore;
  const testo = String(Math.round(valore * 100) / 100).replace('.', ',');
  return colonna !== undefined && COLONNE_PERCENTUALI.has(colonna) ? `${testo}%` : testo;
}
