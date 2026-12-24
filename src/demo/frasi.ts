/**
 * Frasi di «Chi fa cosa» e dialoghi di prova (EX-FRA, EX-DIA, decisione I9), costruiti con le
 * parole del pacchetto dimostrativo; audio generato con Piper. Si caricano e si tolgono insieme
 * alle parole di prova.
 *
 * Nessun import: lo script `scripts/genera-audio.py` legge questo file con Node.
 */

export interface FraseDemo {
  /** Parte dell'id della frase (`demo-frase-<chiave>`) e del nome del file audio. */
  chiave: string;
  /** Chiavi delle parole di prova: una persona, un verbo, un oggetto. */
  chi: string;
  azione: string;
  cosa: string;
  testo: string;
  /** Foto sbagliate per il «chi»: chi o che cosa non può fare l'azione (decisione I3). */
  nonLoFa: string[];
  /** Foto sbagliate per il «cosa»: su cui l'azione non ha senso. */
  nonCentra: string[];
}

export const FRASI_DEMO: readonly FraseDemo[] = [
  {
    chiave: 'nonna-acqua',
    chi: 'nonna',
    azione: 'bere',
    cosa: 'acqua',
    testo: 'La nonna beve l’acqua',
    nonLoFa: ['sedia', 'sole'],
    nonCentra: ['scarpa', 'forbici'],
  },
  {
    chiave: 'mamma-pane',
    chi: 'mamma',
    azione: 'mangiare',
    cosa: 'pane',
    testo: 'La mamma mangia il pane',
    nonLoFa: ['albero', 'lampadina'],
    nonCentra: ['sapone', 'calzini'],
  },
  {
    chiave: 'papa-pasta',
    chi: 'papa',
    azione: 'cucinare',
    cosa: 'pasta',
    testo: 'Il papà cucina la pasta',
    nonLoFa: ['gatto', 'ombrello'],
    nonCentra: ['specchio', 'bicicletta'],
  },
  {
    chiave: 'nonno-giornale',
    chi: 'nonno',
    azione: 'leggere',
    cosa: 'giornale',
    testo: 'Il nonno legge il giornale',
    nonLoFa: ['cane', 'pesce'],
    nonCentra: ['pane', 'banana'],
  },
  {
    chiave: 'mamma-maglietta',
    chi: 'mamma',
    azione: 'lavare',
    cosa: 'maglietta',
    testo: 'La mamma lava la maglietta',
    nonLoFa: ['luna', 'radio'],
    nonCentra: ['sole', 'pizza'],
  },
  {
    chiave: 'nonna-lettera',
    chi: 'nonna',
    azione: 'scrivere',
    cosa: 'lettera',
    testo: 'La nonna scrive la lettera',
    nonLoFa: ['uccello', 'sedia'],
    nonCentra: ['mare', 'gelato'],
  },
  {
    chiave: 'mamma-auto',
    chi: 'mamma',
    azione: 'guidare',
    cosa: 'auto',
    testo: 'La mamma guida l’auto',
    nonLoFa: ['gatto', 'albero'],
    nonCentra: ['banana', 'letto'],
  },
  {
    chiave: 'nonno-radio',
    chi: 'nonno',
    azione: 'ascoltare',
    cosa: 'radio',
    testo: 'Il nonno ascolta la radio',
    nonLoFa: ['sedia', 'pesce'],
    nonCentra: ['pane', 'forbici'],
  },
  {
    chiave: 'nonna-quadro',
    chi: 'nonna',
    azione: 'dipingere',
    cosa: 'quadro',
    testo: 'La nonna dipinge il quadro',
    nonLoFa: ['cane', 'luna'],
    nonCentra: ['acqua', 'uovo'],
  },
  {
    chiave: 'papa-libro',
    chi: 'papa',
    azione: 'leggere',
    cosa: 'libro',
    testo: 'Il papà legge il libro',
    nonLoFa: ['gatto', 'porta'],
    nonCentra: ['mela', 'sapone'],
  },
  {
    chiave: 'mamma-caffe',
    chi: 'mamma',
    azione: 'bere',
    cosa: 'caffe',
    testo: 'La mamma beve il caffè',
    nonLoFa: ['sedia', 'albero'],
    nonCentra: ['scarpa', 'chiave'],
  },
  {
    chiave: 'nonno-mela',
    chi: 'nonno',
    azione: 'mangiare',
    cosa: 'mela',
    testo: 'Il nonno mangia la mela',
    nonLoFa: ['lampadina', 'ombrello'],
    nonCentra: ['telefono', 'forbici'],
  },
  {
    chiave: 'nonna-pesce',
    chi: 'nonna',
    azione: 'cucinare',
    cosa: 'pesce',
    testo: 'La nonna cucina il pesce',
    nonLoFa: ['gatto', 'sole'],
    nonCentra: ['scarpa', 'radio'],
  },
  {
    chiave: 'papa-auto',
    chi: 'papa',
    azione: 'lavare',
    cosa: 'auto',
    testo: 'Il papà lava l’auto',
    nonLoFa: ['cane', 'luna'],
    nonCentra: ['sole', 'pizza'],
  },
  {
    chiave: 'dottore-lettera',
    chi: 'dottore',
    azione: 'scrivere',
    cosa: 'lettera',
    testo: 'Il dottore scrive la lettera',
    nonLoFa: ['gatto', 'sedia'],
    nonCentra: ['gelato', 'sole'],
  },
  {
    chiave: 'nonno-pizza',
    chi: 'nonno',
    azione: 'cucinare',
    cosa: 'pizza',
    testo: 'Il nonno cucina la pizza',
    nonLoFa: ['uccello', 'porta'],
    nonCentra: ['calzini', 'luna'],
  },
  {
    chiave: 'nipote-gelato',
    chi: 'nipote',
    azione: 'mangiare',
    cosa: 'gelato',
    testo: 'Il nipote mangia il gelato',
    nonLoFa: ['albero', 'lampadina'],
    nonCentra: ['forbici', 'scarpa'],
  },
  {
    chiave: 'nonna-te',
    chi: 'nonna',
    azione: 'bere',
    cosa: 'te',
    testo: 'La nonna beve il tè',
    nonLoFa: ['sedia', 'ombrello'],
    nonCentra: ['chiave', 'letto'],
  },
  {
    chiave: 'nipote-pallone',
    chi: 'nipote',
    azione: 'giocare',
    cosa: 'pallone',
    testo: 'Il nipote gioca con il pallone',
    nonLoFa: ['lampadina', 'sedia'],
    nonCentra: ['sapone', 'forbici'],
  },
  {
    chiave: 'mamma-piatto',
    chi: 'mamma',
    azione: 'lavare',
    cosa: 'piatto',
    testo: 'La mamma lava il piatto',
    nonLoFa: ['gatto', 'albero'],
    nonCentra: ['sole', 'luna'],
  },
  {
    chiave: 'dottore-autobus',
    chi: 'dottore',
    azione: 'guidare',
    cosa: 'autobus',
    testo: 'Il dottore guida l’autobus',
    nonLoFa: ['gatto', 'fiore'],
    nonCentra: ['mela', 'pera'],
  },
  {
    chiave: 'infermiera-giornale',
    chi: 'infermiera',
    azione: 'leggere',
    cosa: 'giornale',
    testo: 'L’infermiera legge il giornale',
    nonLoFa: ['cane', 'sedia'],
    nonCentra: ['uovo', 'banana'],
  },
  {
    chiave: 'papa-chitarra',
    chi: 'papa',
    azione: 'ascoltare',
    cosa: 'chitarra',
    testo: 'Il papà ascolta la chitarra',
    nonLoFa: ['albero', 'scarpa'],
    nonCentra: ['pane', 'sale'],
  },
  {
    chiave: 'mamma-minestra',
    chi: 'mamma',
    azione: 'mangiare',
    cosa: 'minestra',
    testo: 'La mamma mangia la minestra',
    nonLoFa: ['sedia', 'luna'],
    nonCentra: ['scarpa', 'chiave'],
  },
];

