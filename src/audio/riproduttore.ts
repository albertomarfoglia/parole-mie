/**
 * Riproduce un audio alla volta: un nuovo audio ferma quello in corso, così le voci
 * (etichette, aiuti, complimenti) non si sovrappongono mai.
 */
let attuale: { audio: HTMLAudioElement; url?: string; fine: () => void } | undefined;

export function fermaRiproduzione(): void {
  if (!attuale) return;
  attuale.audio.pause();
  if (attuale.url) URL.revokeObjectURL(attuale.url);
  attuale.fine();
  attuale = undefined;
}

/**
 * Riproduce un Blob (voce registrata) o un URL (etichetta inclusa nell'app).
 * Si risolve alla fine dell'audio, anche se non parte o viene interrotto.
 */
export function riproduci(sorgente: Blob | string): Promise<void> {
  fermaRiproduzione();
  return new Promise((risolvi) => {
    const url = typeof sorgente === 'string' ? undefined : URL.createObjectURL(sorgente);
    const audio = new Audio(url ?? (sorgente as string));
    const voce = { audio, ...(url ? { url } : {}), fine: risolvi };
    attuale = voce;
    const chiudi = (): void => {
      if (attuale === voce) fermaRiproduzione();
      else risolvi();
    };
    audio.onended = chiudi;
    audio.onerror = chiudi;
    audio.play().catch(chiudi);
  });
}
