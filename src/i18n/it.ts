/**
 * Testi dell'interfaccia in italiano (CODE-3). Nessun testo va scritto nei componenti.
 * Le altre lingue dovranno rispettare il tipo `Testi`.
 *
 * Regola A11Y-1: le etichette dei pulsanti della paziente hanno al massimo 1–2 parole.
 */
export const testi = {
  app: {
    nome: 'Parole Mie',
  },
  home: {
    saluto: 'Ciao!',
    ascoltaSaluto: 'Ascolta il saluto',
    allenati: 'Allenati',
    /** Testo del mockup 01; 3 parole contro le 1–2 di A11Y-1: da decidere in M1. */
    progressi: 'I miei progressi',
    areaCaregiver: 'Area caregiver',
  },
  traguardo: {
    /** Sotto il numero dei minuti fatti oggi, es. "di 15 min". */
    diMinuti: 'di {totale} min',
    descrizione: '{fatti} minuti di pratica su {totale}',
  },
} as const;

type Stringhe<T> = { readonly [K in keyof T]: T[K] extends string ? string : Stringhe<T[K]> };

/** Forma che ogni file di lingua deve avere. */
export type Testi = Stringhe<typeof testi>;

/**
 * Sostituisce i segnaposto `{nome}` con i valori dati.
 * Un segnaposto senza valore resta com'è, così l'errore si vede subito.
 */
export function fmt(modello: string, valori: Readonly<Record<string, string | number>>): string {
  return modello.replace(/\{(\w+)\}/g, (intero, chiave: string) => {
    const valore = valori[chiave];
    return valore === undefined ? intero : String(valore);
  });
}
