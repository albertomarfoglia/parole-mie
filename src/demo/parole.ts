/**
 * Pacchetto dimostrativo: 16 parole d'uso quotidiano per provare l'app senza dati personali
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
];

export const PREFISSO_DEMO = 'demo-';
