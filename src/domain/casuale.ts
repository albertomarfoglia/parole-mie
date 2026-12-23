/**
 * Numeri casuali con seme, per scelte ripetibili nei test (distrattori, complimenti, ordine).
 * Nell'app si usa `Math.random`; nei test un generatore con seme fisso.
 */

export type Casuale = () => number;

/** Generatore mulberry32: veloce, a 32 bit, sufficiente per mescolare poche voci. */
export function conSeme(seme: number): Casuale {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Copia mescolata (Fisher–Yates); l'originale non cambia. */
export function mescola<T>(voci: readonly T[], casuale: Casuale = Math.random): T[] {
  const copia = [...voci];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(casuale() * (i + 1));
    [copia[i], copia[j]] = [copia[j] as T, copia[i] as T];
  }
  return copia;
}
