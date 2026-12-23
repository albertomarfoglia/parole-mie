/**
 * Sillabazione italiana (SYL-1): una proposta che il caregiver può correggere.
 *
 * Regole (grammatica italiana):
 * - una consonante tra due vocali va con la vocale che segue: ca-sa;
 * - le doppie si dividono, anche «cq»: caf-fè, ac-qua;
 * - vanno con la sillaba che segue: consonante + l/r (ca-pra), «s» + consonanti (pa-sta),
 *   i gruppi gn, gl, ch, gh, sc (ba-gno, fi-glio, pe-sce);
 * - gli altri gruppi si dividono: al-to, cam-po, rit-mo, at-le-ta;
 * - dittonghi e trittonghi restano uniti: pia-no, buo-no, miei; la «i» tra due vocali
 *   apre una nuova sillaba: a-iuo-la, no-ia;
 * - iato tra due vocali forti (a, e, o) e con ì/ù accentate: pa-e-se, pa-ù-ra.
 *
 * Limite: senza dizionario non si sa dove cade l'accento quando non è scritto
 * (far-ma-ci-a, pa-u-ra). Un breve elenco di eccezioni copre le parole più comuni;
 * per il resto c'è la correzione del caregiver.
 */

const FORTI = new Set([...'aeoàèéòóâêô']);
const DEBOLI = new Set([...'iuy']);
const DEBOLI_ACCENTATE = new Set([...'ìíîùúû']);

const eVocale = (c: string): boolean => FORTI.has(c) || DEBOLI.has(c) || DEBOLI_ACCENTATE.has(c);
const eLettera = (c: string): boolean => /\p{L}/u.test(c);

/** Gruppi di due consonanti che possono aprire una sillaba. */
const GRUPPI_INIZIALI = new Set([
  'bl',
  'cl',
  'fl',
  'gl',
  'pl',
  'br',
  'cr',
  'dr',
  'fr',
  'gr',
  'pr',
  'tr',
  'vr',
  'ch',
  'gh',
  'gn',
]);

/** Parole con iato non segnato dall'accento; le sillabe sono in minuscolo. */
const ECCEZIONI: Readonly<Record<string, readonly string[]>> = {
  mio: ['mi', 'o'],
  mia: ['mi', 'a'],
  mie: ['mi', 'e'],
  tuo: ['tu', 'o'],
  tua: ['tu', 'a'],
  tue: ['tu', 'e'],
  suo: ['su', 'o'],
  sua: ['su', 'a'],
  sue: ['su', 'e'],
  zio: ['zi', 'o'],
  zia: ['zi', 'a'],
  zii: ['zi', 'i'],
  zie: ['zi', 'e'],
  dio: ['di', 'o'],
  via: ['vi', 'a'],
  vie: ['vi', 'e'],
  spia: ['spi', 'a'],
  paura: ['pa', 'u', 'ra'],
  farmacia: ['far', 'ma', 'ci', 'a'],
  polizia: ['po', 'li', 'zi', 'a'],
  maria: ['ma', 'ri', 'a'],
  lucia: ['lu', 'ci', 'a'],
  sofia: ['so', 'fi', 'a'],
  mattia: ['mat', 'ti', 'a'],
  luigi: ['lu', 'i', 'gi'],
};

/** Un gruppo di consonanti (minuscole) può aprire una sillaba? */
function attaccoValido(gruppo: string): boolean {
  if (gruppo.length <= 1) return true;
  if (gruppo.startsWith('s')) {
    const resto = gruppo.slice(1);
    return !resto.startsWith('s') && attaccoValido(resto);
  }
  return GRUPPI_INIZIALI.has(gruppo);
}

/** Va diviso tra la vocale `a` e la vocale `b`? `dopo` è la lettera che segue `b`. */
function iato(a: string, b: string, dopo: string | undefined): boolean {
  if (FORTI.has(a) && FORTI.has(b)) return true;
  if (DEBOLI_ACCENTATE.has(a)) return true;
  if (FORTI.has(a) && DEBOLI_ACCENTATE.has(b)) return true;
  // «i» tra due vocali apre una nuova sillaba: a-iuo-la, no-ia, feb-bra-io.
  return b === 'i' && dopo !== undefined && eVocale(dopo);
}

