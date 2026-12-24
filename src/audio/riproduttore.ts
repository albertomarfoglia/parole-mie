/**
 * Riproduce un audio alla volta: un nuovo audio ferma quello in corso, così le voci
 * (etichette, aiuti, complimenti) non si sovrappongono mai.
 */
let attuale: { audio: HTMLAudioElement; url?: string; fine: (finito: boolean) => void } | undefined;

export function fermaRiproduzione(): void {
  if (!attuale) return;
  attuale.audio.pause();
  if (attuale.url) URL.revokeObjectURL(attuale.url);
  attuale.fine(false);
  attuale = undefined;
}

/**
 * Riproduce un Blob (voce registrata) o un URL (etichetta inclusa nell'app).
 * Si risolve sempre: con `true` se l'audio è arrivato alla fine (o non è potuto partire),
 * con `false` se un altro audio o `fermaRiproduzione` l'ha interrotto. Le sequenze
 * automatiche (parola → complimento) si fermano quando l'audio è stato interrotto:
 * così un tocco su «Ascolta» non viene coperto dal passo successivo.
 */
export function riproduci(
  sorgente: Blob | string,
  /** Secondi già ascoltati, a ogni fotogramma (per «Leggi insieme», SCR-2). */
  avanzamento?: (secondi: number) => void,
): Promise<boolean> {
  fermaRiproduzione();
  return new Promise((risolvi) => {
    const url = typeof sorgente === 'string' ? undefined : URL.createObjectURL(sorgente);
    const audio = new Audio(url ?? (sorgente as string));
    const voce = { audio, ...(url ? { url } : {}), fine: risolvi };
    attuale = voce;
    const chiudi = (): void => {
      if (attuale !== voce) return;
      if (url) URL.revokeObjectURL(url);
      attuale = undefined;
      risolvi(true);
    };
    audio.onended = chiudi;
    audio.onerror = chiudi;
    audio.play().catch(chiudi);
    if (avanzamento && typeof requestAnimationFrame === 'function') {
      const segui = (): void => {
        if (attuale !== voce) return;
        avanzamento(audio.currentTime);
        requestAnimationFrame(segui);
      };
      requestAnimationFrame(segui);
    }
  });
}
