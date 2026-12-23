/**
 * Suoni morbidi del feedback (FB-3), sintetizzati con Web Audio: nessun file, nessuna licenza.
 * Note di una scala maggiore, volume basso, attacco e rilascio dolci: mai un suono di errore.
 */
let contesto: AudioContext | undefined;

function ctx(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined;
  contesto ??= new AudioContext();
  if (contesto.state === 'suspended') void contesto.resume();
  return contesto;
}

function nota(c: AudioContext, frequenza: number, inizio: number, durata: number): void {
  const osc = c.createOscillator();
  const volume = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequenza;
  const t = c.currentTime + inizio;
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(0.12, t + 0.03);
  volume.gain.exponentialRampToValueAtTime(0.001, t + durata);
  osc.connect(volume).connect(c.destination);
  osc.start(t);
  osc.stop(t + durata + 0.05);
}

/** Feedback piccolo: due note ascendenti (Do–Mi). */
export function suonoMorbido(): void {
  const c = ctx();
  if (!c) return;
  nota(c, 523.25, 0, 0.35);
  nota(c, 659.25, 0.12, 0.45);
}

/** Feedback medio e grande: arpeggio Do–Mi–Sol–Do. */
export function suonoFesta(): void {
  const c = ctx();
  if (!c) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(c, f, i * 0.11, 0.5));
}
