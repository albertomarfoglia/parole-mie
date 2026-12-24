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

  it('il capitolo degli esercizi ha una scheda per ognuno, nei 5 gruppi, con la fase', () => {
    const { container } = render(TabGuida);
    const capitolo = container.querySelector('[data-capitolo="esercizi"]');
    expect(capitolo?.querySelectorAll('[data-gruppo]')).toHaveLength(5);
    const schede = [...(capitolo?.querySelectorAll('[data-esercizio]') ?? [])];
    expect(schede).toHaveLength(13);
    const cognitivi = schede.filter((e) => e.classList.contains('cognitivo'));
    expect(cognitivi.map((e) => e.getAttribute('data-esercizio'))).toEqual([
      'COG-SEQ',
      'COG-ORD',
      'COG-ASF',
      'COG-NBK',
    ]);
    const ricorda = schede.find((e) => e.getAttribute('data-esercizio') === 'COG-SEQ');
    expect(ricorda).toHaveTextContent('Ricorda la sequenza');
    expect(ricorda).toHaveTextContent('Dalla fase 2');
    expect(ricorda).toHaveTextContent('Memoria a breve termine');
    const ritmo = schede.find((e) => e.getAttribute('data-esercizio') === 'RIT');
    expect(ritmo).toHaveTextContent('Dalla fase 4');
  });

  it('il capitolo del riconoscimento vocale ha i 4 passi per configurarlo', () => {
    render(TabGuida);
    const passi = screen.getByRole('list', { name: t.capitoli.riconoscimento.titolo });
    expect(passi.querySelectorAll('li')).toHaveLength(4);
    expect(passi).toHaveTextContent('Scarica il riconoscimento');
    expect(passi).toHaveTextContent('taratura');
  });

  it('l’indice porta a ogni capitolo', () => {
    render(TabGuida);
    const indice = screen.getByRole('navigation', { name: t.indice });
    expect(indice.querySelectorAll('button')).toHaveLength(Object.keys(t.capitoli).length + 1);
  });
});
