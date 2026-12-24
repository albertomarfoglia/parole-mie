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
  {
    chiave: 'nonno-caffe',
    chi: 'nonno',
    azione: 'bere',
    cosa: 'caffe',
    testo: 'Il nonno beve il caffè',
    nonLoFa: ['sedia', 'albero'],
    nonCentra: ['scarpa', 'lampadina'],
  },
  {
    chiave: 'nipote-acqua',
    chi: 'nipote',
    azione: 'bere',
    cosa: 'acqua',
    testo: 'Il nipote beve l’acqua',
    nonLoFa: ['porta', 'luna'],
    nonCentra: ['forbici', 'sedia'],
  },
  {
    chiave: 'papa-pane',
    chi: 'papa',
    azione: 'mangiare',
    cosa: 'pane',
    testo: 'Il papà mangia il pane',
    nonLoFa: ['ombrello', 'stella'],
    nonCentra: ['chiave', 'scarpa'],
  },
  {
    chiave: 'nonna-minestra',
    chi: 'nonna',
    azione: 'cucinare',
    cosa: 'minestra',
    testo: 'La nonna cucina la minestra',
    nonLoFa: ['gatto', 'nuvola'],
    nonCentra: ['telefono', 'calzini'],
  },
  {
    chiave: 'mamma-riso',
    chi: 'mamma',
    azione: 'cucinare',
    cosa: 'riso',
    testo: 'La mamma cucina il riso',
    nonLoFa: ['cane', 'sedia'],
    nonCentra: ['radio', 'scarpa'],
  },
  {
    chiave: 'nonno-libro',
    chi: 'nonno',
    azione: 'leggere',
    cosa: 'libro',
    testo: 'Il nonno legge il libro',
    nonLoFa: ['gatto', 'lampadina'],
    nonCentra: ['banana', 'uovo'],
  },
  {
    chiave: 'mamma-lettera',
    chi: 'mamma',
    azione: 'scrivere',
    cosa: 'lettera',
    testo: 'La mamma scrive la lettera',
    nonLoFa: ['pesce', 'albero'],
    nonCentra: ['pizza', 'sapone'],
  },
  {
    chiave: 'nipote-quadro',
    chi: 'nipote',
    azione: 'dipingere',
    cosa: 'quadro',
    testo: 'Il nipote dipinge il quadro',
    nonLoFa: ['cane', 'porta'],
    nonCentra: ['acqua', 'gelato'],
  },
  {
    chiave: 'nonna-radio',
    chi: 'nonna',
    azione: 'ascoltare',
    cosa: 'radio',
    testo: 'La nonna ascolta la radio',
    nonLoFa: ['luna', 'ombrello'],
    nonCentra: ['uovo', 'mela'],
  },
  {
    chiave: 'papa-giornale',
    chi: 'papa',
    azione: 'leggere',
    cosa: 'giornale',
    testo: 'Il papà legge il giornale',
    nonLoFa: ['gatto', 'sedia'],
    nonCentra: ['mela', 'scarpa'],
  },
  {
    chiave: 'nonno-auto',
    chi: 'nonno',
    azione: 'guidare',
    cosa: 'auto',
    testo: 'Il nonno guida l’auto',
    nonLoFa: ['cane', 'albero'],
    nonCentra: ['banana', 'letto'],
  },
  {
    chiave: 'poliziotto-auto',
    chi: 'poliziotto',
    azione: 'guidare',
    cosa: 'auto',
    testo: 'Il poliziotto guida l’auto',
    nonLoFa: ['gatto', 'sole'],
    nonCentra: ['mela', 'cucchiaio'],
  },
  {
    chiave: 'infermiera-te',
    chi: 'infermiera',
    azione: 'bere',
    cosa: 'te',
    testo: 'L’infermiera beve il tè',
    nonLoFa: ['sedia', 'luna'],
    nonCentra: ['scarpa', 'chiave'],
  },
  {
    chiave: 'nipote-gatto',
    chi: 'nipote',
    azione: 'giocare',
    cosa: 'gatto',
    testo: 'Il nipote gioca con il gatto',
    nonLoFa: ['lampadina', 'sedia'],
    nonCentra: ['sole', 'luna'],
  },
  {
    chiave: 'mamma-vestito',
    chi: 'mamma',
    azione: 'lavare',
    cosa: 'vestito',
    testo: 'La mamma lava il vestito',
    nonLoFa: ['cane', 'albero'],
    nonCentra: ['sole', 'pizza'],
  },
  {
    chiave: 'papa-piatto',
    chi: 'papa',
    azione: 'lavare',
    cosa: 'piatto',
    testo: 'Il papà lava il piatto',
    nonLoFa: ['gatto', 'luna'],
    nonCentra: ['stella', 'nuvola'],
  },
  {
    chiave: 'nonna-torta',
    chi: 'nonna',
    azione: 'cucinare',
    cosa: 'torta',
    testo: 'La nonna cucina la torta',
    nonLoFa: ['pesce', 'sedia'],
    nonCentra: ['scarpa', 'radio'],
  },
  {
    chiave: 'nonno-pane',
    chi: 'nonno',
    azione: 'mangiare',
    cosa: 'pane',
    testo: 'Il nonno mangia il pane',
    nonLoFa: ['porta', 'stella'],
    nonCentra: ['forbici', 'chiave'],
  },
  {
    chiave: 'dottore-caffe',
    chi: 'dottore',
    azione: 'bere',
    cosa: 'caffe',
    testo: 'Il dottore beve il caffè',
    nonLoFa: ['albero', 'ombrello'],
    nonCentra: ['scarpa', 'sapone'],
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
  {
    chiave: 'compleanno',
    titolo: 'Il compleanno',
    openmoji: '1F382',
    battute: [
      { chi: 'altro', testo: 'Tanti auguri!' },
      { chi: 'lei', testo: 'Grazie mille' },
      { chi: 'altro', testo: 'Ecco la torta' },
      { chi: 'lei', testo: 'Che bella!' },
    ],
  },
  {
    chiave: 'parrucchiere',
    titolo: 'Dal parrucchiere',
    openmoji: '2702',
    battute: [
      { chi: 'altro', testo: 'Come li tagliamo?' },
      { chi: 'lei', testo: 'Corti, per favore' },
      { chi: 'altro', testo: 'Così va bene?' },
      { chi: 'lei', testo: 'Sì, perfetto' },
    ],
  },
  {
    chiave: 'ristorante',
    titolo: 'Al ristorante',
    openmoji: '1F355',
    battute: [
      { chi: 'altro', testo: 'Cosa ordina?' },
      { chi: 'lei', testo: 'Una pizza' },
      { chi: 'altro', testo: 'Da bere?' },
      { chi: 'lei', testo: 'Acqua, grazie' },
    ],
  },
  {
    chiave: 'visita',
    titolo: 'La visita',
    openmoji: '1F3E0',
    battute: [
      { chi: 'altro', testo: 'Ciao! Posso entrare?' },
      { chi: 'lei', testo: 'Sì, vieni' },
      { chi: 'altro', testo: 'Come stai oggi?' },
      { chi: 'lei', testo: 'Bene, grazie' },
    ],
  },
  {
    chiave: 'autobus',
    titolo: 'In autobus',
    openmoji: '1F68C',
    battute: [
      { chi: 'altro', testo: 'Scende alla prossima?' },
      { chi: 'lei', testo: 'Sì, grazie' },
      { chi: 'altro', testo: 'Prego, passi pure' },
      { chi: 'lei', testo: 'Grazie, gentile' },
    ],
  },
  {
    chiave: 'tempo',
    titolo: 'Che tempo fa?',
    openmoji: '2602',
    battute: [
      { chi: 'altro', testo: 'Che tempo fa fuori?' },
      { chi: 'lei', testo: 'Piove' },
      { chi: 'altro', testo: 'Prendi l’ombrello' },
      { chi: 'lei', testo: 'Sì, lo prendo' },
    ],
  },
  {
    chiave: 'spesa',
    titolo: 'La spesa',
    openmoji: '1F35E',
    battute: [
      { chi: 'altro', testo: 'Cosa manca in casa?' },
      { chi: 'lei', testo: 'Il pane' },
      { chi: 'altro', testo: 'Vado io a prenderlo' },
      { chi: 'lei', testo: 'Grazie' },
    ],
  },
];

export function chiaveAudioFrase(frase: string): string {
  return `frase-${frase}`;
}

export function chiaveAudioBattuta(dialogo: string, indice: number): string {
  return `dia-${dialogo}-${indice + 1}`;
}
