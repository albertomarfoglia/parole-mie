/**
 * Prepara i file di una parola o di una sequenza di prova nel browser: l'SVG di OpenMoji diventa un WebP
 * quadrato di 1024 px su fondo bianco, come le foto del caregiver (PERF-3).
 */
import type { FileDemo, FileDialogoDemo, FileSequenzaDemo } from '../data/repository/demo';
import { chiaveAudioBattuta, chiaveAudioFrase, type DialogoDemo, type FraseDemo } from './frasi';
import { chiaveAudioSillaba, type ParolaDemo } from './parole';
import { chiaveAudioPasso, type SequenzaDemo } from './sequenze';

const LATO = 1024;
/** Margine intorno al disegno, in proporzione al lato. */
const MARGINE = 0.12;

async function svgInWebp(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(LATO, LATO);
    img.src = url;
    await img.decode();
    const tela = document.createElement('canvas');
    tela.width = LATO;
    tela.height = LATO;
    const ctx = tela.getContext('2d');
    if (!ctx) throw new Error('Canvas non disponibile');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LATO, LATO);
    const m = LATO * MARGINE;
    ctx.drawImage(img, m, m, LATO - 2 * m, LATO - 2 * m);
    return await new Promise<Blob>((risolvi, rifiuta) =>
      tela.toBlob((b) => (b ? risolvi(b) : rifiuta(new Error('WebP'))), 'image/webp', 0.9),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function fileSequenzaNelBrowser(s: SequenzaDemo): Promise<FileSequenzaDemo> {
  const { audioDiPasso, svgDi } = await import('./file');
  return Promise.all(
    s.passi.map(async (p, i) => ({
      immagine: await svgInWebp(await svgDi(p)),
      audio: await audioDiPasso(chiaveAudioPasso(s.chiave, i)),
    })),
  );
}

export async function audioFraseNelBrowser(f: FraseDemo): Promise<Blob> {
  const { audioDiPasso } = await import('./file');
  return audioDiPasso(chiaveAudioFrase(f.chiave));
}

export async function fileDialogoNelBrowser(d: DialogoDemo): Promise<FileDialogoDemo> {
  const { audioDiPasso, svgDi } = await import('./file');
  return {
    immagine: await svgInWebp(await svgDi(d)),
    battute: await Promise.all(
      d.battute.map((_b, i) => audioDiPasso(chiaveAudioBattuta(d.chiave, i))),
    ),
  };
}

export async function fileDemoNelBrowser(p: ParolaDemo): Promise<FileDemo> {
  const { audioDi, audioDiPasso, svgDi } = await import('./file');
  return {
    immagine: await svgInWebp(await svgDi(p)),
    parola: await audioDi(p, 'parola'),
    sillaba: await audioDi(p, 'sillaba'),
    altreSillabe: await Promise.all(
      p.sillabe.slice(1).map((s) => audioDiPasso(chiaveAudioSillaba(s))),
    ),
  };
}
