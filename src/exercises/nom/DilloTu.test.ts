// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Riconoscitore } from '../../asr/riconoscitore';
import type { RisultatoAsr } from '../../domain/asr';
import type { Word } from '../../domain/types';
import DilloTu from './DilloTu.svelte';
import RispostaGiusta from './RispostaGiusta.svelte';

const voci = vi.hoisted(() => ({ riproduciMedia: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/voci', () => voci);
vi.mock('../../audio/suoni', () => ({ suonoMorbido: vi.fn(), suonoFesta: vi.fn() }));
const etichette = vi.hoisted(() => ({ diciEtichetta: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../../audio/etichette', () => etichette);
vi.mock('../../data/repository/media', () => ({ leggiMedia: () => Promise.resolve(undefined) }));
const festa = vi.hoisted(() => ({
  avviaFesta: vi.fn(),
  diciComplimento: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('../../ui/patient/festa', () => festa);

const caffe: Word = {
  id: 'w1',
  text: 'caffè',
  syllables: ['caf', 'fè'],
  themeId: 't',
  imageId: 'img',
  audioWordId: 'a-parola',
  audioFirstSyllableId: 'a-sillaba',
  kind: 'noun',
  active: true,
  createdAt: 0,
};

beforeEach(() => vi.clearAllMocks());

describe('DilloTu (EX-NOM)', () => {
  it('la foto di un’azione ha il segno, quella di un oggetto no (EX-5)', () => {
    const props = { modalita: 'prova', aiutiAttivi: true, suoni: true, onesito: vi.fn() } as const;
    const oggetto = render(DilloTu, { ...props, parola: caffe });
    expect(screen.queryByTestId('segno-azione')).toBeNull();
    oggetto.unmount();
    render(DilloTu, { ...props, parola: { ...caffe, text: 'bere', kind: 'verb' } });
    expect(screen.getByRole('img', { name: 'Azione' })).toBeInTheDocument();
  });

  it('in «Prova tu» parte dalla sola foto, senza suggerire la parola', () => {
    render(DilloTu, {
      parola: caffe,
      modalita: 'prova',
      aiutiAttivi: true,
      suoni: true,
      onesito: vi.fn(),
    });
    expect(screen.queryByTestId('aiuto-visibile')).toBeNull();
    expect(screen.getByRole('img', { name: 'Foto da nominare' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/caff/i);
  });

  it('gli aiuti si rivelano in ordine: sillaba, parola scritta, modello (NAME-2)', async () => {
    const onesito = vi.fn();
    render(DilloTu, { parola: caffe, modalita: 'prova', aiutiAttivi: true, suoni: true, onesito });

    await fireEvent.click(screen.getByRole('button', { name: 'Aiuto' }));
    expect(screen.getByTestId('aiuto-visibile')).toHaveTextContent('CAF…');
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a-sillaba');

    await fireEvent.click(screen.getByRole('button', { name: 'Altro aiuto' }));
    expect(screen.getByTestId('aiuto-visibile')).toHaveTextContent('CAFFÈ');
    expect(voci.riproduciMedia).toHaveBeenCalledTimes(1);

    await fireEvent.click(screen.getByRole('button', { name: 'Altro aiuto' }));
    expect(voci.riproduciMedia).toHaveBeenLastCalledWith('a-parola');
    expect(screen.queryByRole('button', { name: 'Altro aiuto' })).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 3 });
  });

  it('senza aiuti attivi non c’è il pulsante «Aiuto»', () => {
    render(DilloTu, {
      parola: caffe,
      modalita: 'prova',
      aiutiAttivi: false,
      suoni: true,
      onesito: vi.fn(),
    });
    expect(screen.queryByRole('button', { name: 'Aiuto' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Detta!' })).toBeInTheDocument();
  });

  it('in «Facile» parte dal modello e toglie gli aiuti a ogni «Detta!» (FB-2)', async () => {
    const onesito = vi.fn();
    render(DilloTu, { parola: caffe, modalita: 'facile', aiutiAttivi: true, suoni: true, onesito });
    expect(screen.getByTestId('aiuto-visibile')).toHaveTextContent('CAFFÈ');
    expect(voci.riproduciMedia).toHaveBeenCalledWith('a-parola');

    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(screen.getByTestId('aiuto-visibile')).toHaveTextContent('CAF…');
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(screen.queryByTestId('aiuto-visibile')).toBeNull();
    expect(onesito).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
  });
});

describe('RispostaGiusta (FB-1, FB-3)', () => {
  const contesto = { soundsOn: true, praiseAudioIds: [], patientGender: 'f' as const };

  it('con «Ancora» mostra e fa sentire la parola, senza segni di errore', async () => {
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'again', hintsUsed: 1 },
      livello: 'piccolo',
      giorniSenzaAiuto: 0,
      contesto,
      onavanti: vi.fn(),
    });
    expect(screen.getByText('CAFFÈ')).toBeInTheDocument();
    expect(screen.getByText('caf · fè')).toBeInTheDocument();
    expect(screen.getByText('Ci riproviamo insieme')).toBeInTheDocument();
    expect(voci.riproduciMedia).toHaveBeenCalledWith('a-parola');
    expect(festa.avviaFesta).toHaveBeenCalledWith('piccolo', contesto);
    expect(document.body).not.toHaveTextContent(/errore|sbagliat|\d+ errori/i);
  });

  it('detta senza aiuti: festa media, «Brava!» e i giorni verso la conquista', () => {
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'said', hintsUsed: 0 },
      livello: 'medio',
      giorniSenzaAiuto: 2,
      contesto,
      onavanti: vi.fn(),
    });
    expect(screen.getByText('Brava!')).toBeInTheDocument();
    expect(screen.getByText('Senza aiuti: 2 giorni su 3')).toBeInTheDocument();
    expect(festa.avviaFesta).toHaveBeenCalledWith('medio', contesto);
  });

  it('parola conquistata: festa grande', () => {
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'said', hintsUsed: 0 },
      livello: 'grande',
      giorniSenzaAiuto: 3,
      contesto: { ...contesto, patientGender: 'm' },
      onavanti: vi.fn(),
    });
    expect(screen.getByText('Conquistata!')).toBeInTheDocument();
    expect(festa.avviaFesta).toHaveBeenCalledWith('grande', expect.anything());
  });

  it('dopo «Ancora» la parola è seguita da «Ci riproviamo insieme»', async () => {
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'again', hintsUsed: 0 },
      livello: 'piccolo',
      giorniSenzaAiuto: 0,
      contesto,
      onavanti: vi.fn(),
    });
    await vi.waitFor(() => expect(etichette.diciEtichetta).toHaveBeenCalledWith('riproviamo'));
  });

  it('se «Ascolta» interrompe la parola, la sequenza automatica si ferma', async () => {
    voci.riproduciMedia.mockResolvedValueOnce(false);
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'said', hintsUsed: 0 },
      livello: 'medio',
      giorniSenzaAiuto: 1,
      contesto,
      onavanti: vi.fn(),
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Ascolta' }));
    await new Promise((r) => setTimeout(r, 0));
    expect(voci.riproduciMedia).toHaveBeenCalledTimes(2);
    expect(festa.diciComplimento).not.toHaveBeenCalled();
  });

  it('«Avanti» prosegue', async () => {
    const onavanti = vi.fn();
    render(RispostaGiusta, {
      parola: caffe,
      esito: { result: 'said', hintsUsed: 2 },
      livello: 'piccolo',
      giorniSenzaAiuto: 0,
      contesto,
      onavanti,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Avanti' }));
    expect(onavanti).toHaveBeenCalledOnce();
  });
});

describe('DilloTu con il riconoscimento vocale (ASR-1–3, decisione J3)', () => {
  /** Riconoscitore finto: `senti` simula una frase finita. */
  function finto() {
    let ascoltatore: ((r: RisultatoAsr) => void) | undefined;
    const ferma = vi.fn();
    const riconoscitore: Riconoscitore = {
      ascolta: vi.fn((_testo: string, sentito: (r: RisultatoAsr) => void) => {
        ascoltatore = sentito;
        return Promise.resolve({ ferma });
      }),
    };
    return { riconoscitore, ferma, senti: (r: RisultatoAsr) => ascoltatore?.(r) };
  }

  it('mostra «Ti ascolto» e conta come «Detta!» la parola riconosciuta', async () => {
    const f = finto();
    const onesito = vi.fn();
    render(DilloTu, {
      parola: caffe,
      modalita: 'prova',
      aiutiAttivi: true,
      suoni: true,
      onesito,
      riconoscitore: f.riconoscitore,
      soglia: 0.8,
    });
    expect(await screen.findByTestId('ti-ascolto')).toHaveTextContent('Ti ascolto');
    expect(f.riconoscitore.ascolta).toHaveBeenCalledWith('caffè', expect.any(Function));
    f.senti({ text: 'caffè', result: [{ word: 'caffè', conf: 0.9 }] });
    expect(onesito).toHaveBeenCalledWith({
      result: 'said',
      hintsUsed: 0,
      source: 'asr',
      asrConfidence: 0.9,
    });
    expect(f.ferma).toHaveBeenCalled();
  });

  it('col dubbio non succede niente: restano «Detta!» e «Ancora» (ASR-3)', async () => {
    const f = finto();
    const onesito = vi.fn();
    render(DilloTu, {
      parola: caffe,
      modalita: 'prova',
      aiutiAttivi: true,
      suoni: true,
      onesito,
      riconoscitore: f.riconoscitore,
      soglia: 0.8,
    });
    await screen.findByTestId('ti-ascolto');
    f.senti({ text: 'caffè', result: [{ word: 'caffè', conf: 0.5 }] });
    f.senti({ text: '' });
    expect(onesito).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Ancora' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'again', hintsUsed: 0 });
  });

  it('se il riconoscimento non parte resta tutto come prima', async () => {
    const riconoscitore: Riconoscitore = {
      ascolta: () => Promise.reject(new Error('microfono negato')),
    };
    const onesito = vi.fn();
    render(DilloTu, {
      parola: caffe,
      modalita: 'prova',
      aiutiAttivi: true,
      suoni: true,
      onesito,
      riconoscitore,
    });
    await Promise.resolve();
    expect(screen.queryByTestId('ti-ascolto')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Detta!' }));
    expect(onesito).toHaveBeenCalledWith({ result: 'said', hintsUsed: 0 });
  });
});
