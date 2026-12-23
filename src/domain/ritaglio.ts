/**
 * Ritaglio quadrato delle foto (CARE-2) e dimensione di uscita (PERF-3: lato 1024 px).
 * Le coordinate sono in pixel dell'immagine originale.
 */

export interface Ritaglio {
  x: number;
  y: number;
  lato: number;
}

export const LATO_USCITA = 1024;
export const ZOOM_MASSIMO = 4;

const tra = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max);

/** Quadrato più grande possibile, al centro. */
export function ritaglioIniziale(larghezza: number, altezza: number): Ritaglio {
  const lato = Math.min(larghezza, altezza);
  return { x: (larghezza - lato) / 2, y: (altezza - lato) / 2, lato };
}

/** Tiene il quadrato dentro l'immagine e lo zoom tra 1 e `ZOOM_MASSIMO`. */
export function limita(r: Ritaglio, larghezza: number, altezza: number): Ritaglio {
  const massimo = Math.min(larghezza, altezza);
  const lato = tra(r.lato, massimo / ZOOM_MASSIMO, massimo);
  return { lato, x: tra(r.x, 0, larghezza - lato), y: tra(r.y, 0, altezza - lato) };
}

export function zoomDi(r: Ritaglio, larghezza: number, altezza: number): number {
  return Math.min(larghezza, altezza) / r.lato;
}

/** Cambia lo zoom tenendo fermo il centro del quadrato. */
export function conZoom(r: Ritaglio, larghezza: number, altezza: number, zoom: number): Ritaglio {
  const lato = Math.min(larghezza, altezza) / tra(zoom, 1, ZOOM_MASSIMO);
  const cx = r.x + r.lato / 2;
  const cy = r.y + r.lato / 2;
  return limita({ lato, x: cx - lato / 2, y: cy - lato / 2 }, larghezza, altezza);
}

/**
 * Trascinamento nell'anteprima: la foto segue il dito, quindi il quadrato va al contrario.
 * `dx`, `dy` e `latoAnteprima` sono in pixel dello schermo.
 */
export function trascinato(
  r: Ritaglio,
  larghezza: number,
  altezza: number,
  dx: number,
  dy: number,
  latoAnteprima: number,
): Ritaglio {
  const scala = r.lato / latoAnteprima;
  return limita({ ...r, x: r.x - dx * scala, y: r.y - dy * scala }, larghezza, altezza);
}

/** Lato della foto salvata: 1024 px, senza ingrandire foto più piccole. */
export function latoDiUscita(r: Ritaglio): number {
  return Math.max(1, Math.min(LATO_USCITA, Math.round(r.lato)));
}
