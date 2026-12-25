/** Smartphone in verticale (A11Y-9, decisione L1): stessa soglia delle regole CSS `max-width: 599px`. */
export const SOGLIA_TELEFONO = '(max-width: 599px)';

/** Vero sullo smartphone. Senza `matchMedia` (test unitari) si considera un tablet. */
export function eTelefono(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(SOGLIA_TELEFONO).matches;
}
