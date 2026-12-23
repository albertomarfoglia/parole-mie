import { describe, expect, it } from 'vitest';
import { barre, livello } from './forma';

describe('forma d’onda', () => {
  it('divide il segnale in barre normalizzate sul picco', () => {
    expect(barre([0.1, -0.2, 0.5, -1, 0, 0.25], 3)).toEqual([0.2, 1, 0.25]);
  });

  it('dà barre vuote per il silenzio o nessun campione', () => {
    expect(barre([0, 0, 0, 0], 2)).toEqual([0, 0]);
    expect(barre([], 3)).toEqual([0, 0, 0]);
    expect(barre([1], 0)).toEqual([]);
  });

  it('funziona anche con più barre che campioni', () => {
    expect(barre([0.5, 1], 4)).toHaveLength(4);
  });

  it('misura il livello tra 0 e 1', () => {
    expect(livello([])).toBe(0);
    expect(livello([0, 0])).toBe(0);
    expect(livello([1, -1, 1, -1])).toBe(1);
    expect(livello([0.1, -0.1])).toBeCloseTo(0.3, 5);
  });
});
