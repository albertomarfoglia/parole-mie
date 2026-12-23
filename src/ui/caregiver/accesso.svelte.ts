/** Area caregiver sbloccata con il PIN. Si ribloccca uscendo o dopo 5 minuti di inattività. */
export const accesso = $state({ sbloccato: false });

export function sblocca(): void {
  accesso.sbloccato = true;
}

export function blocca(): void {
  accesso.sbloccato = false;
}
