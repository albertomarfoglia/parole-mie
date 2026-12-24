// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { testi } from '../../i18n/it';
import TabGuida from './TabGuida.svelte';

const t = testi.caregiver.guida;

describe('Guida del caregiver (CARE-9, decisione K2)', () => {
  it('ha tutti i capitoli, ognuno con 3–4 punti, e le domande frequenti', () => {
    const { container } = render(TabGuida);
    const capitoli = container.querySelectorAll('[data-capitolo]');
    expect(capitoli).toHaveLength(Object.keys(t.capitoli).length + 1);
    for (const c of Object.values(t.capitoli)) {
      expect(screen.getByRole('heading', { name: new RegExp(c.titolo) })).toBeInTheDocument();
      expect(c.punti.length).toBeGreaterThanOrEqual(3);
      expect(c.punti.length).toBeLessThanOrEqual(4);
    }
    expect(screen.getByRole('heading', { name: /Domande frequenti/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Stampa/ })).toBeInTheDocument();
  });

  it('ogni schermata della guida esiste nel bundle', () => {
    const { container } = render(TabGuida);
    const immagini = [...container.querySelectorAll('img')];
    expect(immagini.length).toBeGreaterThanOrEqual(12);
    for (const img of immagini) expect(img.getAttribute('src')).toMatch(/\.webp$/);
  });

  it('l’indice porta a ogni capitolo', () => {
    render(TabGuida);
    const indice = screen.getByRole('navigation', { name: t.indice });
    expect(indice.querySelectorAll('button')).toHaveLength(Object.keys(t.capitoli).length + 1);
  });
});
