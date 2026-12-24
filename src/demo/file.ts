/**
 * File delle parole di prova, inclusi nel bundle con gli import di Vite: nessun `fetch`
 * (PRIV-1) e tutto nella cache offline. Ogni immagine e ogni audio è un piccolo pezzo a sé,
 * caricato solo quando il caregiver preme «Carica parole di prova»: non pesa sull'avvio
 * (PERF-2), e nessun file supera il limite della cache offline anche con molte parole.
 */
import type { ParolaDemo } from './parole';

const svg = import.meta.glob<string>('./immagini/*.svg', {
  query: '?raw',
  import: 'default',
});

const audio = import.meta.glob<string>('./audio/*.opus', {
  query: '?inline',
  import: 'default',
});

function daDataUrl(dataUrl: string, mime: string): Blob {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binario = atob(base64);
  const byte = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) byte[i] = binario.charCodeAt(i);
  return new Blob([byte], { type: mime });
}

export async function svgDi(p: Pick<ParolaDemo, 'openmoji'>): Promise<string> {
  const carica = svg[`./immagini/${p.openmoji}.svg`];
  if (!carica) throw new Error(`Immagine mancante: ${p.openmoji}`);
  return carica();
}

/**
 * Audio di prova con la sua chiave: un passo di una sequenza (`chiaveAudioPasso`), una frase
 * (`chiaveAudioFrase`) o una battuta di un dialogo (`chiaveAudioBattuta`).
 */
export async function audioDiPasso(chiave: string): Promise<Blob> {
  const carica = audio[`./audio/${chiave}.opus`];
  if (!carica) throw new Error(`Audio mancante: ${chiave}`);
  return daDataUrl(await carica(), 'audio/ogg; codecs=opus');
}

export async function audioDi(p: ParolaDemo, quale: 'parola' | 'sillaba'): Promise<Blob> {
  const carica = audio[`./audio/${p.chiave}-${quale}.opus`];
  if (!carica) throw new Error(`Audio mancante: ${p.chiave}-${quale}`);
  return daDataUrl(await carica(), 'audio/ogg; codecs=opus');
}
