/**
 * Controllo di una sequenza di «Metti in ordine» prima di salvarla (COG-3): un nome, da 3 a 5
 * passi (COG-ORD), ognuno con foto ed etichetta di al massimo 2 parole (A11Y-1).
 */
import { PASSI_MASSIMI, PASSI_MINIMI } from './esercizi/ordine';

export interface PassoDaVerificare {
  conFoto: boolean;
  etichetta: string;
}

export type ProblemaSequenza =
  { tipo: 'nome' } | { tipo: 'passi' } | { tipo: 'foto' | 'etichetta' | 'lunga'; passo: number };

export const PAROLE_MASSIME_ETICHETTA = 2;

export function paroleDi(testo: string): number {
  return testo.trim().split(/\s+/).filter(Boolean).length;
}

export function verificaSequenza(
  nome: string,
  passi: readonly PassoDaVerificare[],
): ProblemaSequenza[] {
  const problemi: ProblemaSequenza[] = [];
  if (!nome.trim()) problemi.push({ tipo: 'nome' });
  if (passi.length < PASSI_MINIMI || passi.length > PASSI_MASSIMI) problemi.push({ tipo: 'passi' });
  passi.forEach((p, i) => {
    const passo = i + 1;
    if (!p.conFoto) problemi.push({ tipo: 'foto', passo });
    const n = paroleDi(p.etichetta);
    if (n === 0) problemi.push({ tipo: 'etichetta', passo });
    else if (n > PAROLE_MASSIME_ETICHETTA) problemi.push({ tipo: 'lunga', passo });
  });
  return problemi;
}

/** Sposta l'elemento `da` di una posizione in su (-1) o in giù (+1). */
export function sposta<T>(lista: readonly T[], da: number, verso: -1 | 1): T[] {
  const a = da + verso;
  if (a < 0 || a >= lista.length) return [...lista];
  const copia = [...lista];
  [copia[da], copia[a]] = [copia[a] as T, copia[da] as T];
  return copia;
}
