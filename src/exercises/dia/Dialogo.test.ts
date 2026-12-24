// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dialogue } from '../../domain/types';
import Dialogo from './Dialogo.svelte';

const voci = vi.hoisted(() => ({
  riproduciMedia: vi.fn(() => Promise.resolve(true)),
  riproduciConAvanzamento: vi.fn((_id: string | undefined, f: (x: number) => void) => {
    f(0.1);
    return Promise.resolve(true);
  }),
}));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };
const bar: Dialogue = {
  id: 'bar',
  title: 'Al bar',
  lines: [
    { who: 'altro', text: 'Buongiorno, cosa prende?', audioId: 'a1' },
    { who: 'lei', text: 'Vorrei un caffè, per favore', audioId: 'a2' },
    { who: 'altro', text: 'Ecco a lei', audioId: 'a3' },
    { who: 'lei', text: 'Grazie', audioId: 'a4' },
  ],
};

function monta(livello: 1 | 2 | 3 = 1, dialogo = bar) {
  const onesito = vi.fn();
  render(Dialogo, { props: { dialogo, livello, contesto, onesito, onavanti: vi.fn() } });
  return onesito;
}

async function ascoltaTutto(): Promise<void> {
  await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
  for (let i = 0; i < 6; i++) await tick();
}

beforeEach(() => vi.clearAllMocks());

describe('Dialogo (EX-DIA, SCR-2, decisione I4)', () => {
  it('prima si ascolta insieme, con la parola che si illumina; poi «Avanti»', async () => {
    monta();
    expect(screen.queryByRole('button', { name: 'Avanti' })).toBeNull();
    await ascoltaTutto();
    expect(voci.riproduciConAvanzamento.mock.calls.map((c) => c[0])).toEqual([
      'a1',
      'a2',
      'a3',
      'a4',
    ]);
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });

  it('livello 1: testo intero, «Detta!» su tutte le sue battute = riuscito', async () => {
    const onesito = monta();
    await ascoltaTutto();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a1');
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Vorrei un caffè, per favore');
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    // FB-1: la battuta giusta si sente dopo il tentativo.
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a2');
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a3');
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Grazie');
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
  });

  it('livello 2: le prime parole; «Aiuto» mostra la battuta intera e conta', async () => {
    const onesito = monta(2);
    await ascoltaTutto();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Vorrei un …');
    await fireEvent.click(screen.getByRole('button', { name: 'Aiuto' }));
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Vorrei un caffè, per favore');
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a2');
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Ancora' }));
    // Dopo «Ancora» la battuta giusta si vede intera (FB-1).
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Grazie');
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 1 });
  });

  it('livello 3 senza foto: si mostrano le prime parole', async () => {
    monta(3);
    await ascoltaTutto();
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(screen.getByTestId('battuta-sua')).toHaveTextContent('Vorrei un …');
  });
});
