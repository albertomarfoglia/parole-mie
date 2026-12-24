/**
 * Interfaccia del riconoscimento vocale (SPEC §10, §14): l'app parla solo con questa, così
 * Vosk si può sostituire (per esempio con Whisper) senza toccare gli esercizi.
 */
import type { RisultatoAsr } from '../domain/asr';

export interface Ascolto {
  /** Smette di ascoltare per questa parola. */
  ferma(): void;
}

export interface Riconoscitore {
  /**
   * Ascolta il microfono con la grammatica della parola attesa (ASR-2) e chiama `sentito`
   * a ogni frase finita. Mentre l'app parla il microfono non conta (decisione J3).
   */
  ascolta(testoAtteso: string, sentito: (r: RisultatoAsr) => void): Promise<Ascolto>;
}
