import { describe, expect, it } from 'vitest';
import { cellaPagina, csvDi, tabellaCognitivi, tabellaParole, tabellaSettimane } from './reportCsv';

describe('tabelle del report (CARE-6, COG-2)', () => {
  it('settimane: percentuali da 0 a 100 e celle vuote quando manca il dato', () => {
    const t = tabellaSettimane([
      {
        dal: '2026-12-21',
        minuti: 42,
        giorniPratica: 4,
        tentativiNom: 8,
        accuratezzaNom: 0.375,
        aiutoMedioNom: 1.25,
        umore: undefined,
      },
    ]);
    expect(t.intestazione[0]).toBe('Settimana dal');
    expect(csvDi(t).split('\r\n')[1]).toBe('2026-12-21;42;4;8;38;1,25;');
    expect(cellaPagina(t.righe[0]?.[4], t.intestazione[4])).toBe('38%');
    expect(cellaPagina(t.righe[0]?.[6], t.intestazione[6])).toBe('—');
  });

  it('parole: nomi degli esercizi, gradino e andamento in italiano', () => {
    const t = tabellaParole([
      {
        parola: 'caffè',
        tema: 'Cibo e bevande',
        gradino: 3,
        conquistata: true,
        esercizio: 'NOM',
        tentativi: 5,
        senzaAiuti: 3,
        accuratezza: 0.6,
        aiutoMedio: 0.8,
        andamento: 'cala',
      },
    ]);
    expect(t.righe[0]).toEqual([
      'caffè',
      'Cibo e bevande',
      '3 · Dillo con aiuto',
      'sì',
      'Dillo tu',
      5,
      3,
      60,
      0.8,
      'in calo',
    ]);
  });

  it('cognitivi: solo esercizio, minuti e livello, niente punteggi', () => {
    const t = tabellaCognitivi([{ esercizio: 'COG-SEQ', minuti: 9, livello: 2 }]);
    expect(t.intestazione).toEqual(['Esercizio', 'Minuti', 'Livello']);
    expect(t.righe[0]).toEqual(['Ricorda la sequenza', 9, 2]);
  });
});
