// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fermaRiproduzione, riproduci, staParlando } from './riproduttore';

/** Audio finto: `play` riesce, `fine()` simula la fine naturale. */
class AudioFinto {
  static ultimi: AudioFinto[] = [];
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  constructor(public src: string) {
    AudioFinto.ultimi.push(this);
  }
  play(): Promise<void> {
    return Promise.resolve();
  }
  fine(): void {
    this.onended?.();
  }
}

vi.stubGlobal('Audio', AudioFinto);

afterEach(() => {
  fermaRiproduzione();
  AudioFinto.ultimi = [];
});

describe('riproduttore', () => {
  it('si risolve con true quando l’audio arriva alla fine', async () => {
    const fatto = riproduci('/a.opus');
    AudioFinto.ultimi[0]?.fine();
    expect(await fatto).toBe(true);
  });

  it('un nuovo audio interrompe il precedente, che si risolve con false', async () => {
    const primo = riproduci('/a.opus');
    const secondo = riproduci('/b.opus');
    expect(await primo).toBe(false);
    expect(AudioFinto.ultimi[0]?.pause).toHaveBeenCalled();
    AudioFinto.ultimi[1]?.fine();
    expect(await secondo).toBe(true);
  });

  it('fermaRiproduzione interrompe l’audio in corso', async () => {
    const fatto = riproduci('/a.opus');
    fermaRiproduzione();
    expect(await fatto).toBe(false);
  });

  it('se l’audio non parte si risolve con true, così la sequenza prosegue', async () => {
    vi.spyOn(AudioFinto.prototype, 'play').mockRejectedValueOnce(new Error('bloccato'));
    expect(await riproduci('/a.opus')).toBe(true);
  });

  it('dice quando l’app parla e per poco dopo, per il riconoscimento (J3)', async () => {
    const fine = riproduci('a.opus');
    expect(staParlando()).toBe(true);
    AudioFinto.ultimi[0]?.fine();
    await fine;
    const ora = Date.now();
    expect(staParlando(ora)).toBe(true);
    expect(staParlando(ora + 1000)).toBe(false);
  });
});
