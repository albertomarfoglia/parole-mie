/**
 * Formato dei video di «Azioni» (EX-AZI, decisione I2): al massimo 8 secondi, lato lungo di
 * 640 px, circa 1 MB. Solo calcoli, senza il browser: sono testati a parte.
 */

/** Durata massima di un video, in secondi. */
export const DURATA_MASSIMA_S = 8;
/** Lato lungo del video ricompresso, in pixel. */
export const LATO_VIDEO = 640;
/** Bit al secondo: 8 s a 900 kbit/s ≈ 0,9 MB, senza audio. */
export const BITRATE_VIDEO = 900_000;
/** Fotogrammi al secondo della ricompressione. */
export const FPS_VIDEO = 30;

/** Formati in ordine di preferenza; Chrome su Android registra in WebM. */
export const FORMATI_VIDEO = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
  'video/mp4',
] as const;

/** Il primo formato che il registratore del browser sa scrivere. */
export function scegliFormato(supportato: (mime: string) => boolean): string | undefined {
  return FORMATI_VIDEO.find((m) => supportato(m));
}

/**
 * Dimensioni ridotte con il lato lungo a `lato` px, proporzioni intatte, numeri pari (i
 * codificatori video li preferiscono). Un video già piccolo non si ingrandisce.
 */
export function dimensioniVideo(
  larghezza: number,
  altezza: number,
  lato = LATO_VIDEO,
): { larghezza: number; altezza: number } {
  if (larghezza <= 0 || altezza <= 0)
    return { larghezza: lato, altezza: Math.round((lato * 3) / 4) };
  const scala = Math.min(1, lato / Math.max(larghezza, altezza));
  const pari = (n: number) => Math.max(2, Math.round((n * scala) / 2) * 2);
  return { larghezza: pari(larghezza), altezza: pari(altezza) };
}

/** Secondi da registrare di un video lungo `durata` s: al massimo 8 (I2). */
export function durataDaTenere(durata: number): number {
  return Number.isFinite(durata) && durata > 0
    ? Math.min(durata, DURATA_MASSIMA_S)
    : DURATA_MASSIMA_S;
}
