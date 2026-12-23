/**
 * PIN dell'area caregiver (CARE-1).
 *
 * PRIV-4: il PIN è una barriera d'uso, non una protezione dei dati. Si salva come impronta
 * PBKDF2-SHA256 con sale casuale, così non compare in chiaro nel backup, ma chi ha il
 * tablet in mano può comunque leggere i dati del browser.
 */

export const LUNGHEZZA_PIN = 4;
export const ITERAZIONI = 100_000;
/** Decisione C1: frase da scrivere per reimpostare un PIN dimenticato, senza perdere dati. */
export const FRASE_REIMPOSTA = 'CANCELLA PIN';

const PREFISSO = 'pbkdf2-sha256';

export function pinValido(pin: string): boolean {
  return new RegExp(`^\\d{${LUNGHEZZA_PIN}}$`).test(pin);
}

export function fraseReimpostaCorretta(testo: string): boolean {
  return testo.trim().replace(/\s+/g, ' ').toUpperCase() === FRASE_REIMPOSTA;
}

const inBase64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b));
const daBase64 = (s: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function deriva(
  pin: string,
  sale: Uint8Array<ArrayBuffer>,
  iterazioni: number,
): Promise<Uint8Array> {
  const chiave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bit = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: iterazioni },
    chiave,
    256,
  );
  return new Uint8Array(bit);
}

/** Impronta da salvare in `Settings.pinHash`: `pbkdf2-sha256$iterazioni$sale$hash`. */
export async function improntaPin(pin: string, iterazioni: number = ITERAZIONI): Promise<string> {
  if (!pinValido(pin)) throw new Error('Il PIN deve avere 4 cifre');
  const sale = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriva(pin, sale, iterazioni);
  return [PREFISSO, iterazioni, inBase64(sale), inBase64(hash)].join('$');
}

export async function verificaPin(pin: string, impronta: string): Promise<boolean> {
  const [prefisso, iter, sale, hash] = impronta.split('$');
  if (prefisso !== PREFISSO || !iter || !sale || !hash || !pinValido(pin)) return false;
  const calcolato = inBase64(await deriva(pin, daBase64(sale), Number(iter)));
  return calcolato === hash;
}
