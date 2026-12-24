// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Word } from '../../domain/types';
import AscoltaEScegli from './AscoltaEScegli.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

function parola(id: string, text: string): Word {
  return {
    id,
    text,
    syllables: [text],
    themeId: 't',
    imageId: `img-${id}`,
    audioWordId: `audio-${id}`,
    kind: 'noun',
    active: true,
    createdAt: 0,
  };
}

const caffe = parola('caffe', 'caffè');
const pane = parola('pane', 'pane');
const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

beforeEach(() => vi.clearAllMocks());

// `target` è anche un'opzione di montaggio: le props vanno passate in `props`.
describe('AscoltaEScegli (EX-ASC)', () => {
  it('appena apre pronuncia la parola, senza scriverla', () => {
    render(AscoltaEScegli, {
      props: {
        target: caffe,
        scelte: [pane, caffe],
        contesto,
        onesito: vi.fn(),
        onavanti: vi.fn(),
      },
    });
    expect(voci.riproduciMedia).toHaveBeenCalledWith('audio-caffe');
    expect(document.body).not.toHaveTextContent(/caff/i);
    expect(screen.queryByRole('button', { name: 'Avanti' })).toBeNull();
  });

  it('foto giusta: «Sì!», festa e poi «Avanti»', async () => {
    const onesito = vi.fn();
    render(AscoltaEScegli, {
      props: {
        target: caffe,
        scelte: [pane, caffe],
        contesto,
        onesito,
        onavanti: vi.fn(),
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Foto 2' }));
    expect(onesito).toHaveBeenCalledWith(true);
    expect(screen.getByText('Sì! caffè')).toBeInTheDocument();
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeInTheDocument();
  });

  it('foto diversa: si mostra quella giusta e si risente la parola, senza errori (E5)', async () => {
    const onesito = vi.fn();
    render(AscoltaEScegli, {
      props: {
        target: caffe,
        scelte: [pane, caffe],
        contesto,
        onesito,
        onavanti: vi.fn(),
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Foto 1' }));
    expect(onesito).toHaveBeenCalledWith(false);
    expect(screen.getByText('caffè')).toBeInTheDocument();
    expect(festa.avviaFesta).toHaveBeenCalledWith('piccolo', contesto);
    expect(voci.riproduciMedia).toHaveBeenCalledTimes(2);
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|no!/i);
    // Un solo tentativo per parola: un altro tocco non registra nulla.
    await fireEvent.click(screen.getByRole('button', { name: 'Foto 2' }));
    expect(onesito).toHaveBeenCalledOnce();
  });
});

describe('AscoltaEScegli in modo «leggi» (EX-LEG)', () => {
  const props = (onesito = vi.fn()) => ({
    target: caffe,
    scelte: [pane, caffe],
    contesto,
    onesito,
    onavanti: vi.fn(),
    modo: 'leggi' as const,
  });

  it('mostra la parola scritta e non la pronuncia prima della scelta', () => {
    render(AscoltaEScegli, { props: props() });
    expect(screen.getByText('caffè')).toBeInTheDocument();
    expect(voci.riproduciMedia).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Ascolta' })).toBeNull();
  });

  it('toccare la parola scritta non è una scelta: si illuminano le foto, senza audio', async () => {
    const onesito = vi.fn();
    render(AscoltaEScegli, { props: props(onesito) });
    const griglia = screen.getByRole('button', { name: 'Foto 1' }).parentElement;
    expect(griglia).not.toHaveClass('richiamo');
    await fireEvent.click(screen.getByTestId('parola-scritta'));
    expect(griglia).toHaveClass('richiamo');
    expect(onesito).not.toHaveBeenCalled();
    expect(voci.riproduciMedia).not.toHaveBeenCalled();
    expect(screen.getByTestId('parola-scritta').closest('button')).toBeNull();
  });

  it('dopo la scelta si sente la parola e c’è l’invito a leggerla, senza «Detta!» (H10)', async () => {
    const onesito = vi.fn();
    render(AscoltaEScegli, { props: props(onesito) });
    await fireEvent.click(screen.getByRole('button', { name: 'Foto 1' }));
    expect(onesito).toHaveBeenCalledWith(false);
    expect(voci.riproduciMedia).toHaveBeenCalledWith('audio-caffe');
    expect(screen.getByText('Leggila!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ascolta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Detta!' })).toBeNull();
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|no!/i);
  });
});
