/**
 * File delle parole di prova, inclusi nel bundle con gli import di Vite: nessun `fetch`
 * (PRIV-1) e tutto nella cache offline. Questo modulo si carica solo quando il caregiver
 * preme «Carica parole di prova» (import dinamico), così non pesa sull'avvio (PERF-2).
 */
import type { ParolaDemo } from './parole';

const svg = import.meta.glob<string>('./immagini/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const audio = import.meta.glob<string>('./audio/*.opus', {
  query: '?inline',
  import: 'default',
  eager: true,
});

function daDataUrl(dataUrl: string, mime: string): Blob {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binario = atob(base64);
  const byte = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) byte[i] = binario.charCodeAt(i);
  return new Blob([byte], { type: mime });
}

export function svgDi(p: ParolaDemo): string {
  const testo = svg[`./immagini/${p.openmoji}.svg`];
  if (!testo) throw new Error(`Immagine mancante: ${p.openmoji}`);
  return testo;
}

export function audioDi(p: ParolaDemo, quale: 'parola' | 'sillaba'): Blob {
  const url = audio[`./audio/${p.chiave}-${quale}.opus`];
  if (!url) throw new Error(`Audio mancante: ${p.chiave}-${quale}`);
  return daDataUrl(url, 'audio/ogg; codecs=opus');
}
