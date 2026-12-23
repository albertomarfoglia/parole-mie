/** CARE-1: uscita automatica dall'area caregiver dopo 5 minuti senza interazione. */
export const INATTIVITA_MASSIMA_MS = 5 * 60_000;

export function sessioneScaduta(
  ultimaAttivita: number,
  now: number,
  limite = INATTIVITA_MASSIMA_MS,
): boolean {
  return now - ultimaAttivita >= limite;
}

/**
 * Sorveglia l'inattività: `segnala()` a ogni interazione, `ferma()` all'uscita.
 * Controlla ogni `passoMs` e chiama `allaScadenza` una volta sola.
 */
export function sorvegliaInattivita(
  allaScadenza: () => void,
  opzioni: { limite?: number; passoMs?: number; adesso?: () => number } = {},
): { segnala: () => void; ferma: () => void } {
  const adesso = opzioni.adesso ?? Date.now;
  const limite = opzioni.limite ?? INATTIVITA_MASSIMA_MS;
  let ultima = adesso();
  const timer = setInterval(() => {
    if (sessioneScaduta(ultima, adesso(), limite)) {
      clearInterval(timer);
      allaScadenza();
    }
  }, opzioni.passoMs ?? 10_000);
  return {
    segnala: () => {
      ultima = adesso();
    },
    ferma: () => clearInterval(timer),
  };
}
