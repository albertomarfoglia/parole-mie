// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Word } from '../../domain/types';
import Scrivi from './Scrivi.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const re: Word = {
  id: 're',
  text: 're',
  syllables: ['re'],
  themeId: 't',
  imageId: 'img',
  audioWordId: 'audio-parola',
  kind: 'noun',
  active: true,
  createdAt: 0,
};
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

beforeEach(() => {
  vi.clearAllMocks();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

async function tasto(t: string): Promise<void> {
  await fireEvent.click(screen.getByRole('button', { name: t }));
}

describe('Scrivi (EX-SCR)', () => {
  it('tre copie con il modello, poi a memoria, e l’invito a ripeterla', async () => {
    const onesito = vi.fn();
    render(Scrivi, { props: { parola: re, contesto, onesito, onavanti: vi.fn() } });
    expect(voci.riproduciMedia).toHaveBeenCalledWith('audio-parola');
    expect(screen.getByTestId('modello')).toHaveTextContent('RE');
    for (let i = 0; i < 3; i++) {
      await tasto('R');
      await tasto('E');
    }
    expect(screen.queryByTestId('modello')).toBeNull();
    expect(screen.getByTestId('scrivi')).toHaveAttribute('data-fase', 'memoria');
    await tasto('R');
    await tasto('E');
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
    expect(screen.getByText('Ripetila!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });

  it('una lettera sbagliata non viene scritta e il tasto giusto si illumina (H3)', async () => {
    const onesito = vi.fn();
    render(Scrivi, { props: { parola: re, contesto, onesito, onavanti: vi.fn() } });
    await tasto('Q');
    expect(screen.getByRole('button', { name: 'R' })).toHaveClass('suggerito');
    expect(screen.getByRole('list', { name: 'Parola scritta' })).not.toHaveTextContent('Q');
    for (let i = 0; i < 3; i++) {
      await tasto('R');
      await tasto('E');
    }
    // A memoria il tasto illuminato conta come aiuto.
    await tasto('E');
    await tasto('R');
    await tasto('E');
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|no!/i);
  });

  it('non c’è il tasto per cancellare: le lettere sbagliate non entrano', () => {
    render(Scrivi, { props: { parola: re, contesto, onesito: vi.fn(), onavanti: vi.fn() } });
    expect(screen.getByRole('button', { name: 'È' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancella/i })).toBeNull();
  });
});
