// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Word } from '../../domain/types';
import AscoltaFermati from './AscoltaFermati.svelte';
import EraQuesta from './EraQuesta.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
const suoni = vi.hoisted(() => ({ avviaRumore: vi.fn(() => vi.fn()), suonoMorbido: vi.fn() }));
vi.mock('../../audio/suoni', () => suoni);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

const parola = (id: string, kind: Word['kind'], themeId = 'casa'): Word => ({
  id,
  text: id,
  syllables: [id],
  themeId,
  imageId: `img-${id}`,
  audioWordId: `a-${id}`,
  kind,
  active: true,
  createdAt: 0,
});
const persone = ['mamma', 'papà', 'nonna'].map((id) => parola(id, 'name', 'famiglia'));
const cose = ['pane', 'mela', 'tazza', 'letto', 'sedia', 'chiave', 'latte', 'uva'].map((id) =>
  parola(id, 'noun', id.length > 4 ? 'casa' : 'cibo'),
);
const parole = [...persone, ...cose];
const temi = [
  { id: 'casa', name: 'Casa', order: 0 },
  { id: 'cibo', name: 'Cibo', order: 1 },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

/** Id dell'ultima parola fatta sentire. */
function ultimaSentita(): string | undefined {
  const chiamate = voci.riproduciMedia.mock.calls as unknown as [string | undefined][];
  return chiamate.at(-1)?.[0]?.replace(/^a-/, '');
}

describe('Ascolta e fermati (COG-ASF, decisione I5)', () => {
  function monta(props: Partial<{ livello: 1 | 2 | 3; inPausa: boolean }> = {}) {
    const onesito = vi.fn();
    const r = render(AscoltaFermati, {
      props: { parole, temi, livello: 1, contesto, onesito, onavanti: vi.fn(), ...props },
    });
    return { onesito, ...r };
  }

  it('parte quando lo decide lei; «Eccola!» sulle persone: tutte prese, festa', async () => {
    const { onesito } = monta();
    const radice = screen.getByTestId('ascolta-fermati');
    expect(radice).toHaveAttribute('data-fase', 'pronti');
    await vi.advanceTimersByTimeAsync(5000);
    expect(voci.riproduciMedia).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await vi.advanceTimersByTimeAsync(600);
    for (let i = 0; i < 10; i++) {
      if (persone.some((p) => p.id === ultimaSentita()))
        await fireEvent.click(screen.getByRole('button', { name: 'Eccola!' }));
      await vi.advanceTimersByTimeAsync(2500);
    }
    expect(radice).toHaveAttribute('data-fase', 'fine');
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
    expect(screen.queryByText('C’erano anche')).toBeNull();
    expect(suoni.avviaRumore).not.toHaveBeenCalled();
  });

  it('senza tocchi nessuna penalità: alla fine si mostrano i nomi passati', async () => {
    const { onesito } = monta();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    // Un tocco sulla prima parola, che non è mai una persona, non fa niente.
    await vi.advanceTimersByTimeAsync(600);
    await fireEvent.click(screen.getByRole('button', { name: 'Eccola!' }));
    expect(suoni.suonoMorbido).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10 * 2500);
    expect(screen.getByText('C’erano anche')).toBeInTheDocument();
    for (const p of persone) expect(screen.getAllByText(p.text).length).toBeGreaterThan(0);
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 3 });
  });

  it('con la pausa le parole si fermano e alla ripresa continuano', async () => {
    const { rerender } = monta();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await vi.advanceTimersByTimeAsync(600 + 2500);
    const prima = voci.riproduciMedia.mock.calls.length;
    expect(prima).toBe(2);
    await rerender({ inPausa: true });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(voci.riproduciMedia).toHaveBeenCalledTimes(prima);
    await rerender({ inPausa: false });
    await vi.advanceTimersByTimeAsync(2500);
    expect(voci.riproduciMedia).toHaveBeenCalledTimes(prima + 1);
  });

  it('al livello 3 un rumore di fondo leggero e un tema nella regola', async () => {
    monta({ livello: 3 });
    expect(screen.getByText('Casa')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    expect(suoni.avviaRumore).toHaveBeenCalledTimes(1);
  });
});

describe('Era questa? (COG-NBK, decisione I6)', () => {
  it('al suo ritmo; una risposta sbagliata illumina quella giusta e conta come aiuto', async () => {
    const onesito = vi.fn();
    render(EraQuesta, {
      props: { foto: ['a', 'b', 'c', 'd'], livello: 1, contesto, onesito, onavanti: vi.fn() },
    });
    const radice = screen.getByTestId('era-questa');
    const quadro = () => document.querySelector('.foto')?.getAttribute('data-foto') ?? '';
    expect(radice).toHaveAttribute('data-fase', 'guarda');
    let precedente = quadro();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    await vi.advanceTimersByTimeAsync(300);
    let sbagliata = true;
    for (let i = 0; i < 10 && radice.dataset.fase === 'domanda'; i++) {
      const attuale = quadro();
      const giusta = attuale === precedente ? 'Uguale' : 'Diversa';
      if (sbagliata) {
        const altra = giusta === 'Uguale' ? 'Diversa' : 'Uguale';
        await fireEvent.click(screen.getByRole('button', { name: altra }));
        expect(radice).toHaveAttribute('data-fase', 'domanda');
        expect(screen.getByRole('button', { name: giusta }).closest('.risposta')).toHaveClass(
          'suggerita',
        );
        sbagliata = false;
      }
      await fireEvent.click(screen.getByRole('button', { name: giusta }));
      precedente = attuale;
      await vi.advanceTimersByTimeAsync(300);
    }
    expect(radice).toHaveAttribute('data-fase', 'fine');
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('piccolo', contesto);
  });

  it('al livello 3 si guardano due foto, poi si confronta con due foto fa', async () => {
    render(EraQuesta, {
      props: { foto: ['a', 'b', 'c'], livello: 3, contesto, onesito: vi.fn(), onavanti: vi.fn() },
    });
    const radice = screen.getByTestId('era-questa');
    for (let i = 0; i < 2; i++) {
      expect(radice).toHaveAttribute('data-fase', 'guarda');
      await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
      await vi.advanceTimersByTimeAsync(300);
    }
    expect(radice).toHaveAttribute('data-fase', 'domanda');
    expect(screen.getByText('Era questa, due foto fa?')).toBeInTheDocument();
  });
});
