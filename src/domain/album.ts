/**
 * Album delle figurine (PROG-4, decisione H5): ogni parola conquistata diventa una figurina
 * colorata; le altre parole attive restano in grigio, da collezionare. Prima le conquistate,
 * nell'ordine in cui sono arrivate, poi le altre in ordine alfabetico. L'album si sfoglia a
 * pagine con «Avanti» e «Indietro» (niente scorrimento, che sarebbe uno swipe).
 */
import { GIORNI_PER_CONQUISTA, eConquistata } from './conquista';
import type { Word, WordProgress } from './types';

export const FIGURINE_PER_PAGINA = 8;
/** Sullo smartphone l'album mostra 2 × 2 figurine per pagina (A11Y-9, decisione L1). */
export const FIGURINE_PER_PAGINA_TELEFONO = 4;

export interface Figurina<T> {
  parola: T;
  conquistata: boolean;
  /** Giorno della conquista (il terzo giorno senza aiuto). */
  dal?: string;
}

export function figurine<T extends Pick<Word, 'id' | 'text'>>(
  parole: readonly T[],
  progressi: ReadonlyMap<string, Pick<WordProgress, 'daysSaidUnaided'>>,
): Figurina<T>[] {
  const tutte = parole.map((parola): Figurina<T> => {
    const giorni = progressi.get(parola.id)?.daysSaidUnaided ?? [];
    const conquistata = eConquistata(giorni);
    const dal = conquistata ? giorni[GIORNI_PER_CONQUISTA - 1] : undefined;
    return dal === undefined ? { parola, conquistata } : { parola, conquistata, dal };
  });
  const perNome = (a: Figurina<T>, b: Figurina<T>): number =>
    a.parola.text.localeCompare(b.parola.text, 'it');
  return [
    ...tutte
      .filter((f) => f.conquistata)
      .sort((a, b) => (a.dal ?? '').localeCompare(b.dal ?? '') || perNome(a, b)),
    ...tutte.filter((f) => !f.conquistata).sort(perNome),
  ];
}

export function pagine<T>(voci: readonly T[], perPagina = FIGURINE_PER_PAGINA): T[][] {
  const risultato: T[][] = [];
  for (let i = 0; i < voci.length; i += perPagina) risultato.push(voci.slice(i, i + perPagina));
  return risultato;
}
