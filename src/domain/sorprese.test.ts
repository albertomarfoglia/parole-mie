import { describe, expect, it } from 'vitest';
import {
  dimensioniRidotte,
  prossimaSorpresa,
  segnaMostrata,
  sorpresaDiFineSessione,
} from './sorprese';
import type { Surprise } from './types';

const giorno = (d: string, ore = 10): number =>
  new Date(`${d}T${String(ore).padStart(2, '0')}:00:00`).getTime();
const sessione = (id: string, d: string, minuti = 10) => ({
  id,
  startedAt: giorno(d),
  activeMs: minuti * 60_000,
});
const sorprese: Surprise[] = [
  { id: 'a', mediaId: 'm1', kind: 'image', shownAt: 1 },
  { id: 'b', mediaId: 'm2', kind: 'audio' },
  { id: 'c', mediaId: 'm3', kind: 'image' },
];
// 2026-12-21 è un lunedì.
const treGiorni = [
  sessione('s1', '2026-12-21'),
  sessione('s2', '2026-12-22'),
  sessione('s3', '2026-12-23'),
];

describe('sorprese (FB-7, H7)', () => {
  it('la prossima è la prima non ancora mostrata, nell’ordine del caregiver', () => {
    expect(prossimaSorpresa(sorprese)?.id).toBe('b');
    expect(prossimaSorpresa([])).toBeUndefined();
    expect(
      prossimaSorpresa(segnaMostrata(segnaMostrata(sorprese, 'b', 2), 'c', 3)),
    ).toBeUndefined();
  });

  it('segnare una sorpresa non tocca le altre né l’elenco di partenza', () => {
    const dopo = segnaMostrata(sorprese, 'b', 5);
    expect(dopo.map((s) => s.shownAt)).toEqual([1, 5, undefined]);
    expect(sorprese[1]?.shownAt).toBeUndefined();
  });

  it('arriva con la sessione che porta la settimana a 4 giorni', () => {
    const tutte = [...treGiorni, sessione('s4', '2026-12-24')];
    expect(sorpresaDiFineSessione(sorprese, tutte, 's4', giorno('2026-12-24', 11))?.id).toBe('b');
  });

  it('non arriva prima del quarto giorno né dopo, nella stessa settimana', () => {
    expect(sorpresaDiFineSessione(sorprese, treGiorni, 's3', giorno('2026-12-23', 11))).toBe(
      undefined,
    );
    const cinque = [...treGiorni, sessione('s4', '2026-12-24'), sessione('s5', '2026-12-25')];
    expect(sorpresaDiFineSessione(sorprese, cinque, 's5', giorno('2026-12-25', 11))).toBe(
      undefined,
    );
  });

  it('una seconda sessione del quarto giorno non porta un’altra sorpresa', () => {
    const tutte = [
      ...treGiorni,
      sessione('s4', '2026-12-24'),
      { id: 's5', startedAt: giorno('2026-12-24', 18), activeMs: 600_000 },
    ];
    expect(sorpresaDiFineSessione(sorprese, tutte, 's5', giorno('2026-12-24', 19))).toBe(undefined);
  });

  it('riduce le foto grandi senza ritagliarle e lascia com’è quelle piccole', () => {
    expect(dimensioniRidotte(4000, 3000)).toEqual({ larghezza: 1600, altezza: 1200 });
    expect(dimensioniRidotte(1200, 2400)).toEqual({ larghezza: 800, altezza: 1600 });
    expect(dimensioniRidotte(640, 480)).toEqual({ larghezza: 640, altezza: 480 });
  });
});
