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
];

export function chiaveAudioFrase(frase: string): string {
  return `frase-${frase}`;
}

export function chiaveAudioBattuta(dialogo: string, indice: number): string {
  return `dia-${dialogo}-${indice + 1}`;
}
