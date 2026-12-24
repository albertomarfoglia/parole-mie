import { describe, expect, it } from 'vitest';
import { dimensioniVideo, durataDaTenere, scegliFormato } from './formato';

describe('formato dei video di «Azioni» (EX-AZI, decisione I2)', () => {
  it('lato lungo a 640 px, proporzioni intatte e numeri pari', () => {
    expect(dimensioniVideo(1920, 1080)).toEqual({ larghezza: 640, altezza: 360 });
    expect(dimensioniVideo(1080, 1920)).toEqual({ larghezza: 360, altezza: 640 });
    expect(dimensioniVideo(1001, 751)).toEqual({ larghezza: 640, altezza: 480 });
    expect(dimensioniVideo(320, 240)).toEqual({ larghezza: 320, altezza: 240 });
  });

  it('al massimo 8 secondi', () => {
    expect(durataDaTenere(30)).toBe(8);
    expect(durataDaTenere(5.5)).toBe(5.5);
    expect(durataDaTenere(Infinity)).toBe(8);
    expect(durataDaTenere(Number.NaN)).toBe(8);
  });

  it('sceglie il primo formato che il browser sa registrare', () => {
    expect(scegliFormato((m) => m.startsWith('video/webm;codecs=vp8'))).toBe(
      'video/webm;codecs=vp8',
    );
    expect(scegliFormato(() => false)).toBeUndefined();
  });
});
