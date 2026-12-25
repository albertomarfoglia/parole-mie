import { describe, expect, it } from 'vitest';
import {
  allineaAudioSillabe,
  audioDellaSillaba,
  audioSillabeTolti,
  idAudioSillabe,
} from './sillabeAudio';

describe('registrazioni delle sillabe (EX-RIT, SYL-2, decisione J7)', () => {
  const w = { audioFirstSyllableId: 'a0', audioSyllableIds: [null, 'a1', null] };

  it('la prima sillaba usa la registrazione dell’aiuto, le altre la loro', () => {
    expect(audioDellaSillaba(w, 0)).toBe('a0');
    expect(audioDellaSillaba(w, 1)).toBe('a1');
    expect(audioDellaSillaba(w, 2)).toBeUndefined();
    expect(audioDellaSillaba(w, 5)).toBeUndefined();
    expect(audioDellaSillaba({}, 1)).toBeUndefined();
  });

  it('se le sillabe cambiano restano solo quelle uguali e allo stesso posto', () => {
    expect(allineaAudioSillabe(['ca', 'sa'], ['ca', 'sa'], [null, 'x'])).toEqual([null, 'x']);
    expect(allineaAudioSillabe(['ca', 'sa'], ['cas', 'a'], [null, 'x'])).toEqual([null, null]);
    expect(
      allineaAudioSillabe(['bic', 'chie', 're'], ['bic', 'chie', 'ri', 'no'], [null, 'b', 'c']),
    ).toEqual([null, 'b', null, null]);
    expect(allineaAudioSillabe(['pa', 'ne'], ['pa', 'ne'], undefined)).toEqual([null, null]);
  });

  it('il posto 0 resta sempre vuoto', () => {
    expect(allineaAudioSillabe(['pa', 'ne'], ['pa', 'ne'], ['z', 'x'])).toEqual([null, 'x']);
  });

  it('trova le registrazioni tolte e le elenca tutte', () => {
    expect(audioSillabeTolti([null, 'a', 'b'], [null, 'a', null])).toEqual(['b']);
    expect(audioSillabeTolti(undefined, [null])).toEqual([]);
    expect(idAudioSillabe(w)).toEqual(['a1']);
    expect(idAudioSillabe({})).toEqual([]);
  });
});
