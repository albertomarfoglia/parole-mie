import { describe, expect, it } from 'vitest';
import {
  accordo,
  confidenzaAttesa,
  grammatica,
  paroleDi,
  sogliaValida,
  soglieProposte,
  suggerisciSoglia,
  valutaAsr,
  type CampioneTaratura,
} from './asr';

describe('paroleDi', () => {
  it('scrive in minuscolo, toglie la punteggiatura e separa l’apostrofo', () => {
    expect(paroleDi('La Mamma!')).toEqual(['la', 'mamma']);
    expect(paroleDi("L'acqua")).toEqual(['l', 'acqua']);
    expect(paroleDi('  ferro   da stiro ')).toEqual(['ferro', 'da', 'stiro']);
  });

  it('tiene le lettere accentate', () => {
    expect(paroleDi('Tè')).toEqual(['tè']);
    expect(paroleDi('PAPÀ')).toEqual(['papà']);
  });
});

describe('grammatica (ASR-2)', () => {
  it('è la parola attesa più [unk], in JSON', () => {
    expect(JSON.parse(grammatica('Pane'))).toEqual(['pane', '[unk]']);
    expect(JSON.parse(grammatica('Ferro da stiro'))).toEqual(['ferro da stiro', '[unk]']);
  });

  it('senza parole resta solo [unk]', () => {
    expect(JSON.parse(grammatica(' … '))).toEqual(['[unk]']);
  });
});

describe('valutaAsr (ASR-2, ASR-3, decisione J4)', () => {
  it('riconosce la parola sopra soglia', () => {
    const r = { text: 'pane', result: [{ word: 'pane', conf: 0.93 }] };
    expect(valutaAsr(r, 'pane', 0.8)).toEqual({ riconosciuta: true, confidenza: 0.93 });
  });

  it('sotto soglia è un dubbio, con la confidenza', () => {
    const r = { text: 'pane', result: [{ word: 'pane', conf: 0.6 }] };
    expect(valutaAsr(r, 'pane', 0.8)).toEqual({ riconosciuta: false, confidenza: 0.6 });
  });

  it('se non sente la parola è un dubbio senza confidenza, mai «sbagliata»', () => {
    expect(valutaAsr({ text: '' }, 'pane', 0.8)).toEqual({ riconosciuta: false });
    const unk = { text: '[unk]', result: [{ word: '[unk]', conf: 0.99 }] };
    expect(valutaAsr(unk, 'pane', 0.8)).toEqual({ riconosciuta: false });
  });

  it('accetta l’articolo o altre parole intorno', () => {
    const r = {
      text: '[unk] mamma',
      result: [
        { word: '[unk]', conf: 0.52 },
        { word: 'mamma', conf: 1 },
      ],
    };
    expect(valutaAsr(r, 'Mamma', 0.8)).toEqual({ riconosciuta: true, confidenza: 1 });
  });

  it('per più parole serve averle di fila e conta la più incerta', () => {
    const r = {
      text: 'la mamma',
      result: [
        { word: 'la', conf: 0.7 },
        { word: 'mamma', conf: 1 },
      ],
    };
    expect(confidenzaAttesa(r, 'la mamma')).toBe(0.7);
    expect(valutaAsr(r, 'la mamma', 0.8).riconosciuta).toBe(false);
    expect(confidenzaAttesa({ text: 'mamma la' }, 'la mamma')).toBeUndefined();
  });

  it('senza parole con la confidenza usa il testo, con confidenza piena', () => {
    expect(valutaAsr({ text: 'pane' }, 'pane', 0.95)).toEqual({
      riconosciuta: true,
      confidenza: 1,
    });
  });

  it('la soglia resta tra 0,5 e 0,95', () => {
    const r = { text: 'pane', result: [{ word: 'pane', conf: 0.96 }] };
    expect(valutaAsr(r, 'pane', 2).riconosciuta).toBe(true);
    expect(sogliaValida(0.1)).toBe(0.5);
    expect(sogliaValida(Number.NaN)).toBe(0.8);
    expect(sogliaValida(0.834)).toBe(0.83);
  });
});

describe('taratura (ASR-4, decisione J5)', () => {
  it('le soglie vanno da 0,5 a 0,95 a passi di 0,05', () => {
    const s = soglieProposte();
    expect(s[0]).toBe(0.5);
    expect(s.at(-1)).toBe(0.95);
    expect(s).toHaveLength(10);
  });

  it('accordo: quante volte app e caregiver dicono lo stesso', () => {
    const campioni: CampioneTaratura[] = [
      { confidenza: 0.9, detta: true },
      { confidenza: 0.7, detta: true },
      { detta: false },
      { confidenza: 0.85, detta: false },
    ];
    expect(accordo(campioni, 0.8)).toBe(0.5);
    expect(accordo(campioni, 0.6)).toBe(0.75);
    expect(accordo(campioni, 0.9)).toBe(0.75);
    expect(accordo([], 0.8)).toBe(0);
  });

  it('suggerisce la soglia con più accordo e, a parità, la più alta', () => {
    const campioni: CampioneTaratura[] = [
      { confidenza: 0.62, detta: true },
      { confidenza: 0.66, detta: true },
      { confidenza: 0.58, detta: false },
      { detta: false },
    ];
    // 0,6 e 0,65 hanno accordo pieno solo fino a 0,62: è giusto 0,6.
    expect(suggerisciSoglia(campioni)).toEqual({ soglia: 0.6, accordo: 1 });

    const tuttiDetti: CampioneTaratura[] = [
      { confidenza: 1, detta: true },
      { confidenza: 0.97, detta: true },
    ];
    expect(suggerisciSoglia(tuttiDetti)).toEqual({ soglia: 0.95, accordo: 1 });
  });

  it('senza campioni non suggerisce', () => {
    expect(suggerisciSoglia([])).toBeUndefined();
  });
});
