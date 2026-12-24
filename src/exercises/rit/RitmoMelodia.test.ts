// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Word } from '../../domain/types';
import RitmoMelodia from './RitmoMelodia.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
const suoni = vi.hoisted(() => ({
  notaCanto: vi.fn(),
  battitoTamburo: vi.fn(),
  suonoMorbido: vi.fn(),
  suonoFesta: vi.fn(),
}));
vi.mock('../../audio/suoni', () => suoni);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
vi.mock('../../ui/patient/festa', () => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));

const bicchiere: Word = {
  id: 'w1',
  text: 'bicchiere',
  syllables: ['bic', 'chie', 're'],
  themeId: 't',
  imageId: 'img',
  audioWordId: 'a-parola',
  kind: 'noun',
  active: true,
  createdAt: 0,
};
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

async function canto(): Promise<void> {
  await vi.advanceTimersByTimeAsync(4000);
}

describe('«Ritmo e melodia» (EX-RIT, decisione J7)', () => {
  it('livello 1: ascolta, insieme col tamburo, poi da sola; alla fine la parola', async () => {
    const onesito = vi.fn();
    const onavanti = vi.fn();
    render(RitmoMelodia, { parola: bicchiere, livello: 1, contesto, onesito, onavanti });

    // 1. Ascolta: tre note, alta sulla penultima, e poi la parola.
    expect(screen.getByTestId('ritmo')).toHaveAttribute('data-passo', 'ascolta');
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      'bic',
      'chie',
      're',
    ]);
    expect(screen.queryByRole('button', { name: 'Tocca' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await canto();
    expect(suoni.notaCanto.mock.calls).toEqual([[false], [true], [false]]);
    expect(voci.riproduciMedia).toHaveBeenCalledWith('a-parola');

    // 2. Insieme: il canto riparte da solo; ogni tocco del tamburo va bene.
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(screen.getByTestId('ritmo')).toHaveAttribute('data-passo', 'insieme');
    await vi.advanceTimersByTimeAsync(700);
    await fireEvent.click(screen.getByRole('button', { name: 'Tocca' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Tocca' }));
    expect(suoni.battitoTamburo).toHaveBeenCalledTimes(2);
    await canto();

    // 3. Tocca a te: al livello 1 le sillabe restano scritte.
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(screen.getByTestId('ritmo')).toHaveAttribute('data-passo', 'tocca');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });

    // La parola si vede e si sente (FB-1).
    expect(screen.getByText('BICCHIERE')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(onavanti).toHaveBeenCalled();
    expect(document.body).not.toHaveTextContent(/errore|sbagli/i);
  });

  it('livello 3: parte da «Insieme» e in «Tocca a te» resta solo la foto', async () => {
    const onesito = vi.fn();
    render(RitmoMelodia, {
      parola: bicchiere,
      livello: 3,
      contesto,
      onesito,
      onavanti: vi.fn(),
    });
    expect(screen.getByTestId('ritmo')).toHaveAttribute('data-passo', 'insieme');
    await vi.advanceTimersByTimeAsync(700);
    await canto();
    expect(suoni.notaCanto).toHaveBeenCalledTimes(3);
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    await fireEvent.click(screen.getByRole('button', { name: 'Ancora' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 0 });
    // Anche con «Ancora» la risposta giusta si mostra, con le sillabe.
    expect(screen.getByText('BICCHIERE')).toBeInTheDocument();
  });

  it('con i suoni spenti il canto si sente, il tamburo no', async () => {
    render(RitmoMelodia, {
      parola: bicchiere,
      livello: 3,
      contesto: { ...contesto, soundsOn: false },
      onesito: vi.fn(),
      onavanti: vi.fn(),
    });
    await vi.advanceTimersByTimeAsync(700);
    await fireEvent.click(screen.getByRole('button', { name: 'Tocca' }));
    await canto();
    expect(suoni.notaCanto).toHaveBeenCalledTimes(3);
    expect(suoni.battitoTamburo).not.toHaveBeenCalled();
  });
});