/** Dove dividere un gruppo di consonanti tra due vocali: indice del primo carattere della sillaba nuova. */
function puntoDiDivisione(gruppo: string): number {
  let minimo = 0;
  for (let i = 0; i + 1 < gruppo.length; i++) {
    const [x, y] = [gruppo[i], gruppo[i + 1]];
    if (x === y || (x === 'c' && y === 'q')) minimo = i + 1;
  }
  for (let p = minimo; p < gruppo.length; p++) {
    if (attaccoValido(gruppo.slice(p))) return p;
  }
  return Math.max(gruppo.length - 1, 0);
}

/** Sillabe di una singola parola (senza spazi). */
function sillabaParola(parola: string): string[] {
  const caratteri = Array.from(parola);
  const minuscole = caratteri.map((c) => c.toLowerCase());
  // Posizioni delle lettere: apostrofi e altri segni restano attaccati ma non contano.
  const lettere = minuscole.flatMap((c, i) => (eLettera(c) ? [i] : []));
  const testo = lettere.map((i) => minuscole[i] ?? '').join('');
  if (lettere.length === 0) return [parola];

  // Inizio di ogni sillaba, come indice in `lettere`.
  let inizi: number[];
  const eccezione = ECCEZIONI[testo];
  if (eccezione && eccezione.join('') === testo) {
    inizi = [];
    let pos = 0;
    for (const s of eccezione) {
      inizi.push(pos);
      pos += s.length;
    }
  } else {
    inizi = iniziSillabe(testo);
  }

  // Ricostruisce le sillabe dal testo originale, con maiuscole e apostrofi.
  const tagli = inizi.slice(1).map((k) => lettere[k] ?? caratteri.length);
  const sillabe: string[] = [];
  let da = 0;
  for (const a of tagli) {
    sillabe.push(caratteri.slice(da, a).join(''));
    da = a;
  }
  sillabe.push(caratteri.slice(da).join(''));
  return sillabe;
}

function iniziSillabe(testo: string): number[] {
  const l = Array.from(testo);
  // Nuclei vocalici: [inizio, fine] inclusi.
  const nuclei: [number, number][] = [];
  for (let i = 0; i < l.length; i++) {
    const c = l[i] ?? '';
    if (!eVocale(c)) continue;
    const precedente = l[i - 1];
    const ultimo = nuclei.at(-1);
    if (
      ultimo &&
      ultimo[1] === i - 1 &&
      precedente !== undefined &&
      !iato(precedente, c, l[i + 1])
    ) {
      ultimo[1] = i;
    } else {
      nuclei.push([i, i]);
    }
  }
  if (nuclei.length === 0) return [0];

  const inizi = [0];
  for (let k = 0; k + 1 < nuclei.length; k++) {
    const fine = (nuclei[k] ?? [0, 0])[1];
    const prossimo = (nuclei[k + 1] ?? [0, 0])[0];
    const gruppo = l.slice(fine + 1, prossimo).join('');
    inizi.push(fine + 1 + puntoDiDivisione(gruppo));
  }
  return inizi;
}

/**
 * Sillabe di una parola o di un breve testo («nonna Pina» → non, na, Pi, na).
 * Spazi e trattini separano le parole e non compaiono nelle sillabe.
 */
export function sillaba(testo: string): string[] {
  return testo
    .split(/[\s-]+/u)
    .filter((p) => p !== '')
    .flatMap(sillabaParola);
}

/** Sillabe unite per la visualizzazione: «caf · fè». */
export function formattaSillabe(sillabe: readonly string[]): string {
  return sillabe.join(' · ');
}

/** Le sillabe corrette dal caregiver devono ricomporre la parola (spazi e trattini esclusi). */
export function sillabeCoerenti(testo: string, sillabe: readonly string[]): boolean {
  const pulito = (s: string): string => s.replace(/[\s-]+/gu, '').toLowerCase();
  return (
    sillabe.length > 0 &&
    sillabe.every((s) => s.trim() !== '') &&
    pulito(sillabe.join('')) === pulito(testo)
  );
}
