// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import type { GiornoPratica } from '../../domain/tempoAttivo';
import { testi } from '../../i18n/it';
import PuntiniSettimana from './PuntiniSettimana.svelte';

const giorni: GiornoPratica[] = [
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
  '2026-12-26',
  '2026-12-27',
].map((giorno, i) => ({
  giorno: giorno as GiornoPratica['giorno'],
  minuti: i === 0 ? 12 : i === 1 ? 3 : 0,
  praticato: i === 0,
  oggi: i === 2,
}));

describe('PuntiniSettimana (HOME-3)', () => {
  it('mostra i sette giorni da lunedì, pieno solo quello praticato', () => {
    render(PuntiniSettimana, { giorni });
    const voci = screen.getAllByRole('listitem');
    expect(voci).toHaveLength(7);
    expect(voci.map((v) => v.textContent?.trim())).toEqual([...testi.home.giorniSettimana]);
    expect(voci.filter((v) => v.classList.contains('praticato'))).toHaveLength(1);
    expect(voci[2]).toHaveClass('oggi');
  });

  it('non mostra minuti né conteggi dei giorni mancati', () => {
    const { container } = render(PuntiniSettimana, { giorni });
    expect(container.textContent).not.toMatch(/\d/);
  });
});
