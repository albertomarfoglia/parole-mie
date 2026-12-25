/**
 * «Ascolta e fermati» (COG-ASF, decisione I5): le parole scorrono una dopo l'altra con la loro
 * voce; la paziente tocca «Eccola!» quando passa una persona di famiglia. Livelli: 1 = una ogni
 * 2,5 s; 2 = una ogni 1,8 s; 3 = come il 2, con un rumore di fondo leggero e due regole insieme
 * (le persone e le parole di un tema). Nessuna penalità: un tocco fuori tempo non conta, i
 * nomi persi si mostrano alla fine. Ogni nome perso conta come un aiuto.
 */
import { mescola, type Casuale } from '../casuale';
import type { Attempt, Word } from '../types';
import { esitoDaAiuti, type EsitoEsercizio } from './esito';

export type ParolaAscolto = Pick<Word, 'id' | 'kind' | 'themeId' | 'audioWordId'>;

export const PERSONE_MINIME = 3;
export const PAROLE_PER_SERIE = 10;
export const BERSAGLI_PER_SERIE = 3;
export const INTERVALLO_PER_LIVELLO: Readonly<Record<Attempt['level'], number>> = {
  1: 2500,
  2: 1800,
  3: 1800,
};
/** Un tocco vale anche per la parola appena passata: il tempo di reagire. */
export const TOLLERANZA_PAROLE = 1;

export function puoiAscoltareEFermarti<T extends ParolaAscolto>(parole: readonly T[]): boolean {
  const conVoce = parole.filter((p) => p.audioWordId);
  const persone = conVoce.filter((p) => p.kind === 'name').length;
  return (
    persone >= PERSONE_MINIME && conVoce.length - persone >= PAROLE_PER_SERIE - BERSAGLI_PER_SERIE
  );
}

export interface SerieAscolto<T> {
  parole: T[];
  /** Indici delle parole da cogliere. */
  bersagli: number[];
  /** Al livello 3: il tema che si aggiunge alle persone. */
  tema?: string;
}

/** Tema con più parole con la voce, escluse le persone: la seconda regola del livello 3. */
function temaDelLivello3<T extends ParolaAscolto>(altre: readonly T[]): string | undefined {
  const conti = new Map<string, number>();
  for (const p of altre) conti.set(p.themeId, (conti.get(p.themeId) ?? 0) + 1);
  const [tema] =
    [...conti.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0] ?? [];
  return tema;
}

export function preparaSerie<T extends ParolaAscolto>(
  parole: readonly T[],
  livello: Attempt['level'],
  casuale: Casuale = Math.random,
): SerieAscolto<T> {
  const conVoce = parole.filter((p) => p.audioWordId);
  const persone = conVoce.filter((p) => p.kind === 'name');
  const altre = conVoce.filter((p) => p.kind !== 'name');
  const tema = livello === 3 ? temaDelLivello3(altre) : undefined;
  const delTema = altre.filter((p) => p.themeId === tema);
  const neutre = altre.filter((p) => p.themeId !== tema);
  const bersagli = mescola([...persone, ...delTema], casuale).slice(0, BERSAGLI_PER_SERIE);
  const riempitivi = mescola(neutre, casuale).slice(0, PAROLE_PER_SERIE - bersagli.length);
  // La prima parola non è mai un bersaglio: il tempo di capire che cosa succede.
  const [prima, ...resto] = mescola(riempitivi, casuale);
  const ordine = [...(prima ? [prima] : []), ...mescola([...resto, ...bersagli], casuale)];
  const ids = new Set(bersagli.map((p) => p.id));
  return {
    parole: ordine,
    bersagli: ordine.flatMap((p, i) => (ids.has(p.id) ? [i] : [])),
    ...(tema === undefined ? {} : { tema }),
  };
}

/** Persone mostrate nella regola, a sinistra. */
export const PERSONE_NELLA_REGOLA = 4;

/**
 * Persone da mostrare nella regola: tutte quelle che passeranno nella serie, più altre persone
 * con la voce fino a `quante`, nell'ordine dell'elenco delle parole (così l'ordine non svela
 * quando passano). Ogni nome che si deve cogliere è sempre nella regola.
 */
export function personeDellaRegola<T extends ParolaAscolto>(
  serie: Pick<SerieAscolto<T>, 'parole' | 'bersagli'>,
  parole: readonly T[],
  quante = PERSONE_NELLA_REGOLA,
): T[] {
  const daCogliere = new Set(
    serie.bersagli.flatMap((i) => {
      const p = serie.parole[i];
      return p?.kind === 'name' ? [p.id] : [];
    }),
  );
  const persone = parole.filter((p) => p.kind === 'name' && p.audioWordId);
  const altre = persone.filter((p) => !daCogliere.has(p.id));
  const scelte = new Set([...daCogliere, ...altre.map((p) => p.id)].slice(0, quante));
  return persone.filter((p) => scelte.has(p.id));
}

export interface StatoAscolto {
  /** Bersagli colti, per indice. */
  presi: number[];
}

/** Tocco di «Eccola!» mentre suona la parola `indice`: coglie un bersaglio vicino, se c'è. */
export function toccaEccola(
  stato: StatoAscolto,
  serie: Pick<SerieAscolto<unknown>, 'bersagli'>,
  indice: number,
): StatoAscolto {
  const vicino = serie.bersagli.find(
    (b) => b <= indice && indice - b <= TOLLERANZA_PAROLE && !stato.presi.includes(b),
  );
  return vicino === undefined ? stato : { presi: [...stato.presi, vicino] };
}

export function persi(
  stato: StatoAscolto,
  serie: Pick<SerieAscolto<unknown>, 'bersagli'>,
): number[] {
  return serie.bersagli.filter((b) => !stato.presi.includes(b));
}

export function esitoAscolto(
  stato: StatoAscolto,
  serie: Pick<SerieAscolto<unknown>, 'bersagli'>,
): EsitoEsercizio {
  return esitoDaAiuti(persi(stato, serie).length);
}
