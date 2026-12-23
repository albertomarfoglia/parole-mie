/**
 * Registrazione della voce del caregiver con MediaRecorder (CARE-2), in Opus/WebM.
 * Tutto resta sul dispositivo: nessun servizio di rete (PRIV-1).
 */
import { livello } from './forma';

export const DURATA_MASSIMA_MS = 10_000;

const FORMATI = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

export function formatoSupportato(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return FORMATI.find((f) => MediaRecorder.isTypeSupported(f));
}

export interface Registrazione {
  blob: Blob;
  durataMs: number;
}

export interface RegistrazioneInCorso {
  /** Si risolve quando la registrazione finisce: a mano o dopo `DURATA_MASSIMA_MS`. */
  fine: Promise<Registrazione>;
  ferma: () => void;
  /** Interrompe senza tenere nulla. */
  annulla: () => void;
}

export async function avviaRegistrazione(
  opzioni: { onLivello?: (v: number) => void; durataMassimaMs?: number } = {},
): Promise<RegistrazioneInCorso> {
  const flusso = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const formato = formatoSupportato();
  const registratore = new MediaRecorder(flusso, formato ? { mimeType: formato } : {});
  const pezzi: Blob[] = [];
  const inizio = performance.now();
  let annullata = false;

  // Livello del microfono per le barre animate.
  const contesto = new AudioContext();
  const analizzatore = contesto.createAnalyser();
  analizzatore.fftSize = 1024;
  contesto.createMediaStreamSource(flusso).connect(analizzatore);
  const campioni = new Float32Array(analizzatore.fftSize);
  let animazione = 0;
  const misura = (): void => {
    analizzatore.getFloatTimeDomainData(campioni);
    opzioni.onLivello?.(livello(campioni));
    animazione = requestAnimationFrame(misura);
  };
  misura();

  const chiudi = (): void => {
    cancelAnimationFrame(animazione);
    clearTimeout(limite);
    flusso.getTracks().forEach((t) => t.stop());
    void contesto.close();
  };

  const fine = new Promise<Registrazione>((risolvi, rifiuta) => {
    registratore.ondataavailable = (e) => {
      if (e.data.size > 0) pezzi.push(e.data);
    };
    registratore.onstop = () => {
      chiudi();
      if (annullata) rifiuta(new DOMException('Registrazione annullata', 'AbortError'));
      else
        risolvi({
          blob: new Blob(pezzi, { type: registratore.mimeType || formato || 'audio/webm' }),
          durataMs: performance.now() - inizio,
        });
    };
  });

  const ferma = (): void => {
    if (registratore.state !== 'inactive') registratore.stop();
  };
  const limite = setTimeout(ferma, opzioni.durataMassimaMs ?? DURATA_MASSIMA_MS);
  registratore.start();

  return {
    fine,
    ferma,
    annulla: () => {
      annullata = true;
      ferma();
    },
  };
}

/** Campioni di un audio registrato, per disegnarne la forma; durata in secondi. */
export async function decodifica(blob: Blob): Promise<{ campioni: Float32Array; durata: number }> {
  const contesto = new AudioContext();
  try {
    const buffer = await contesto.decodeAudioData(await blob.arrayBuffer());
    return { campioni: buffer.getChannelData(0), durata: buffer.duration };
  } finally {
    void contesto.close();
  }
}
