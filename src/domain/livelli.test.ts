import { describe, expect, it } from 'vitest';
import { eSuccesso, livelliPerEsercizio, livelloCorrente } from './livelli';
import type { Attempt } from './types';

type T = Pick<Attempt, 'result' | 'hintsUsed' | 'at'>;
let orologio = 0;

/** Sequenza di tentativi: `s` = successo senza aiuti, `a` = detta con aiuto, `n` = ancora. */
function seq(simboli: string): T[] {
  return [...simboli].map((c) => ({
    at: ++orologio,
    result: c === 'n' ? 'again' : 'said',
    hintsUsed: c === 'a' ? 1 : 0,
  }));
}

describe('eSuccesso (Q2)', () => {
  it('conta solo detta o scelta giusta senza aiuti', () => {
    expect(eSuccesso({ result: 'said', hintsUsed: 0 })).toBe(true);
    expect(eSuccesso({ result: 'said', hintsUsed: 1 })).toBe(false);
    expect(eSuccesso({ result: 'again', hintsUsed: 0 })).toBe(false);
  });
});

describe('livelloCorrente (EX-3)', () => {
  it('parte dal livello 1', () => {
    expect(livelloCorrente([])).toBe(1);
  });

  it('non cambia livello prima di 10 tentativi', () => {
    expect(livelloCorrente(seq('sssssssss'))).toBe(1);
  });

  it('sale con 9 successi su 10 (sopra l’85%)', () => {
    expect(livelloCorrente(seq('ssssnsssss'))).toBe(2);
  });

  it('non sale con 8 su 10 (80%)', () => {
    expect(livelloCorrente(seq('ssnsssnsss'))).toBe(1);
  });

  it('i successi con aiuto non contano per salire', () => {
    expect(livelloCorrente(seq('aaaaaaaaaa'))).toBe(1);
  });

  it('dopo un cambio servono altri 10 tentativi', () => {
    expect(livelloCorrente(seq('ssssssssss' + 'sssssssss'))).toBe(2);
    expect(livelloCorrente(seq('ssssssssss' + 'ssssssssss'))).toBe(3);
  });

  it('non va oltre il livello 3', () => {
    expect(livelloCorrente(seq('s'.repeat(50)))).toBe(3);
  });

  it('scende sotto il 60% (5 su 10)', () => {
    expect(livelloCorrente(seq('ssssssssss' + 'sssssnnnnn'))).toBe(1);
  });

  it('resta con 6 su 10 (60%, non sotto)', () => {
    expect(livelloCorrente(seq('ssssssssss' + 'ssssssnnnn'))).toBe(2);
  });

  it('non scende sotto il livello 1', () => {
    expect(livelloCorrente(seq('n'.repeat(30)))).toBe(1);
  });

  it('guarda sempre gli ultimi 10 tentativi', () => {
    // Al 10° tentativo 5/10 (resta 1), poi i successi recenti spingono sopra l'85%.
    expect(livelloCorrente(seq('nnnnnsssss' + 'ssss'))).toBe(2);
  });

  it('ordina per tempo anche se i tentativi arrivano mescolati', () => {
    const t = seq('ssssssssss');
    expect(livelloCorrente([...t].reverse())).toBe(2);
  });

  it('accetta soglie diverse', () => {
    expect(livelloCorrente(seq('sssss'), { finestra: 5, sali: 0.7, scendi: 0.3 })).toBe(2);
  });
});

describe('livelliPerEsercizio', () => {
  it('calcola un livello per ogni esercizio', () => {
    const nom = seq('ssssssssss').map((t) => ({ ...t, exercise: 'NOM' as const }));
    const asc = seq('ssn').map((t) => ({ ...t, exercise: 'ASC' as const }));
    const livelli = livelliPerEsercizio([...asc, ...nom]);
    expect(livelli.get('NOM')).toBe(2);
    expect(livelli.get('ASC')).toBe(1);
    expect(livelli.has('LEG')).toBe(false);
  });
});
