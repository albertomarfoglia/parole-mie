import { describe, expect, it } from 'vitest';
import {
  dialogoValido,
  esitoDialogo,
  inizioBattuta,
  parolaAttiva,
  problemiDialogo,
  tempiParole,
} from './dialogo';

describe('dialoghi (EX-DIA, SCR-1, SCR-2, decisione I4)', () => {
  it('ogni parola riceve una parte della durata proporzionale alle sillabe', () => {
    const t = tempiParole('Vorrei un caffè, per favore.');
    expect(t.map((x) => x.parola)).toEqual(['Vorrei', 'un', 'caffè,', 'per', 'favore.']);
    // vor-rei, un, caf-fè, per, fa-vo-re: 2 + 1 + 2 + 1 + 3 = 9 sillabe.
    expect(t[0]).toEqual({ parola: 'Vorrei', da: 0, a: 2 / 9 });
    expect(t.at(-1)?.a).toBe(1);
    expect(parolaAttiva(t, 0.1)).toBe(0);
    expect(parolaAttiva(t, 0.95)).toBe(4);
    expect(parolaAttiva(t, 1)).toBe(-1);
  });

  it('al livello 2 si mostrano solo le prime parole', () => {
    expect(inizioBattuta('Vorrei un caffè, per favore.')).toBe('Vorrei un …');
    expect(inizioBattuta('Buongiorno!')).toBe('Buongiorno! …');
  });

  it('un dialogo ha un titolo e da 2 a 4 battute, almeno una sua', () => {
    const lei = { who: 'lei' as const, text: 'Un caffè' };
    const altro = { who: 'altro' as const, text: 'Buongiorno' };
    expect(dialogoValido({ title: 'Al bar', lines: [altro, lei] })).toBe(true);
    expect(dialogoValido({ title: 'Al bar', lines: [altro, altro] })).toBe(false);
    expect(dialogoValido({ title: '', lines: [altro, lei] })).toBe(false);
    expect(dialogoValido({ title: 'Al bar', lines: [lei] })).toBe(false);
    expect(dialogoValido({ title: 'Al bar', lines: [altro, lei, altro, lei, altro] })).toBe(false);
  });

  it('dice al caregiver che cosa manca', () => {
    expect(
      problemiDialogo({
        title: ' ',
        lines: [
          { who: 'altro', text: 'Ciao' },
          { who: 'altro', text: '' },
        ],
      }),
    ).toEqual([{ tipo: 'titolo' }, { tipo: 'testo', battuta: 2 }, { tipo: 'nessunaSua' }]);
    expect(problemiDialogo({ title: 'Bar', lines: [{ who: 'lei', text: 'Ciao' }] })).toEqual([
      { tipo: 'battute' },
    ]);
  });

  it('riuscito se tutte le sue battute sono dette; gli aiuti sono i testi chiesti', () => {
    expect(esitoDialogo([{ detta: true, aiuto: false }])).toEqual({ result: 'said', hintsUsed: 0 });
    expect(
      esitoDialogo([
        { detta: true, aiuto: true },
        { detta: false, aiuto: false },
      ]),
    ).toEqual({ result: 'again', hintsUsed: 1 });
  });
});
