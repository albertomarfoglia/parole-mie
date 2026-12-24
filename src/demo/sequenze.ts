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
  {
    chiave: 'vestirsi',
    titolo: 'Vestirsi',
    passi: [
      { etichetta: 'La maglietta', openmoji: '1F455' },
      { etichetta: 'I pantaloni', openmoji: '1F456' },
      { etichetta: 'I calzini', openmoji: '1F9E6' },
      { etichetta: 'Le scarpe', openmoji: '1F45E' },
    ],
  },
  {
    chiave: 'tavola',
    titolo: 'Apparecchiare la tavola',
    passi: [
      { etichetta: 'Il piatto', openmoji: '1F37D' },
      { etichetta: 'Le posate', openmoji: '1F374' },
      { etichetta: 'Il bicchiere', openmoji: '1F95B' },
      { etichetta: 'Il pane', openmoji: '1F35E' },
    ],
  },
  {
    chiave: 'doccia',
    titolo: 'Fare la doccia',
    passi: [
      { etichetta: 'L’acqua', openmoji: '1F6BF' },
      { etichetta: 'Il sapone', openmoji: '1F9FC' },
      { etichetta: 'Sciacquare', openmoji: '1F4A7' },
      { etichetta: 'Vestirsi', openmoji: '1F455' },
    ],
  },
  {
    chiave: 'uscire',
    titolo: 'Uscire di casa',
    passi: [
      { etichetta: 'La giacca', openmoji: '1F9E5' },
      { etichetta: 'Le chiavi', openmoji: '1F511' },
      { etichetta: 'La porta', openmoji: '1F6AA' },
      { etichetta: 'Fuori', openmoji: '1F333' },
    ],
  },
  {
    chiave: 'te',
    titolo: 'Preparare il tè',
    passi: [
      { etichetta: 'L’acqua', openmoji: '1F4A7' },
      { etichetta: 'Sul fuoco', openmoji: '1F525' },
      { etichetta: 'Il tè', openmoji: '1F375' },
      { etichetta: 'Mescola', openmoji: '1F944' },
    ],
  },
  {
    chiave: 'pasta',
    titolo: 'Cucinare la pasta',
    passi: [
      { etichetta: 'La pentola', openmoji: '1F372' },
      { etichetta: 'Il fuoco', openmoji: '1F525' },
      { etichetta: 'La pasta', openmoji: '1F35D' },
      { etichetta: 'Il formaggio', openmoji: '1F9C0' },
    ],
  },
  {
    chiave: 'mani',
    titolo: 'Lavarsi le mani',
    passi: [
      { etichetta: 'Il rubinetto', openmoji: '1F6B0' },
      { etichetta: 'Il sapone', openmoji: '1F9FC' },
      { etichetta: 'Sciacquare', openmoji: '1F4A7' },
      { etichetta: 'Fatto!', openmoji: '1F601' },
    ],
  },
  {
    chiave: 'dormire',
    titolo: 'Andare a dormire',
    passi: [
      { etichetta: 'La sera', openmoji: '1F319' },
      { etichetta: 'I denti', openmoji: '1FAA5' },
      { etichetta: 'Il letto', openmoji: '1F6CF' },
      { etichetta: 'Buonanotte', openmoji: '1F634' },
    ],
  },
  {
    chiave: 'colazione',
    titolo: 'Fare colazione',
    passi: [
      { etichetta: 'Il caffè', openmoji: '2615' },
      { etichetta: 'Il cornetto', openmoji: '1F950' },
      { etichetta: 'La frutta', openmoji: '1F34F' },
      { etichetta: 'Buona giornata!', openmoji: '2600' },
    ],
  },
  {
    chiave: 'bus',
    titolo: 'Prendere l’autobus',
    passi: [
      { etichetta: 'La giacca', openmoji: '1F9E5' },
      { etichetta: 'A piedi', openmoji: '1F6B6' },
      { etichetta: 'L’autobus', openmoji: '1F68C' },
      { etichetta: 'Il negozio', openmoji: '1F3EA' },
    ],
  },
  {
    chiave: 'fiore',
    titolo: 'Piantare un fiore',
    passi: [
      { etichetta: 'La pianta', openmoji: '1FAB4' },
      { etichetta: 'L’acqua', openmoji: '1F4A7' },
      { etichetta: 'Il sole', openmoji: '2600' },
      { etichetta: 'Il fiore', openmoji: '1F33C' },
    ],
  },
  {
    chiave: 'pizza',
    titolo: 'Fare la pizza',
    passi: [
      { etichetta: 'Il pomodoro', openmoji: '1F345' },
      { etichetta: 'Il formaggio', openmoji: '1F9C0' },
      { etichetta: 'Nel forno', openmoji: '1F525' },
      { etichetta: 'La pizza', openmoji: '1F355' },
    ],
  },
];

/** Nome del file audio di un passo, senza estensione. */
export function chiaveAudioPasso(sequenza: string, indice: number): string {
  return `seq-${sequenza}-${indice + 1}`;
}
