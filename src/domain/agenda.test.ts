import { describe, expect, it } from 'vitest';
import {
  chiaveAnnuncio,
  eDiOggi,
  giornoDellaSettimana,
  impegniDiOggi,
  impegnoDaAnnunciare,
  problemiImpegno,
  prossimoImpegno,
} from './agenda';

const ms = (d: string, ora = '10:00'): number => new Date(`${d}T${ora}:00`).getTime();
// 2026-12-28 è un lunedì.
const impegni = [
  { id: 'pranzo', time: '12:30', weekdays: [1, 2, 3, 4, 5, 6, 7], label: 'Pranzo' },
  { id: 'medicina', time: '09:00', weekdays: [1, 3], label: 'Medicina' },
  { id: 'visita', time: '16:00', date: '2026-12-29', label: 'Visita' },
  { id: 'rotto', time: 'mai', weekdays: [1], label: 'Senza ora' },
];

describe('agenda illustrata (COG-4, decisione I8)', () => {
  it('riconosce i giorni della settimana e le date', () => {
    expect(giornoDellaSettimana(ms('2026-12-28'))).toBe(1);
    expect(giornoDellaSettimana(ms('2027-01-03'))).toBe(7);
    expect(eDiOggi({ date: '2026-12-29' }, ms('2026-12-29'))).toBe(true);
    expect(eDiOggi({ weekdays: [1, 3] }, ms('2026-12-29'))).toBe(false);
  });

  it('gli impegni di oggi in ordine di ora, e il prossimo da adesso', () => {
    expect(impegniDiOggi(impegni, ms('2026-12-28')).map((i) => i.id)).toEqual([
      'medicina',
      'pranzo',
    ]);
    expect(prossimoImpegno(impegni, ms('2026-12-28', '10:00'))?.id).toBe('pranzo');
    expect(prossimoImpegno(impegni, ms('2026-12-29', '13:00'))?.id).toBe('visita');
    expect(prossimoImpegno(impegni, ms('2026-12-28', '13:00'))).toBeUndefined();
  });

  it('si annuncia all’ora dell’impegno, entro 30 minuti, una volta sola', () => {
    const now = ms('2026-12-28', '12:40');
    const scelto = impegnoDaAnnunciare(impegni, now, new Set());
    expect(scelto?.id).toBe('pranzo');
    if (!scelto) return;
    expect(impegnoDaAnnunciare(impegni, now, new Set([chiaveAnnuncio(scelto, now)]))).toBe(
      undefined,
    );
    expect(impegnoDaAnnunciare(impegni, ms('2026-12-28', '13:10'), new Set())).toBeUndefined();
    expect(impegnoDaAnnunciare(impegni, ms('2026-12-28', '12:29'), new Set())).toBeUndefined();
  });
});

describe('problemiImpegno (COG-4)', () => {
  it('servono etichetta, ora e il giorno o i giorni', () => {
    expect(problemiImpegno({ label: ' ', time: '' }, false)).toEqual([
      'etichetta',
      'ora',
      'giorno',
    ]);
    expect(problemiImpegno({ label: 'Pastiglia', time: '09:00', weekdays: [] }, true)).toEqual([
      'giorni',
    ]);
    expect(problemiImpegno({ label: 'Pastiglia', time: '09:00', weekdays: [1] }, true)).toEqual([]);
    expect(problemiImpegno({ label: 'Visita', time: '9:30', date: '2026-12-28' }, false)).toEqual(
      [],
    );
  });
});
