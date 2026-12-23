/**
 * Pacchetto dimostrativo: 48 parole d'uso quotidiano, 12 per tema, per provare l'app senza dati personali
 * (PRIV-3). Immagini OpenMoji 16.0.0 (CC BY-SA 4.0, https://openmoji.org/), audio generato
 * con Piper, voce Paola (vedi README). Il caregiver le carica e le toglie dalla scheda Parole.
 *
 * Nessun import: lo script `scripts/genera-audio.py` legge questo file con Node.
 */

export interface ParolaDemo {
  /** Parte dell'id della parola (`demo-<chiave>`) e dei nomi dei file audio. */
  chiave: string;
  testo: string;
  /** Sillabe; un test verifica che siano quelle proposte dalla sillabazione (SYL-1). */
  sillabe: string[];
  /** Indice nei temi iniziali (`testi.caregiver.temi.iniziali`). */
  tema: 0 | 1 | 2 | 3;
  /** Codice OpenMoji: file `immagini/<codice>.svg`. */
  openmoji: string;
}

export const PAROLE_DEMO: readonly ParolaDemo[] = [
  { chiave: 'nonna', testo: 'nonna', sillabe: ['non', 'na'], tema: 0, openmoji: '1F475' },
  { chiave: 'nonno', testo: 'nonno', sillabe: ['non', 'no'], tema: 0, openmoji: '1F474' },
  { chiave: 'mamma', testo: 'mamma', sillabe: ['mam', 'ma'], tema: 0, openmoji: '1F469' },
  { chiave: 'papa', testo: 'papà', sillabe: ['pa', 'pà'], tema: 0, openmoji: '1F468' },
  { chiave: 'letto', testo: 'letto', sillabe: ['let', 'to'], tema: 1, openmoji: '1F6CF' },
  { chiave: 'sedia', testo: 'sedia', sillabe: ['se', 'dia'], tema: 1, openmoji: '1FA91' },
  { chiave: 'chiave', testo: 'chiave', sillabe: ['chia', 've'], tema: 1, openmoji: '1F511' },
  {
    chiave: 'telefono',
    testo: 'telefono',
    sillabe: ['te', 'le', 'fo', 'no'],
    tema: 1,
    openmoji: '1F4F1',
  },
  { chiave: 'caffe', testo: 'caffè', sillabe: ['caf', 'fè'], tema: 2, openmoji: '2615' },
  { chiave: 'pane', testo: 'pane', sillabe: ['pa', 'ne'], tema: 2, openmoji: '1F35E' },
  { chiave: 'mela', testo: 'mela', sillabe: ['me', 'la'], tema: 2, openmoji: '1F34F' },
  { chiave: 'acqua', testo: 'acqua', sillabe: ['ac', 'qua'], tema: 2, openmoji: '1F4A7' },
  { chiave: 'auto', testo: 'auto', sillabe: ['au', 'to'], tema: 3, openmoji: '1F699' },
  { chiave: 'albero', testo: 'albero', sillabe: ['al', 'be', 'ro'], tema: 3, openmoji: '1F333' },
  { chiave: 'sole', testo: 'sole', sillabe: ['so', 'le'], tema: 3, openmoji: '2600' },
  { chiave: 'cane', testo: 'cane', sillabe: ['ca', 'ne'], tema: 3, openmoji: '1F415' },
  { chiave: 'bambino', testo: 'bambino', sillabe: ['bam', 'bi', 'no'], tema: 0, openmoji: '1F476' },
  {
    chiave: 'famiglia',
    testo: 'famiglia',
    sillabe: ['fa', 'mi', 'glia'],
    tema: 0,
    openmoji: '1F46A',
  },
  { chiave: 'anello', testo: 'anello', sillabe: ['a', 'nel', 'lo'], tema: 0, openmoji: '1F48D' },
  { chiave: 'regalo', testo: 'regalo', sillabe: ['re', 'ga', 'lo'], tema: 0, openmoji: '1F381' },
  { chiave: 'torta', testo: 'torta', sillabe: ['tor', 'ta'], tema: 0, openmoji: '1F382' },
  { chiave: 'festa', testo: 'festa', sillabe: ['fe', 'sta'], tema: 0, openmoji: '1F389' },
  { chiave: 'lettera', testo: 'lettera', sillabe: ['let', 'te', 'ra'], tema: 0, openmoji: '2709' },
  { chiave: 'gatto', testo: 'gatto', sillabe: ['gat', 'to'], tema: 0, openmoji: '1F408' },
  { chiave: 'porta', testo: 'porta', sillabe: ['por', 'ta'], tema: 1, openmoji: '1F6AA' },
  {
    chiave: 'finestra',
    testo: 'finestra',
    sillabe: ['fi', 'ne', 'stra'],
    tema: 1,
    openmoji: '1FA9F',
  },
  { chiave: 'divano', testo: 'divano', sillabe: ['di', 'va', 'no'], tema: 1, openmoji: '1F6CB' },
  { chiave: 'doccia', testo: 'doccia', sillabe: ['doc', 'cia'], tema: 1, openmoji: '1F6BF' },
  { chiave: 'sapone', testo: 'sapone', sillabe: ['sa', 'po', 'ne'], tema: 1, openmoji: '1F9FC' },
  {
    chiave: 'spazzolino',
    testo: 'spazzolino',
    sillabe: ['spaz', 'zo', 'li', 'no'],
    tema: 1,
    openmoji: '1FAA5',
  },
  { chiave: 'sveglia', testo: 'sveglia', sillabe: ['sve', 'glia'], tema: 1, openmoji: '23F0' },
  { chiave: 'forbici', testo: 'forbici', sillabe: ['for', 'bi', 'ci'], tema: 1, openmoji: '2702' },
  { chiave: 'banana', testo: 'banana', sillabe: ['ba', 'na', 'na'], tema: 2, openmoji: '1F34C' },
  { chiave: 'arancia', testo: 'arancia', sillabe: ['a', 'ran', 'cia'], tema: 2, openmoji: '1F34A' },
  { chiave: 'pizza', testo: 'pizza', sillabe: ['piz', 'za'], tema: 2, openmoji: '1F355' },
  {
    chiave: 'bicchiere',
    testo: 'bicchiere',
    sillabe: ['bic', 'chie', 're'],
    tema: 2,
    openmoji: '1F95B',
  },
  { chiave: 'uovo', testo: 'uovo', sillabe: ['uo', 'vo'], tema: 2, openmoji: '1F95A' },
  {
    chiave: 'formaggio',
    testo: 'formaggio',
    sillabe: ['for', 'mag', 'gio'],
    tema: 2,
    openmoji: '1F9C0',
  },
  {
    chiave: 'pomodoro',
    testo: 'pomodoro',
    sillabe: ['po', 'mo', 'do', 'ro'],
    tema: 2,
    openmoji: '1F345',
  },
  { chiave: 'gelato', testo: 'gelato', sillabe: ['ge', 'la', 'to'], tema: 2, openmoji: '1F366' },
  { chiave: 'fiore', testo: 'fiore', sillabe: ['fio', 're'], tema: 3, openmoji: '1F33C' },
  { chiave: 'casa', testo: 'casa', sillabe: ['ca', 'sa'], tema: 3, openmoji: '1F3E0' },
  { chiave: 'autobus', testo: 'autobus', sillabe: ['au', 'to', 'bus'], tema: 3, openmoji: '1F68C' },
  {
    chiave: 'bicicletta',
    testo: 'bicicletta',
    sillabe: ['bi', 'ci', 'clet', 'ta'],
    tema: 3,
    openmoji: '1F6B2',
  },
  { chiave: 'treno', testo: 'treno', sillabe: ['tre', 'no'], tema: 3, openmoji: '1F686' },
  { chiave: 'luna', testo: 'luna', sillabe: ['lu', 'na'], tema: 3, openmoji: '1F319' },
  { chiave: 'mare', testo: 'mare', sillabe: ['ma', 're'], tema: 3, openmoji: '1F30A' },
  { chiave: 'uccello', testo: 'uccello', sillabe: ['uc', 'cel', 'lo'], tema: 3, openmoji: '1F426' },
];

export const PREFISSO_DEMO = 'demo-';
