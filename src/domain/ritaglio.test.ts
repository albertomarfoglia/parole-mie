import { describe, expect, it } from 'vitest';
import { conZoom, latoDiUscita, limita, ritaglioIniziale, trascinato, zoomDi } from './ritaglio';

describe('ritaglio quadrato (CARE-2, PERF-3)', () => {
  it('parte dal quadrato più grande, al centro', () => {
    expect(ritaglioIniziale(4000, 3000)).toEqual({ x: 500, y: 0, lato: 3000 });
    expect(ritaglioIniziale(1080, 1920)).toEqual({ x: 0, y: 420, lato: 1080 });
  });

  it('ingrandisce tenendo fermo il centro', () => {
    const r = conZoom(ritaglioIniziale(4000, 3000), 4000, 3000, 2);
    expect(r).toEqual({ x: 1250, y: 750, lato: 1500 });
    expect(zoomDi(r, 4000, 3000)).toBe(2);
  });

  it('limita lo zoom tra 1 e 4', () => {
    expect(conZoom(ritaglioIniziale(4000, 3000), 4000, 3000, 10).lato).toBe(750);
    expect(conZoom(ritaglioIniziale(4000, 3000), 4000, 3000, 0.2).lato).toBe(3000);
  });

  it('il trascinamento sposta la foto con il dito', () => {
    const r = conZoom(ritaglioIniziale(4000, 3000), 4000, 3000, 2); // lato 1500
    // Anteprima di 300 px: 1 px dello schermo = 5 px della foto.
    const spostato = trascinato(r, 4000, 3000, 20, -10, 300);
    expect(spostato).toEqual({ x: 1150, y: 800, lato: 1500 });
  });

  it('non esce dai bordi della foto', () => {
    const r = ritaglioIniziale(4000, 3000);
    expect(trascinato(r, 4000, 3000, 10_000, 10_000, 300)).toEqual({ x: 0, y: 0, lato: 3000 });
    expect(limita({ x: -50, y: 9000, lato: 5000 }, 4000, 3000)).toEqual({ x: 0, y: 0, lato: 3000 });
  });

  it('salva a 1024 px, senza ingrandire le foto piccole', () => {
    expect(latoDiUscita({ x: 0, y: 0, lato: 3000 })).toBe(1024);
    expect(latoDiUscita({ x: 0, y: 0, lato: 640.4 })).toBe(640);
  });
});
