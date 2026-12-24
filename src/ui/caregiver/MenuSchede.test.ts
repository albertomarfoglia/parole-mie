// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import MenuSchede from './MenuSchede.svelte';

const props = (attiva: 'parole' | 'report' = 'parole', onscegli = vi.fn()) => ({
  etichetta: 'Altro',
  schede: ['agenda', 'report', 'impostazioni', 'backup'] as const,
  attiva,
  onscegli,
});

describe('Menu a tendina della barra del caregiver (CARE-9)', () => {
  it('è chiuso; con un tocco mostra le voci, scegliendone una si chiude', async () => {
    const onscegli = vi.fn();
    render(MenuSchede, { props: props('parole', onscegli) });
    const apri = screen.getByRole('button', { name: 'Altro' });
    expect(apri).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Report' })).toBeNull();
    await fireEvent.click(apri);
    expect(apri).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(onscegli).toHaveBeenCalledWith('report');
    expect(screen.queryByRole('button', { name: 'Report' })).toBeNull();
  });

  it('si chiude con Esc e toccando fuori', async () => {
    render(MenuSchede, { props: props() });
    const apri = screen.getByRole('button', { name: 'Altro' });
    await fireEvent.click(apri);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(apri).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(apri);
    await fireEvent.pointerDown(document.body);
    expect(apri).toHaveAttribute('aria-expanded', 'false');
  });

  it('con una sua scheda aperta è selezionato e la mostra, senza cambiare nome', async () => {
    render(MenuSchede, { props: props('report') });
    const apri = screen.getByRole('button', { name: 'Altro' });
    expect(apri).toHaveClass('dentro');
    expect(apri).toHaveTextContent('Report');
    await fireEvent.click(apri);
    expect(screen.getByRole('button', { name: 'Report' })).toHaveAttribute('aria-current', 'page');
  });
});
