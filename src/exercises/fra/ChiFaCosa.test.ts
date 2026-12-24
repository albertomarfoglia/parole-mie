// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sentence, Word } from '../../domain/types';
import ChiFaCosa from './ChiFaCosa.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const parola = (id: string, kind: Word['kind']): Word => ({
  id,
  text: id,
  syllables: [id],
  themeId: 't',
  imageId: `img-${id}`,
  audioWordId: `a-${id}`,
  kind,
  active: true,
  createdAt: 0,
});
const parole = [
  parola('cucinare', 'verb'),
  parola('mamma', 'name'),
  parola('papà', 'name'),
  parola('cane', 'noun'),
  parola('pasta', 'noun'),
  parola('pane', 'noun'),
  parola('sole', 'noun'),
];
const frase: Sentence = {
  id: 'f',
  verbId: 'cucinare',
  agentId: 'mamma',
  objectId: 'pasta',
  text: 'La mamma cucina la pasta',
  audioId: 'a-frase',
  agentFoilIds: ['cane'],
  objectFoilIds: ['sole'],
};
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

function monta(onesito = vi.fn()) {
  const { container } = render(ChiFaCosa, {
    props: { frase, parole, livello: 1, contesto, onesito, onavanti: vi.fn() },
  });
  const foto = (id: string) => {
    const b = container.querySelector<HTMLButtonElement>(`[data-parola="${id}"]`);
    if (!b) throw new Error(`manca la foto ${id}`);
    return b;
  };
  return { onesito, foto };
}

beforeEach(() => vi.clearAllMocks());

describe('Chi fa cosa (EX-FRA, decisione I3)', () => {
  it('chi, poi cosa, poi la frase si sente e «Detta!» festeggia', async () => {
    const { onesito, foto } = monta();
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a-cucinare');
    expect(screen.queryByTestId('frase-giusta')).toBeNull();
    await fireEvent.click(foto('mamma'));
    await fireEvent.click(foto('pasta'));
    expect(screen.getByTestId('frase-giusta')).toHaveTextContent('La mamma cucina la pasta');
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a-frase');
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });

  it('una foto sbagliata non viene accettata: la giusta si illumina e conta come aiuto', async () => {
    const { onesito, foto } = monta();
    // Il papà non compare: le foto sbagliate sono quelle scelte dal caregiver.
    expect(() => foto('papà')).toThrow();
    await fireEvent.click(foto('cane'));
    expect(foto('mamma')).toHaveClass('suggerita');
    expect(screen.getAllByText('?')).toHaveLength(2);
    await fireEvent.click(foto('mamma'));
    await fireEvent.click(foto('pasta'));
    await fireEvent.click(screen.getByRole('button', { name: 'Ancora' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
    // FB-1: dopo «Ancora» la frase giusta resta scritta e si sente di nuovo.
    expect(screen.getByTestId('frase-giusta')).toBeInTheDocument();
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a-frase');
    expect(festa.avviaFesta).not.toHaveBeenCalled();
  });
});
