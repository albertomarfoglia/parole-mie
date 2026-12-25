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
  {
    chiave: 'spesa',
    titolo: 'Fare la spesa',
    passi: [
      { etichetta: 'La lista', openmoji: '1F4DD' },
      { etichetta: 'Il carrello', openmoji: '1F6D2' },
      { etichetta: 'Si paga', openmoji: '1F4B3' },
      { etichetta: 'A casa', openmoji: '1F3E0' },
    ],
  },
  {
    chiave: 'torta',
    titolo: 'Fare la torta',
    passi: [
      { etichetta: 'Le uova', openmoji: '1F95A' },
      { etichetta: 'La farina', openmoji: '1F33E' },
      { etichetta: 'In forno', openmoji: '1F525' },
      { etichetta: 'La torta', openmoji: '1F382' },
    ],
  },
  {
    chiave: 'telefonare',
    titolo: 'Telefonare',
    passi: [
      { etichetta: 'Il telefono', openmoji: '1F4F1' },
      { etichetta: 'Il numero', openmoji: '1F522' },
      { etichetta: 'Pronto!', openmoji: '1F4DE' },
      { etichetta: 'Ciao!', openmoji: '1F44B' },
    ],
  },
  {
    chiave: 'lettera',
    titolo: 'Spedire una lettera',
    passi: [
      { etichetta: 'La penna', openmoji: '1F58A' },
      { etichetta: 'Si scrive', openmoji: '270D' },
      { etichetta: 'La busta', openmoji: '2709' },
      { etichetta: 'Alla posta', openmoji: '1F4EE' },
    ],
  },
  {
    chiave: 'uovo',
    titolo: 'Cuocere un uovo',
    passi: [
      { etichetta: 'L’uovo', openmoji: '1F95A' },
      { etichetta: 'La padella', openmoji: '1F373' },
      { etichetta: 'Il sale', openmoji: '1F9C2' },
      { etichetta: 'Nel piatto', openmoji: '1F37D' },
    ],
  },
  {
    chiave: 'insalata',
    titolo: 'Fare l’insalata',
    passi: [
      { etichetta: 'La lattuga', openmoji: '1F96C' },
      { etichetta: 'Si lava', openmoji: '1F6B0' },
      { etichetta: 'Si taglia', openmoji: '1F52A' },
      { etichetta: 'Nel piatto', openmoji: '1F957' },
    ],
  },
  {
    chiave: 'mare',
    titolo: 'Andare al mare',
    passi: [
      { etichetta: 'Il costume', openmoji: '1F459' },
      { etichetta: 'In auto', openmoji: '1F697' },
      { etichetta: 'La spiaggia', openmoji: '1F3D6' },
      { etichetta: 'Il bagno', openmoji: '1F30A' },
    ],
  },
  {
    chiave: 'compleanno',
    titolo: 'La festa di compleanno',
    passi: [
      { etichetta: 'La torta', openmoji: '1F382' },
      { etichetta: 'Le candeline', openmoji: '1F56F' },
      { etichetta: 'Si soffia', openmoji: '1F4A8' },
      { etichetta: 'Il regalo', openmoji: '1F381' },
    ],
  },
  {
    chiave: 'cane',
    titolo: 'Portare fuori il cane',
    passi: [
      { etichetta: 'Il cane', openmoji: '1F415' },
      { etichetta: 'Si esce', openmoji: '1F6AA' },
      { etichetta: 'Al parco', openmoji: '1F333' },
      { etichetta: 'A casa', openmoji: '1F3E0' },
    ],
  },
  {
    chiave: 'medicina',
    titolo: 'Prendere la medicina',
    passi: [
      { etichetta: 'La pillola', openmoji: '1F48A' },
      { etichetta: 'L’acqua', openmoji: '1F6B0' },
      { etichetta: 'Si beve', openmoji: '1F964' },
      { etichetta: 'Fatto!', openmoji: '2764' },
    ],
  },
  {
    chiave: 'piatti',
    titolo: 'Lavare i piatti',
    passi: [
      { etichetta: 'I piatti', openmoji: '1F37D' },
      { etichetta: 'Il sapone', openmoji: '1F9FC' },
      { etichetta: 'L’acqua', openmoji: '1F6B0' },
      { etichetta: 'Puliti!', openmoji: '1FAE7' },
    ],
  },
  {
    chiave: 'barba',
    titolo: 'Farsi la barba',
    passi: [
      { etichetta: 'La schiuma', openmoji: '1F9F4' },
      { etichetta: 'Il rasoio', openmoji: '1FA92' },
      { etichetta: 'L’acqua', openmoji: '1F6B0' },
      { etichetta: 'Lo specchio', openmoji: '1FA9E' },
    ],
  },
  {
    chiave: 'capelli',
    titolo: 'Lavarsi i capelli',
    passi: [
      { etichetta: 'L’acqua', openmoji: '1F6BF' },
      { etichetta: 'Lo shampoo', openmoji: '1F9F4' },
      { etichetta: 'Si sciacqua', openmoji: '1F4A7' },
      { etichetta: 'Il pettine', openmoji: '1FAAE' },
    ],
  },
  {
    chiave: 'treno',
    titolo: 'Prendere il treno',
    passi: [
      { etichetta: 'Il biglietto', openmoji: '1F3AB' },
      { etichetta: 'La stazione', openmoji: '1F689' },
      { etichetta: 'Il treno', openmoji: '1F686' },
      { etichetta: 'Si parte', openmoji: '1F44B' },
    ],
  },
];

/** Nome del file audio di un passo, senza estensione. */
export function chiaveAudioPasso(sequenza: string, indice: number): string {
  return `seq-${sequenza}-${indice + 1}`;
}
