// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Riepilogo } from '../../domain/riepilogo';
import FineSessione from './FineSessione.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../audio/etichette', () => ({ diciEtichetta: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('./festa', () => festa);

const riepilogo: Riepilogo = {
  minutiOggi: 12,
  paroleDetteDaSola: 3,
  conquistate: ['caffè', 'pane'],
  traguardoRaggiunto: false,
  menoAiuti: false,
};
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

beforeEach(() => vi.clearAllMocks());

describe('FineSessione (FB-5, FB-7, FB-8, PROG-4)', () => {
  it('ogni parola conquistata è una figurina nuova', () => {
    render(FineSessione, { riepilogo, contesto, onfine: vi.fn() });
    expect(screen.getByTestId('conquistate')).toHaveTextContent('2 figurine nuove!');
    expect(screen.getByTestId('conquistate')).toHaveTextContent('caffè, pane');
  });

  it('le faccine compaiono solo se il caregiver le ha attivate', () => {
    render(FineSessione, { riepilogo, contesto, onfine: vi.fn() });
    expect(screen.queryByRole('group', { name: 'Come ti senti?' })).toBeNull();
  });

  it('la faccina scelta si segna e si può cambiare', async () => {
    const onumore = vi.fn();
    render(FineSessione, { riepilogo, contesto, onfine: vi.fn(), chiediUmore: true, onumore });
    const giu = screen.getByRole('button', { name: 'Giù' });
    await fireEvent.click(giu);
    expect(onumore).toHaveBeenLastCalledWith(1);
    expect(giu).toHaveAttribute('aria-pressed', 'true');
    await fireEvent.click(screen.getByRole('button', { name: 'Bene' }));
    expect(onumore).toHaveBeenLastCalledWith(3);
    expect(giu).toHaveAttribute('aria-pressed', 'false');
  });

  it('una sorpresa audio si ascolta con il suo pulsante e porta la festa grande', async () => {
    render(FineSessione, {
      riepilogo,
      contesto,
      onfine: vi.fn(),
      sorpresa: { id: 's', mediaId: 'canzone', kind: 'audio', shownAt: 1 },
    });
    expect(festa.avviaFesta).toHaveBeenCalledWith('grande', contesto);
    expect(screen.getByTestId('sorpresa')).toHaveTextContent('Una sorpresa per te!');
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    expect(voci.riproduciMedia).toHaveBeenCalledWith('canzone');
  });
});
