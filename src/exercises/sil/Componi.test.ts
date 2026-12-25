// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Word } from '../../domain/types';
import Componi from './Componi.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const tazza: Word = {
  id: 'tazza',
  text: 'tazza',
  syllables: ['taz', 'za'],
  themeId: 't',
  imageId: 'img',
  audioWordId: 'audio-parola',
  audioFirstSyllableId: 'audio-sillaba',
  kind: 'noun',
  active: true,
  createdAt: 0,
};
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

function monta(onesito = vi.fn()) {
  render(Componi, { props: { parola: tazza, contesto, onesito, onavanti: vi.fn() } });
  return onesito;
}

beforeEach(() => vi.clearAllMocks());

describe('Componi (EX-SIL)', () => {
  it('tessere giuste in ordine: parola composta, festa e «Avanti»', async () => {
    const onesito = monta();
    expect(screen.queryByRole('button', { name: 'Avanti' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Sillaba taz' }));
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('audio-sillaba');
    await fireEvent.click(screen.getByRole('button', { name: 'Sillaba za' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('audio-parola');
    expect(screen.getByText('Sì! tazza')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });

  it('una tessera sbagliata non si muove e quella giusta si illumina (H3)', async () => {
    const onesito = monta();
    const za = screen.getByRole('button', { name: 'Sillaba za' });
    await fireEvent.click(za);
    expect(za).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sillaba taz' })).toHaveClass('suggerita');
    expect(onesito).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Sillaba taz' }));
    await fireEvent.click(za);
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('piccolo', contesto);
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|no!/i);
  });

  it('ogni tessera posata fa sentire la sua sillaba registrata, l’ultima la parola (J7)', async () => {
    const pomodoro: Word = {
      ...tazza,
      id: 'pomodoro',
      text: 'pomodoro',
      syllables: ['po', 'mo', 'do', 'ro'],
      audioSyllableIds: [null, 'audio-mo', null, 'audio-ro'],
    };
    render(Componi, { props: { parola: pomodoro, contesto, onesito: vi.fn(), onavanti: vi.fn() } });
    vi.clearAllMocks();
    for (const s of ['po', 'mo', 'do', 'ro']) {
      await fireEvent.click(screen.getByRole('button', { name: `Sillaba ${s}` }));
    }
    // «do» non è registrata: si posa in silenzio (riproduciMedia senza audio non suona).
    expect(voci.riproduciMedia.mock.calls.map((c) => (c as unknown[])[0])).toEqual([
      'audio-sillaba',
      'audio-mo',
      undefined,
      'audio-parola',
    ]);
  });
});
