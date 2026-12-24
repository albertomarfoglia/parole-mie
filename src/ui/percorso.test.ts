import { describe, expect, it } from 'vitest';
import { hashDi, leggiPercorso, type Percorso } from './percorso';

describe('percorsi', () => {
  it.each([
    ['', { nome: 'home' }],
    ['#/', { nome: 'home' }],
    ['#/qualcosa', { nome: 'home' }],
    ['#/sessione', { nome: 'sessione' }],
    ['#/progressi', { nome: 'progressi' }],
    ['#/cammino', { nome: 'cammino' }],
    ['#/caregiver', { nome: 'caregiver', scheda: 'parole' }],
    ['#/caregiver/temi', { nome: 'caregiver', scheda: 'temi' }],
    ['#/caregiver/sconosciuta', { nome: 'caregiver', scheda: 'parole' }],
    ['#/caregiver/parole/nuova', { nome: 'nuova-parola' }],
    ['#/caregiver/parole/abc-123', { nome: 'modifica-parola', id: 'abc-123' }],
    ['#/caregiver/sequenze', { nome: 'caregiver', scheda: 'sequenze' }],
    ['#/caregiver/sequenze/nuova', { nome: 'nuova-sequenza' }],
    ['#/caregiver/sequenze/xyz', { nome: 'modifica-sequenza', id: 'xyz' }],
  ] as [string, Percorso][])('%s', (hash, atteso) => {
    expect(leggiPercorso(hash)).toEqual(atteso);
  });

  it('andata e ritorno', () => {
    const percorsi: Percorso[] = [
      { nome: 'home' },
      { nome: 'sessione' },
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
});