export interface BattutaDemo {
  chi: 'altro' | 'lei';
  testo: string;
}

export interface DialogoDemo {
  /** Parte dell'id del dialogo (`demo-dialogo-<chiave>`) e dei nomi dei file audio. */
  chiave: string;
  titolo: string;
  /** Codice OpenMoji della foto della scena: file `immagini/<codice>.svg`. */
  openmoji: string;
  battute: BattutaDemo[];
}

export const DIALOGHI_DEMO: readonly DialogoDemo[] = [
  {
    chiave: 'bar',
    titolo: 'Al bar',
    openmoji: '2615',
    battute: [
      { chi: 'altro', testo: 'Buongiorno, cosa prende?' },
      { chi: 'lei', testo: 'Un caffè, per favore' },
      { chi: 'altro', testo: 'Ecco il caffè' },
      { chi: 'lei', testo: 'Grazie' },
    ],
  },
  {
    chiave: 'telefono',
    titolo: 'Al telefono',
    openmoji: '1F4DE',
    battute: [
      { chi: 'altro', testo: 'Pronto, come stai?' },
      { chi: 'lei', testo: 'Bene, grazie' },
      { chi: 'altro', testo: 'Ci vediamo domani?' },
      { chi: 'lei', testo: 'Sì, a domani' },
    ],
  },
  {
    chiave: 'medico',
    titolo: 'Dal medico',
    openmoji: '1F9D1-200D-2695-FE0F',
    battute: [
      { chi: 'altro', testo: 'Buongiorno, come sta?' },
      { chi: 'lei', testo: 'Ho mal di testa' },
      { chi: 'altro', testo: 'Da quando?' },
      { chi: 'lei', testo: 'Da ieri' },
    ],
  },
  {
    chiave: 'farmacia',
    titolo: 'In farmacia',
    openmoji: '1F48A',
    battute: [
      { chi: 'altro', testo: 'Buongiorno, mi dica' },
      { chi: 'lei', testo: 'La mia medicina, per favore' },
      { chi: 'altro', testo: 'Ecco a lei' },
      { chi: 'lei', testo: 'Grazie, arrivederci' },
    ],
  },
  {
    chiave: 'tavola',
    titolo: 'A tavola',
    openmoji: '1F35D',
    battute: [
      { chi: 'altro', testo: 'Hai fame?' },
      { chi: 'lei', testo: 'Sì, tanta' },
      { chi: 'altro', testo: 'Vuoi la pasta?' },
      { chi: 'lei', testo: 'Sì, grazie' },
    ],
  },
  {
    chiave: 'mercato',
    titolo: 'Al mercato',
    openmoji: '1F34F',
    battute: [
      { chi: 'altro', testo: 'Cosa le do?' },
      { chi: 'lei', testo: 'Un chilo di mele' },
      { chi: 'altro', testo: 'Altro?' },
      { chi: 'lei', testo: 'No, basta così' },
    ],
  },
  {
    chiave: 'mattino',
    titolo: 'Buongiorno',
    openmoji: '2600',
    battute: [
      { chi: 'altro', testo: 'Buongiorno! Hai dormito bene?' },
      { chi: 'lei', testo: 'Sì, bene' },
      { chi: 'altro', testo: 'Facciamo colazione?' },
      { chi: 'lei', testo: 'Sì, un caffè' },
    ],
  },
  {
    chiave: 'passeggiata',
    titolo: 'La passeggiata',
    openmoji: '1F333',
    battute: [
      { chi: 'altro', testo: 'Usciamo a fare due passi?' },
      { chi: 'lei', testo: 'Sì, volentieri' },
      { chi: 'altro', testo: 'Prendi la giacca' },
      { chi: 'lei', testo: 'Eccola' },
    ],
  },
  {
    chiave: 'sera',
    titolo: 'Buonanotte',
    openmoji: '1F319',
    battute: [
      { chi: 'altro', testo: 'Vuoi andare a dormire?' },
      { chi: 'lei', testo: 'Sì, un po’' },
      { chi: 'altro', testo: 'Buonanotte' },
      { chi: 'lei', testo: 'Buonanotte, a domani' },
    ],
  },
];

export function chiaveAudioFrase(frase: string): string {
  return `frase-${frase}`;
}

export function chiaveAudioBattuta(dialogo: string, indice: number): string {
  return `dia-${dialogo}-${indice + 1}`;
}
