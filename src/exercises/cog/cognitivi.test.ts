// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sequence } from '../../domain/types';
import MettiInOrdine from './MettiInOrdine.svelte';
import RicordaSequenza from './RicordaSequenza.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

beforeEach(() => vi.clearAllMocks());

describe('RicordaSequenza (COG-SEQ)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('prima mostra, poi si tocca; una foto sbagliata illumina quella giusta (H3)', async () => {
    const onesito = vi.fn();
    render(RicordaSequenza, {
      props: { foto: ['a', 'b', 'c'], livello: 1, contesto, onesito, onavanti: vi.fn() },
    });
    const ricorda = screen.getByTestId('ricorda');
    expect(ricorda).toHaveAttribute('data-fase', 'mostra');
    expect(screen.getByRole('button', { name: 'Foto 1' })).toBeDisabled();
    // Le foto accese, in ordine, sono la sequenza da ricordare.
    const ordine: number[] = [];
    for (let i = 0; i < 12 && ricorda.dataset.fase === 'mostra'; i++) {
      await vi.advanceTimersByTimeAsync(300);
      const accesa = document.querySelector('.carta.accesa');
      const n = accesa ? Number(accesa.getAttribute('aria-label')?.split(' ')[1]) : 0;
      if (n && ordine.at(-1) !== n) ordine.push(n);
    }
    expect(ricorda).toHaveAttribute('data-fase', 'tocca');
    expect(ordine).toHaveLength(2);
    const [primo, secondo] = ordine as [number, number];
    const altra = [1, 2, 3].find((n) => !ordine.includes(n)) ?? 0;

    await fireEvent.click(screen.getByRole('button', { name: `Foto ${altra}` }));
    expect(screen.getByRole('button', { name: `Foto ${primo}` })).toHaveClass('suggerita');
    await fireEvent.click(screen.getByRole('button', { name: `Foto ${primo}` }));
    await fireEvent.click(screen.getByRole('button', { name: `Foto ${secondo}` }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|no!/i);
  });
});

describe('MettiInOrdine (COG-ORD)', () => {
  const caffe: Sequence = {
    id: 's',
    title: 'Fare il caffè',
    steps: ['Acqua', 'Fuoco', 'Tazzina'].map((label, i) => ({
      imageId: `img-${i}`,
      audioId: `audio-${i}`,
      label,
    })),
  };

  it('il primo passo è al suo posto; alla fine racconta tutta la sequenza', async () => {
    const onesito = vi.fn();
    render(MettiInOrdine, {
      props: { sequenza: caffe, livello: 3, contesto, onesito, onavanti: vi.fn() },
    });
    expect(screen.getByRole('list', { name: 'Sequenza in ordine' })).toHaveTextContent('Acqua');
    // Una foto sbagliata non si sposta e quella giusta si illumina.
    await fireEvent.click(screen.getByRole('button', { name: /Tazzina/ }));
    expect(screen.getByRole('button', { name: /Fuoco/ })).toHaveClass('suggerita');
    await fireEvent.click(screen.getByRole('button', { name: /Fuoco/ }));
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('audio-1');
    await fireEvent.click(screen.getByRole('button', { name: /Tazzina/ }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    await vi.waitFor(() => expect(voci.riproduciMedia).toHaveBeenCalledWith('audio-2'));
    const audio = voci.riproduciMedia.mock.calls.map((c) => (c as unknown[])[0]);
    expect(audio.slice(-3)).toEqual(['audio-0', 'audio-1', 'audio-2']);
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });
});
