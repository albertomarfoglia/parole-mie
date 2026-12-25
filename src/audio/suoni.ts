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

function nota(
  c: AudioContext,
  frequenza: number,
  inizio: number,
  durata: number,
  forma: OscillatorType = 'sine',
  picco = 0.12,
): void {
  const osc = c.createOscillator();
  const volume = c.createGain();
  osc.type = forma;
  osc.frequency.value = frequenza;
  const t = c.currentTime + inizio;
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(picco, t + 0.03);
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

/** Volume del rumore di fondo: appena udibile, sotto la voce. */
export const VOLUME_RUMORE = 0.035;

/**
 * Rumore di fondo leggero per il livello 3 di «Ascolta e fermati» (COG-ASF, decisione I5):
 * rumore «marrone», più cupo e meno fastidioso del bianco, con entrata e uscita dolci.
 * Restituisce la funzione che lo spegne.
 */
export function avviaRumore(): () => void {
  const c = ctx();
  if (!c) return () => {};
  const secondi = 2;
  const buffer = c.createBuffer(1, c.sampleRate * secondi, c.sampleRate);
  const dati = buffer.getChannelData(0);
  let ultimo = 0;
  for (let i = 0; i < dati.length; i++) {
    ultimo = (ultimo + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    dati[i] = ultimo * 3.5;
  }
  const sorgente = c.createBufferSource();
  sorgente.buffer = buffer;
  sorgente.loop = true;
  const volume = c.createGain();
  volume.gain.setValueAtTime(0, c.currentTime);
  volume.gain.linearRampToValueAtTime(VOLUME_RUMORE, c.currentTime + 1);
  sorgente.connect(volume).connect(c.destination);
  sorgente.start();
  return () => {
    const t = c.currentTime;
    volume.gain.cancelScheduledValues(t);
    volume.gain.setValueAtTime(volume.gain.value, t);
    volume.gain.linearRampToValueAtTime(0, t + 0.5);
    sorgente.stop(t + 0.6);
  };
}

/** Note del canto: un'ottava sopra il Do centrale, dove l'altoparlante di un tablet suona bene. */
export const NOTA_ALTA_HZ = 659.25;
export const NOTA_BASSA_HZ = 523.25;

/**
 * «Ritmo e melodia» (EX-RIT, decisione J7): una sillaba cantata su due note morbide,
 * alta (Mi) sull'accento e bassa (Do) sulle altre. È il contenuto dell'esercizio, non un
 * feedback: si sente anche con i suoni spenti. Onda triangolare con un'armonica: un tono puro
 * sotto i 400 Hz, sull'altoparlante piccolo di un tablet, quasi non si sente.
 */
export function notaCanto(alta: boolean, durataSecondi = 0.9, sottoLaVoce = false): void {
  const c = ctx();
  if (!c) return;
  const f = alta ? NOTA_ALTA_HZ : NOTA_BASSA_HZ;
  // Sotto la voce di una sillaba registrata la nota resta, più piana, per dare la melodia.
  const volume = sottoLaVoce ? 0.4 : 1;
  nota(c, f, 0, durataSecondi, 'triangle', 0.3 * volume);
  nota(c, f * 2, 0, durataSecondi * 0.8, 'sine', 0.06 * volume);
}

/**
 * Tocco sul tamburo: un colpo che scende di tono, più un breve fruscio come la pelle battuta.
 * Il fruscio sta fra 1 e 3 kHz, così il colpo si sente anche dove i bassi non arrivano.
 */
export function battitoTamburo(): void {
  const c = ctx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const corpo = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(140, t + 0.18);
  corpo.gain.setValueAtTime(0.5, t);
  corpo.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  osc.connect(corpo).connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.3);

  const durata = 0.05;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * durata), c.sampleRate);
  const dati = buffer.getChannelData(0);
  for (let i = 0; i < dati.length; i++) dati[i] = Math.random() * 2 - 1;
  const fruscio = c.createBufferSource();
  fruscio.buffer = buffer;
  const filtro = c.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 2000;
  const volume = c.createGain();
  volume.gain.setValueAtTime(0.25, t);
  volume.gain.exponentialRampToValueAtTime(0.001, t + durata);
  fruscio.connect(filtro).connect(volume).connect(c.destination);
  fruscio.start(t);
}
