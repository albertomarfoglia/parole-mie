/**
 * Sequenze di prova per «Metti in ordine» (COG-ORD, COG-3): attività quotidiane in 4 passi,
 * con icone OpenMoji 16.0.0 (CC BY-SA 4.0) e audio di ogni passo generato con Piper.
 * Si caricano e si tolgono insieme alle parole di prova.
 *
 * Nessun import: lo script `scripts/genera-audio.py` legge questo file con Node.
 */

export interface PassoDemo {
  /** Etichetta del passo, al massimo 2 parole (A11Y-1); è anche il testo dell'audio. */
  etichetta: string;
  /** Codice OpenMoji: file `immagini/<codice>.svg`. */
  openmoji: string;
}

export interface SequenzaDemo {
  /** Parte dell'id della sequenza (`demo-seq-<chiave>`) e dei nomi dei file audio. */
  chiave: string;
  titolo: string;
  passi: PassoDemo[];
}

export const SEQUENZE_DEMO: readonly SequenzaDemo[] = [
  {
    chiave: 'caffe',
    titolo: 'Fare il caffè',
    passi: [
      { etichetta: 'L’acqua', openmoji: '1F4A7' },
      { etichetta: 'Sul fuoco', openmoji: '1F525' },
      { etichetta: 'Nella tazzina', openmoji: '2615' },
      { etichetta: 'Mescola', openmoji: '1F944' },
    ],
  },
  {
    chiave: 'denti',
    titolo: 'Lavarsi i denti',
    passi: [
      { etichetta: 'Lo spazzolino', openmoji: '1FAA5' },
      { etichetta: 'L’acqua', openmoji: '1F6B0' },
      { etichetta: 'I denti', openmoji: '1F9B7' },
      { etichetta: 'Sorridi!', openmoji: '1F601' },
    ],
  },
];

/** Nome del file audio di un passo, senza estensione. */
export function chiaveAudioPasso(sequenza: string, indice: number): string {
  return `seq-${sequenza}-${indice + 1}`;
}
