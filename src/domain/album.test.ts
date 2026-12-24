import { describe, expect, it } from 'vitest';
import { figurine, pagine } from './album';

const p = (id: string, text: string) => ({ id, text });

describe('album delle figurine (PROG-4, decisione H5)', () => {
  const parole = [p('a', 'pane'), p('b', 'caffè'), p('c', 'acqua'), p('d', 'sole')];
  const progressi = new Map([
    ['a', { daysSaidUnaided: ['2026-12-01', '2026-12-02', '2026-12-05'] }],
    ['b', { daysSaidUnaided: ['2026-11-01', '2026-11-02', '2026-11-03'] }],
    ['c', { daysSaidUnaided: ['2026-12-01'] }],
  ]);

  it('prima le conquistate nell’ordine di conquista, poi le altre in ordine alfabetico', () => {
    const f = figurine(parole, progressi);
    expect(f.map((x) => [x.parola.text, x.conquistata])).toEqual([
      ['caffè', true],
      ['pane', true],
      ['acqua', false],
      ['sole', false],
    ]);
    expect(f[1]?.dal).toBe('2026-12-05');
  });

  it('si sfoglia a pagine', () => {
    expect(pagine([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(pagine([], 8)).toEqual([]);
  });
});
