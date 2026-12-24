import { describe, expect, it } from 'vitest';
import { minutiDiOrario, promemoriaDovuto } from './promemoria';

const ms = (d: string, ora: string): number => new Date(`${d}T${ora}:00`).getTime();
const base = { orario: '17:30', msOggi: 0, mostratoIl: undefined };

describe('promemoria del giorno (FB-9, H1)', () => {
  it('legge gli orari «HH:MM» e scarta quelli non validi', () => {
    expect(minutiDiOrario('17:30')).toBe(1050);
    expect(minutiDiOrario('7:05')).toBe(425);
    expect(minutiDiOrario('24:00')).toBeUndefined();
    expect(minutiDiOrario('')).toBeUndefined();
    expect(minutiDiOrario(undefined)).toBeUndefined();
  });

  it('compare dall’ora scelta in poi, nello stesso giorno', () => {
    expect(promemoriaDovuto({ ...base, now: ms('2026-12-24', '17:29') })).toBe(false);
    expect(promemoriaDovuto({ ...base, now: ms('2026-12-24', '17:30') })).toBe(true);
    expect(promemoriaDovuto({ ...base, now: ms('2026-12-24', '21:00') })).toBe(true);
  });

  it('niente promemoria se ha già praticato oggi o se è già comparso', () => {
    const now = ms('2026-12-24', '18:00');
    expect(promemoriaDovuto({ ...base, now, msOggi: 30_000 })).toBe(false);
    expect(promemoriaDovuto({ ...base, now, mostratoIl: '2026-12-24' })).toBe(false);
    expect(promemoriaDovuto({ ...base, now, mostratoIl: '2026-12-23' })).toBe(true);
  });

  it('senza orario non compare mai', () => {
    expect(promemoriaDovuto({ ...base, orario: undefined, now: ms('2026-12-24', '23:00') })).toBe(
      false,
    );
  });
});
