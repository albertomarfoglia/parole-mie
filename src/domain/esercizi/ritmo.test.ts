import { describe, expect, it } from 'vitest';
import {
  BATTITO_MS,
  durataCanto,
  esitoRitmo,
  noteDi,
  passiDelLivello,
  puoiFareRitmo,
  sillabaAccesa,
  sillabeVisibili,
} from './ritmo';

describe('«Ritmo e melodia» (EX-RIT, decisione J7)', () => {
  it('vale per parole di 2–4 sillabe con l’audio', () => {
    expect(puoiFareRitmo({ syllables: ['pa', 'ne'], audioWordId: 'a' })).toBe(true);
    expect(puoiFareRitmo({ syllables: ['bic', 'chie', 're'], audioWordId: 'a' })).toBe(true);
    expect(puoiFareRitmo({ syllables: ['te'], audioWordId: 'a' })).toBe(false);
    expect(puoiFareRitmo({ syllables: ['a', 'spi', 'ra', 'pol', 've'], audioWordId: 'a' })).toBe(
      false,
    );
    expect(puoiFareRitmo({ syllables: ['pa', 'ne'] })).toBe(false);
  });

  it('la nota alta è sulla penultima sillaba, una sillaba a battito', () => {
    expect(noteDi(['bic', 'chie', 're'])).toEqual([
      { sillaba: 'bic', alta: false, inizioMs: 0 },
      { sillaba: 'chie', alta: true, inizioMs: BATTITO_MS },
      { sillaba: 're', alta: false, inizioMs: 2 * BATTITO_MS },
    ]);
    expect(noteDi(['pa', 'ne']).map((n) => n.alta)).toEqual([true, false]);
    expect(durataCanto(['pa', 'ne'])).toBe(2 * BATTITO_MS);
  });

  it('illumina la sillaba che si canta', () => {
    const s = ['pa', 'ne'];
    expect(sillabaAccesa(s, 0)).toBe(0);
    expect(sillabaAccesa(s, BATTITO_MS + 10)).toBe(1);
    expect(sillabaAccesa(s, 2 * BATTITO_MS)).toBe(-1);
    expect(sillabaAccesa(s, -5)).toBe(-1);
  });

  it('i livelli tolgono prima le sillabe scritte, poi l’ascolto', () => {
    expect(passiDelLivello(1)).toEqual(['ascolta', 'insieme', 'tocca']);
    expect(passiDelLivello(2)).toEqual(['ascolta', 'insieme', 'tocca']);
    expect(passiDelLivello(3)).toEqual(['insieme', 'tocca']);
    expect(sillabeVisibili(1, 'tocca')).toBe(true);
    expect(sillabeVisibili(2, 'tocca')).toBe(false);
    expect(sillabeVisibili(2, 'insieme')).toBe(true);
    expect(sillabeVisibili(3, 'tocca')).toBe(false);
  });

  it('l’esito è l’autovalutazione, senza aiuti', () => {
    expect(esitoRitmo(true)).toEqual({ result: 'said', hintsUsed: 0 });
    expect(esitoRitmo(false)).toEqual({ result: 'again', hintsUsed: 0 });
  });
});
