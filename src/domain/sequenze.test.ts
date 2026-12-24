import { describe, expect, it } from 'vitest';
import { paroleDi, sposta, verificaSequenza } from './sequenze';

const passo = (etichetta: string, conFoto = true) => ({ conFoto, etichetta });

describe('verificaSequenza (COG-3)', () => {
  it('una sequenza con nome e 3–5 passi completi va bene', () => {
    expect(
      verificaSequenza('Caffè', [passo('Acqua'), passo('Sul fuoco'), passo('Tazzina')]),
    ).toEqual([]);
  });

  it('segnala nome, numero di passi, foto ed etichette mancanti o lunghe', () => {
    expect(verificaSequenza(' ', [passo('Acqua', false), passo('')])).toEqual([
      { tipo: 'nome' },
      { tipo: 'passi' },
      { tipo: 'foto', passo: 1 },
      { tipo: 'etichetta', passo: 2 },
    ]);
    const sei = Array.from({ length: 6 }, () => passo('Uno'));
    expect(verificaSequenza('X', sei)).toEqual([{ tipo: 'passi' }]);
    expect(verificaSequenza('X', [passo('Metti la moka'), passo('Uno'), passo('Due')])).toEqual([
      { tipo: 'lunga', passo: 1 },
    ]);
  });

  it('conta le parole e sposta i passi senza uscire dai bordi', () => {
    expect(paroleDi('  Sul   fuoco ')).toBe(2);
    expect(sposta(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(sposta(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
});
