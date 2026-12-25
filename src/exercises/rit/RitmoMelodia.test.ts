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
const archivio = vi.hoisted(() => new Map<string, Blob>());
vi.mock('../../data/repository/media', () => ({
  leggiMedia: (_db: unknown, id: string) => {
    const blob = archivio.get(id);
    return Promise.resolve(blob ? { id, kind: 'audio', mime: 'audio/ogg', blob } : undefined);
  },
}));
vi.mock('../../data/db', () => ({ getDb: () => ({}) }));
const riproduttore = vi.hoisted(() => ({
  riproduci: vi.fn<(sorgente: Blob | string) => Promise<boolean>>(() => Promise.resolve(true)),
  fermaRiproduzione: vi.fn(),
}));
vi.mock('../../audio/riproduttore', () => riproduttore);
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
  archivio.clear();
});
afterEach(() => vi.useRealTimers());

/** Le sillabe della parola, non i segni dei passi. */
function sillabe(): HTMLElement[] {
  const elenco = screen.queryByRole('list', { name: 'Sillabe della parola' });
  return elenco ? [...elenco.querySelectorAll('li')] : [];
}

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
    expect(sillabe().map((l) => l.textContent)).toEqual(['bic', 'chie', 're']);
    expect(screen.queryByRole('button', { name: 'Tocca' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await canto();
    expect(suoni.notaCanto.mock.calls.map((c) => c[0])).toEqual([false, true, false]);
    // Senza sillabe registrate resta la nota, a volume pieno.
    expect(suoni.notaCanto.mock.calls.map((c) => c[2])).toEqual([false, false, false]);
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
    expect(sillabe()).toHaveLength(3);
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
    expect(sillabe()).toHaveLength(0);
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

  it('con le sillabe registrate si canta con la voce, sopra la nota più piana (J7)', async () => {
    const bic = new Blob(['bic']);
    const re = new Blob(['re']);
    archivio.set('s0', bic);
    archivio.set('s2', re);
    const parola: Word = {
      ...bicchiere,
      audioFirstSyllableId: 's0',
      audioSyllableIds: [null, null, 's2'],
    };
    render(RitmoMelodia, { parola, livello: 1, contesto, onesito: vi.fn(), onavanti: vi.fn() });
    await vi.advanceTimersByTimeAsync(0);
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await canto();
    // «chie» non è registrata: solo la nota, a volume pieno.
    expect(riproduttore.riproduci.mock.calls.map((c) => c[0])).toEqual([bic, re]);
    expect(suoni.notaCanto.mock.calls.map((c) => c[2])).toEqual([true, false, true]);
  });

  it('i segni mostrano il passo in corso e non sono pulsanti', async () => {
    render(RitmoMelodia, {
      parola: bicchiere,
      livello: 1,
      contesto,
      onesito: vi.fn(),
      onavanti: vi.fn(),
    });
    const segni = screen.getByRole('list', { name: 'Passi dell’esercizio' });
    expect([...segni.querySelectorAll('li')].map((l) => l.textContent?.trim())).toEqual([
      'Ascolta',
      'Insieme',
      'Tocca a te',
    ]);
    expect(segni.querySelector('[aria-current="step"]')).toHaveTextContent('Ascolta');
    expect(segni.querySelectorAll('button')).toHaveLength(0);
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await canto();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(segni.querySelector('[aria-current="step"]')).toHaveTextContent('Insieme');
    expect(segni.querySelector('.fatto')).toHaveTextContent('Ascolta');
  });
});
