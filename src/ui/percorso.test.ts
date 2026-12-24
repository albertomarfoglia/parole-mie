import { describe, expect, it } from 'vitest';
import {
  eAreaCaregiver,
  hashDi,
  leggiPercorso,
  percorsoAllenati,
  percorsoDopoIlGruppo,
  type Percorso,
} from './percorso';

describe('percorsi', () => {
  it.each([
    ['', { nome: 'home' }],
    ['#/', { nome: 'home' }],
    ['#/qualcosa', { nome: 'home' }],
    ['#/sessione', { nome: 'sessione' }],
    ['#/sessione/tema-casa', { nome: 'sessione', tema: 'tema-casa' }],
    ['#/tema', { nome: 'scegli-tema' }],
    ['#/progressi', { nome: 'progressi' }],
    ['#/cammino', { nome: 'cammino' }],
    ['#/caregiver', { nome: 'caregiver', scheda: 'parole' }],
    ['#/caregiver/temi', { nome: 'caregiver', scheda: 'temi' }],
    ['#/caregiver/report', { nome: 'caregiver', scheda: 'report' }],
    ['#/caregiver/sconosciuta', { nome: 'caregiver', scheda: 'parole' }],
    ['#/caregiver/parole/nuova', { nome: 'nuova-parola' }],
    ['#/caregiver/parole/abc-123', { nome: 'modifica-parola', id: 'abc-123' }],
    ['#/caregiver/sequenze', { nome: 'caregiver', scheda: 'sequenze' }],
    ['#/caregiver/sequenze/nuova', { nome: 'nuova-sequenza' }],
    ['#/caregiver/sequenze/xyz', { nome: 'modifica-sequenza', id: 'xyz' }],
    ['#/caregiver/frasi', { nome: 'caregiver', scheda: 'frasi' }],
    ['#/caregiver/frasi/nuova', { nome: 'nuova-frase' }],
    ['#/caregiver/frasi/xyz', { nome: 'modifica-frase', id: 'xyz' }],
    ['#/caregiver/dialoghi', { nome: 'caregiver', scheda: 'dialoghi' }],
    ['#/caregiver/dialoghi/nuovo', { nome: 'nuovo-dialogo' }],
    ['#/caregiver/dialoghi/xyz', { nome: 'modifica-dialogo', id: 'xyz' }],
    ['#/caregiver/agenda', { nome: 'caregiver', scheda: 'agenda' }],
    ['#/caregiver/agenda/nuovo', { nome: 'nuovo-impegno' }],
    ['#/caregiver/agenda/xyz', { nome: 'modifica-impegno', id: 'xyz' }],
  ] as [string, Percorso][])('%s', (hash, atteso) => {
    expect(leggiPercorso(hash)).toEqual(atteso);
  });

  it('andata e ritorno', () => {
    const percorsi: Percorso[] = [
      { nome: 'home' },
      { nome: 'sessione' },
      { nome: 'sessione', tema: 'Cibo e bevande' },
      { nome: 'scegli-tema' },
      { nome: 'scegli-tema', gruppo: 'leggere' },
      { nome: 'scegli-esercizio' },
      { nome: 'sessione', gruppo: 'memoria' },
      { nome: 'sessione', gruppo: 'parole', tema: 'tema casa' },
      { nome: 'caregiver', scheda: 'guida' },
      { nome: 'progressi' },
      { nome: 'cammino' },
      { nome: 'caregiver', scheda: 'backup' },
      { nome: 'nuova-parola' },
      { nome: 'modifica-parola', id: 'a b/c' },
      { nome: 'nuova-sequenza' },
      { nome: 'modifica-sequenza', id: 'demo-seq-caffe' },
    ];
    for (const p of percorsi) expect(leggiPercorso(hashDi(p))).toEqual(p);
  });

  it('«Allenati» passa dalla scelta del tema solo se il caregiver l’ha accesa (HOME-4)', () => {
    expect(percorsoAllenati({ themeChoice: false })).toEqual({ nome: 'sessione' });
    expect(percorsoAllenati(undefined)).toEqual({ nome: 'sessione' });
    expect(percorsoAllenati({ themeChoice: true })).toEqual({ nome: 'scegli-tema' });
    expect(eAreaCaregiver({ nome: 'scegli-tema' })).toBe(false);
  });

  it('«Allenati» passa prima dai gruppi, poi dal tema solo per i gruppi di parole (HOME-5, K1)', () => {
    const entrambe = { themeChoice: true, exerciseChoice: true };
    expect(percorsoAllenati(entrambe)).toEqual({ nome: 'scegli-esercizio' });
    expect(percorsoDopoIlGruppo(entrambe, undefined)).toEqual({ nome: 'scegli-tema' });
    expect(percorsoDopoIlGruppo(entrambe, 'leggere')).toEqual({
      nome: 'scegli-tema',
      gruppo: 'leggere',
    });
    expect(percorsoDopoIlGruppo(entrambe, 'frasi')).toEqual({ nome: 'sessione', gruppo: 'frasi' });
    expect(percorsoDopoIlGruppo({ themeChoice: false }, 'parole')).toEqual({
      nome: 'sessione',
      gruppo: 'parole',
    });
    expect(leggiPercorso('#/gruppo/sconosciuto')).toEqual({ nome: 'home' });
    expect(eAreaCaregiver({ nome: 'scegli-esercizio' })).toBe(false);
  });
});
