/**
 * Token del tema: colori di CLAUDE.md, tinte derivate e misure minime A11Y.
 * Sono l'unica fonte dei valori: `applyTheme()` li scrive come variabili CSS su :root.
 *
 * Contrasto (A11Y-4, decisione D1): ≥ 4,5:1 per il testo (tutto ≥ 24 px, "testo grande" WCAG AAA),
 * ≥ 3:1 per le icone. Le coppie sono verificate da `theme.test.ts`.
 * Nessun rosso (FB, §8): verificato da `theme.test.ts`.
 */
export const colori = {
  /** Verde-acqua: successo e azioni principali. */
  primario: '#0F7C6E',
  primarioInchiostro: '#0B5A50',
  primarioTinta: '#E6F2F0',
  /** Arancio: aiuti e stelle. Come sfondo solo con testo scuro, mai bianco. */
  aiuto: '#E8901F',
  /** Arancio scuro per icone su bianco: l'arancio pieno su bianco arriva solo a 2,5:1. */
  aiutoIcona: '#B86E12',
  aiutoInchiostro: '#7A4A0C',
  aiutoTinta: '#FFF3E3',
  /** Blu: ascolto. */
  ascolto: '#3E7BC4',
  /** Blu un po' più scuro per i pulsanti con testo bianco (D1). */
  ascoltoForte: '#356BAD',
  ascoltoInchiostro: '#1E4A80',
  ascoltoTinta: '#E8F0FA',
  /** Viola: modulo cognitivo (COG-6). */
  cognitivo: '#7A4FB0',
  cognitivoInchiostro: '#5A3590',
  cognitivoTinta: '#F3EDFA',
  sfondo: '#F3F5F7',
  superficie: '#FFFFFF',
  testo: '#1B2430',
  testoSecondario: '#4A5565',
  suColore: '#FFFFFF',
  bordo: '#C9D1DA',
  traccia: '#E2E7EC',
} as const;

export type Colore = keyof typeof colori;

export const misure = {
  /** A11Y-2: bersagli tattili. */
  bersaglioMin: '72px',
  /** A11Y-2: spaziatura tra bersagli. */
  spazioMin: '24px',
  /** A11Y-3: etichette. */
  testoEtichetta: '28px',
  /** A11Y-3: parola target. */
  testoParola: '48px',
  raggio: '24px',
  raggioPiccolo: '16px',
} as const;

export const font = {
  famiglia:
    "'Atkinson Hyperlegible', system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
} as const;

/** Coppie testo/sfondo usate dall'interfaccia: devono arrivare a 4,5:1. */
export const coppieTesto: readonly (readonly [Colore, Colore])[] = [
  ['testo', 'sfondo'],
  ['testo', 'superficie'],
  ['testoSecondario', 'sfondo'],
  ['testoSecondario', 'superficie'],
  ['suColore', 'primario'],
  ['suColore', 'ascoltoForte'],
  ['suColore', 'cognitivo'],
  ['testo', 'aiuto'],
  ['testo', 'primarioTinta'],
  ['testo', 'aiutoTinta'],
  ['primarioInchiostro', 'primarioTinta'],
  ['aiutoInchiostro', 'aiutoTinta'],
  ['ascoltoInchiostro', 'ascoltoTinta'],
  ['cognitivoInchiostro', 'cognitivoTinta'],
];

/** Coppie icona/sfondo: devono arrivare a 3:1. */
export const coppieIcona: readonly (readonly [Colore, Colore])[] = [
  ['primario', 'superficie'],
  ['primario', 'sfondo'],
  ['aiutoIcona', 'superficie'],
  ['ascolto', 'superficie'],
  ['cognitivo', 'superficie'],
  // EX-5: la persona bianca sul tondo arancio del segno delle azioni.
  ['suColore', 'aiutoIcona'],
];

const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Variabili CSS: `--colore-primario`, `--misura-bersaglio-min`, `--font-famiglia`, … */
export function variabiliCss(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(colori)) out[`--colore-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(misure)) out[`--misura-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(font)) out[`--font-${kebab(k)}`] = v;
  return out;
}

export function applyTheme(radice: HTMLElement = document.documentElement): void {
  for (const [nome, valore] of Object.entries(variabiliCss()))
    radice.style.setProperty(nome, valore);
}

/** Luminanza relativa WCAG 2.x di un colore `#RRGGBB`. */
export function luminanza(hex: string): number {
  const canali = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canali.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrasto(a: string, b: string): number {
  const [chiaro, scuro] = [luminanza(a), luminanza(b)].sort((x, y) => y - x) as [number, number];
  return (chiaro + 0.05) / (scuro + 0.05);
}

/** Tonalità HSL in gradi (0–360) e saturazione (0–1) di un colore `#RRGGBB`. */
export function tonalita(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/** Rosso o rosa acceso: tonalità tra 330° e 20° e colore non grigio. */
export function eRosso(hex: string): boolean {
  const { h, s } = tonalita(hex);
  return s > 0.25 && (h >= 330 || h <= 20);
}
