/** Riproduce un audio alla volta: un nuovo audio ferma quello in corso. */
let attuale: { audio: HTMLAudioElement; url: string; fine: () => void } | undefined;

export function fermaRiproduzione(): void {
  if (!attuale) return;
  attuale.audio.pause();
  URL.revokeObjectURL(attuale.url);
  attuale.fine();
  attuale = undefined;
}

/** Si risolve alla fine dell'audio, anche se non parte o viene interrotto. */
export function riproduci(blob: Blob): Promise<void> {
  fermaRiproduzione();
  return new Promise((risolvi) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    const voce = { audio, url, fine: risolvi };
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
