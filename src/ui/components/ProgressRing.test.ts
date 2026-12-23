// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import ProgressRing from './ProgressRing.svelte';

describe('ProgressRing', () => {
  it('espone il progresso agli screen reader', () => {
    render(ProgressRing, {
      valore: 9,
      massimo: 15,
      centro: '9',
      sotto: 'di 15 min',
      descrizione: '9 minuti su 15',
    });
    const anello = screen.getByRole('progressbar', { name: '9 minuti su 15' });
    expect(anello).toHaveAttribute('aria-valuenow', '9');
    expect(anello).toHaveAttribute('aria-valuemax', '15');
    expect(anello).toHaveTextContent('9 di 15 min');
  });

  it('non va oltre il traguardo', () => {
    render(ProgressRing, { valore: 40, massimo: 15, descrizione: 'fatto' });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '15');
    expect(document.querySelector('.pieno')).toHaveAttribute('stroke-dashoffset', '0');
  });

  it('a zero mostra solo la traccia', () => {
    render(ProgressRing, { valore: 0, massimo: 15, descrizione: 'niente' });
    expect(document.querySelector('.pieno')).toBeNull();
    expect(document.querySelector('.traccia')).not.toBeNull();
  });
});
