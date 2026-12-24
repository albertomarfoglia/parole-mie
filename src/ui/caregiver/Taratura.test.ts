// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import type { Riconoscitore } from '../../asr/riconoscitore';
import type { RisultatoAsr } from '../../domain/asr';
import type { Word } from '../../domain/types';
import Taratura from './Taratura.svelte';

const parola = (id: string, text: string): Word => ({
  id,
  text,
  syllables: [text],
  themeId: 't',
  imageId: `img-${id}`,
  kind: 'noun',
  active: true,
  createdAt: 0,
});

vi.mock('../../data/db', () => ({ getDb: () => ({}) }));
vi.mock('../../data/repository/parole', () => ({
  paroleAttive: () => Promise.resolve([parola('a', 'pane'), parola('b', 'sedia')]),
}));
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));

describe('Taratura (ASR-4, decisione J5)', () => {
  it('il caregiver conferma ogni parola e alla fine riceve la soglia suggerita', async () => {
    const ascoltatori = new Map<string, (r: RisultatoAsr) => void>();
    const riconoscitore: Riconoscitore = {
      ascolta: (testo, sentito) => {
        ascoltatori.set(testo, sentito);
        return Promise.resolve({ ferma: vi.fn() });
      },
    };
    const onusa = vi.fn();
    render(Taratura, { soglia: 0.8, onusa, onchiudi: vi.fn(), riconoscitore });

    expect(await screen.findByText('Parola 1 di 2')).toBeInTheDocument();
    const testo = document.querySelector('.parola strong')?.textContent ?? '';
    expect(await screen.findByText('Non ho ancora sentito niente.')).toBeInTheDocument();

    // La prima parola la sente con sicurezza 0,9 e il caregiver conferma.
    ascoltatori.get(testo)?.({ text: testo, result: [{ word: testo, conf: 0.9 }] });
    expect(await screen.findByText(`Ho sentito «${testo}», sicurezza 90%.`)).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'L’ha detta' }));

    // La seconda non la sente e il caregiver dice che non l'ha detta.
    expect(await screen.findByText('Parola 2 di 2')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Non l’ha detta' }));

    expect(await screen.findByText('Taratura finita')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('d’accordo con te 100%');
    expect(screen.getByTestId('soglia-suggerita')).toHaveTextContent('Ti suggerisco 0,90');
    await fireEvent.click(screen.getByRole('button', { name: 'Usa 0,90' }));
    expect(onusa).toHaveBeenCalledWith(0.9);
  });
});
