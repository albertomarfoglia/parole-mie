import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INATTIVITA_MASSIMA_MS, sessioneScaduta, sorvegliaInattivita } from './inattivita';

describe('uscita automatica (CARE-1)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('scade dopo 5 minuti', () => {
    expect(INATTIVITA_MASSIMA_MS).toBe(300_000);
    expect(sessioneScaduta(0, 299_999)).toBe(false);
    expect(sessioneScaduta(0, 300_000)).toBe(true);
  });

  it('esce dopo 5 minuti senza interazione, una volta sola', () => {
    const esci = vi.fn();
    sorvegliaInattivita(esci, { adesso: () => Date.now() });
    vi.advanceTimersByTime(4 * 60_000);
    expect(esci).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2 * 60_000);
    expect(esci).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(10 * 60_000);
    expect(esci).toHaveBeenCalledOnce();
  });

  it('ogni interazione rimanda l’uscita', () => {
    const esci = vi.fn();
    const s = sorvegliaInattivita(esci, { adesso: () => Date.now() });
    vi.advanceTimersByTime(4 * 60_000);
    s.segnala();
    vi.advanceTimersByTime(4 * 60_000);
    expect(esci).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2 * 60_000);
    expect(esci).toHaveBeenCalledOnce();
  });

  it('fermata, non esce più', () => {
    const esci = vi.fn();
    const s = sorvegliaInattivita(esci, { adesso: () => Date.now() });
    s.ferma();
    vi.advanceTimersByTime(10 * 60_000);
    expect(esci).not.toHaveBeenCalled();
  });
});
