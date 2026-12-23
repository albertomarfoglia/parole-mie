/**
 * Coriandoli della festa (FB-3) con canvas-confetti: solo colori del tema, mai rosso.
 * Se il tablet chiede meno animazioni (`prefers-reduced-motion`) non partono.
 */
import confetti from 'canvas-confetti';
import { colori } from '../theme';

const COLORI = [colori.primario, colori.aiuto, colori.ascolto, colori.cognitivo];

export function coriandoli(livello: 'medio' | 'grande'): void {
  const base = { colors: COLORI, disableForReducedMotion: true, ticks: 220 };
  if (livello === 'medio') {
    void confetti({ ...base, particleCount: 80, spread: 70, origin: { y: 0.6 } });
    return;
  }
  void confetti({ ...base, particleCount: 160, spread: 100, origin: { y: 0.6 } });
  setTimeout(() => {
    void confetti({ ...base, particleCount: 120, angle: 60, spread: 70, origin: { x: 0, y: 0.7 } });
    void confetti({
      ...base,
      particleCount: 120,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.7 },
    });
  }, 500);
}
