/**
 * Registrazione e ricompressione dei video di «Azioni» (EX-AZI, decisione I2), tutto nel
 * tablet: il video passa da una tela di 640 px e si registra di nuovo in WebM, muto, per al
 * massimo 8 secondi. Vale sia per la fotocamera sia per un video della galleria.
 */
import {
  BITRATE_VIDEO,
  DURATA_MASSIMA_S,
  dimensioniVideo,
  durataDaTenere,
  FPS_VIDEO,
  scegliFormato,
} from './formato';

export interface RegistrazioneVideo {
  /** Il video finito; rifiutata con `AbortError` se annullata. */
  fine: Promise<Blob>;
  /** Ferma prima degli 8 secondi e tiene quanto registrato. */
  ferma: () => void;
  /** Ferma e butta via. */
  annulla: () => void;
}

export class VideoNonSupportato extends Error {
  constructor() {
    super('Registrazione video non supportata');
  }
}

/** Registra quello che `sorgente` sta mostrando, per `durataS` secondi al massimo. */
export function registraDaVideo(
  sorgente: HTMLVideoElement,
  durataS: number = DURATA_MASSIMA_S,
): RegistrazioneVideo {
  const mime =
    typeof MediaRecorder === 'undefined'
      ? undefined
      : scegliFormato((m) => MediaRecorder.isTypeSupported(m));
  const tela = document.createElement('canvas');
  const contesto = tela.getContext('2d');
  if (!mime || !contesto || typeof tela.captureStream !== 'function') {
    return {
      fine: Promise.reject(new VideoNonSupportato()),
      ferma: () => {},
      annulla: () => {},
    };
  }
  const { larghezza, altezza } = dimensioniVideo(sorgente.videoWidth, sorgente.videoHeight);
  tela.width = larghezza;
  tela.height = altezza;

  let attivo = true;
  let annullato = false;
  const disegna = () => {
    if (!attivo) return;
    contesto.drawImage(sorgente, 0, 0, larghezza, altezza);
    requestAnimationFrame(disegna);
  };
  disegna();

  const flusso = tela.captureStream(FPS_VIDEO);
  const registratore = new MediaRecorder(flusso, {
    mimeType: mime,
    videoBitsPerSecond: BITRATE_VIDEO,
  });
  const pezzi: Blob[] = [];
  registratore.ondataavailable = (e) => {
    if (e.data.size > 0) pezzi.push(e.data);
  };

  const ferma = () => {
    if (registratore.state !== 'inactive') registratore.stop();
  };
  const fine = new Promise<Blob>((risolvi, rifiuta) => {
    registratore.onstop = () => {
      attivo = false;
      clearTimeout(timer);
      sorgente.removeEventListener('ended', ferma);
      for (const traccia of flusso.getTracks()) traccia.stop();
      if (annullato) rifiuta(new DOMException('Annullata', 'AbortError'));
      else risolvi(new Blob(pezzi, { type: mime.split(';')[0] ?? 'video/webm' }));
    };
  });
  sorgente.addEventListener('ended', ferma);
  const timer = setTimeout(ferma, durataS * 1000);
  registratore.start(250);

  return {
    fine,
    ferma,
    annulla: () => {
      annullato = true;
      ferma();
    },
  };
}

/** Ricomprime un video scelto dalla galleria: i primi 8 secondi, a 640 px, senza audio. */
export async function ricomprimiVideo(file: Blob): Promise<Blob> {
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    await new Promise<void>((risolvi, rifiuta) => {
      video.onloadeddata = () => risolvi();
      video.onerror = () => rifiuta(new Error('Video illeggibile'));
    });
    await video.play();
    return await registraDaVideo(video, durataDaTenere(video.duration)).fine;
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

/** Apre la fotocamera posteriore, senza microfono: il video per la paziente è muto (I2). */
export function apriFotocamera(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
}
