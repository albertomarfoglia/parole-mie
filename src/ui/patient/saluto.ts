/**
 * Saluto audio della home (HOME-2, decisione F3): suona da solo una volta quando la home
 * riappare dopo un tocco (per esempio alla fine di una sessione). All'apertura dell'app
 * Chrome blocca l'audio prima del primo tocco: resta il pulsante con l'altoparlante.
 */
let daFare = true;

export function salutoDaFare(): boolean {
  const attivato = navigator.userActivation?.hasBeenActive ?? false;
  if (!daFare || !attivato) return false;
  daFare = false;
  return true;
}

/** Alla fine di una sessione il saluto torna a suonare al rientro nella home. */
export function salutaDiNuovo(): void {
  daFare = true;
}
