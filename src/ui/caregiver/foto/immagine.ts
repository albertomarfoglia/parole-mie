/** Foto dal tablet: apertura con l'orientamento giusto e salvataggio del ritaglio in WebP (PERF-3). */
import { latoDiUscita, type Ritaglio } from '../../../domain/ritaglio';
import { dimensioniRidotte } from '../../../domain/sorprese';

export const QUALITA_WEBP = 0.85;

/** Applica l'orientamento registrato dalla fotocamera (EXIF). */
export function apriImmagine(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: 'from-image' });
}

export function disegna(
  canvas: HTMLCanvasElement,
  immagine: CanvasImageSource,
  r: Ritaglio,
  lato: number,
): void {
  canvas.width = lato;
  canvas.height = lato;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(immagine, r.x, r.y, r.lato, r.lato, 0, 0, lato, lato);
}

/** Ritaglio quadrato, al massimo 1024 × 1024, in WebP. */
export function esportaRitaglio(immagine: CanvasImageSource, r: Ritaglio): Promise<Blob> {
  const canvas = document.createElement('canvas');
  disegna(canvas, immagine, r, latoDiUscita(r));
  return new Promise((risolvi, rifiuta) => {
    canvas.toBlob(
      (blob) => (blob ? risolvi(blob) : rifiuta(new Error('Conversione della foto non riuscita'))),
      'image/webp',
      QUALITA_WEBP,
    );
  });
}

/** Foto intera, senza ritaglio, con il lato lungo al massimo `LATO_FOTO_SORPRESA`, in WebP (FB-7). */
export function esportaRidotta(immagine: ImageBitmap): Promise<Blob> {
  const { larghezza, altezza } = dimensioniRidotte(immagine.width, immagine.height);
  const canvas = document.createElement('canvas');
  canvas.width = larghezza;
  canvas.height = altezza;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(immagine, 0, 0, larghezza, altezza);
  }
  return new Promise((risolvi, rifiuta) => {
    canvas.toBlob(
      (blob) => (blob ? risolvi(blob) : rifiuta(new Error('Conversione della foto non riuscita'))),
      'image/webp',
      QUALITA_WEBP,
    );
  });
}
