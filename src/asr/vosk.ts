/**
 * Riconoscitore con Vosk (ASR-1, decisioni J1–J3, J6): vosk-browser lavora in un Web Worker con
 * il motore WebAssembly incluso; la libreria si carica solo quando serve.
 *
 * Il microfono si apre una volta per sessione e resta aperto tra una parola e l'altra; ogni
 * parola ha il suo riconoscitore con la grammatica ristretta (ASR-2). Mentre l'app parla i
 * campioni non arrivano al riconoscitore (decisione J3).
 */
import type { KaldiRecognizer, Model } from 'vosk-browser';
import { staParlando } from '../audio/riproduttore';
import { grammatica, type RisultatoAsr } from '../domain/asr';
import { indirizzoModello } from './modello';
import type { Ascolto, Riconoscitore } from './riconoscitore';

/** Campioni per blocco: circa un quarto di secondo a 16 kHz. */
const BLOCCO = 4096;

let modello: Promise<Model> | undefined;

/**
 * Carica il modello nel Worker. La prima volta lo scarica dallo stesso sito e lo estrae nel
 * tablet (J1); poi lo ritrova in IndexedDB, anche offline.
 */
export function caricaModello(): Promise<Model> {
  modello ??= import('vosk-browser')
    .then((v) => v.createModel(indirizzoModello()))
    .catch((e: unknown) => {
      modello = undefined;
      throw e;
    });
  return modello;
}

/** Chiude il Worker, per esempio prima di cancellare il modello. */
export async function chiudiModello(): Promise<void> {
  const m = modello;
  modello = undefined;
  chiudiMicrofono();
  if (m) (await m.catch(() => undefined))?.terminate();
}

interface Microfono {
  flusso: MediaStream;
  contesto: AudioContext;
  nodo: ScriptProcessorNode;
}

let microfono: Promise<Microfono> | undefined;
/** Il riconoscitore della parola che si sta ascoltando. */
let corrente: KaldiRecognizer | undefined;

async function apriMicrofono(): Promise<Microfono> {
  const flusso = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const contesto = new AudioContext();
  const sorgente = contesto.createMediaStreamSource(flusso);
  // ScriptProcessor è vecchio ma va ovunque e non vuole file a parte (AudioWorklet sì).
  const nodo = contesto.createScriptProcessor(BLOCCO, 1, 1);
  nodo.onaudioprocess = (e) => {
    if (!corrente || staParlando()) return;
    corrente.acceptWaveformFloat(e.inputBuffer.getChannelData(0).slice(), contesto.sampleRate);
  };
  sorgente.connect(nodo);
  nodo.connect(contesto.destination);
  return { flusso, contesto, nodo };
}

/** Spegne il microfono a fine sessione. */
export function chiudiMicrofono(): void {
  const m = microfono;
  microfono = undefined;
  corrente?.remove();
  corrente = undefined;
  void m
    ?.then(({ flusso, contesto, nodo }) => {
      nodo.disconnect();
      flusso.getTracks().forEach((t) => t.stop());
      void contesto.close();
    })
    .catch(() => undefined);
}

/** Chiede il permesso del microfono (Impostazioni) e lo richiude subito. */
export async function chiediMicrofono(): Promise<boolean> {
  try {
    const flusso = await navigator.mediaDevices.getUserMedia({ audio: true });
    flusso.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

export const riconoscitoreVosk: Riconoscitore = {
  async ascolta(testoAtteso: string, sentito: (r: RisultatoAsr) => void): Promise<Ascolto> {
    const m = await caricaModello();
    microfono ??= apriMicrofono().catch((e: unknown) => {
      microfono = undefined;
      throw e;
    });
    const { contesto } = await microfono;
    if (contesto.state === 'suspended') await contesto.resume();
    corrente?.remove();
    const r = new m.KaldiRecognizer(contesto.sampleRate, grammatica(testoAtteso));
    r.setWords(true);
    r.on('result', (msg) => {
      if (msg.event === 'result' && corrente === r) sentito(msg.result);
    });
    corrente = r;
    return {
      ferma() {
        if (corrente !== r) return;
        corrente = undefined;
        r.remove();
      },
    };
  },
};
