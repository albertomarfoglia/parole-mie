import { describe, expect, it } from 'vitest';
import { formattaSillabe, sillaba, sillabeCoerenti } from './sillabe';

/** Casi attesi: le sillabe separate da «-». */
const casi: Record<string, string[]> = {
  'una consonante tra vocali': [
    'ca-sa',
    'pa-ne',
    'te-le-fo-no',
    'ca-ne',
    'pa-pà',
    'lu-ne-dì',
    'co-sì',
    'ta-xi',
  ],
  doppie: [
    'caf-fè',
    'gat-to',
    'mam-ma',
    'non-na',
    'let-to',
    'piz-za',
    'taz-za',
    'lat-te',
    'cit-tà',
    'ec-co',
  ],
  'cq e qu': ['ac-qua', 'qua-dro', 'a-qui-la'],
  'consonante + l/r': [
    'ca-pra',
    'ma-gro',
    'den-tro',
    'com-pra',
    'al-tro',
    'om-brel-lo',
    'fab-bri-ca',
  ],
  's + consonante': [
    'pa-sta',
    'mo-stro',
    'fi-ne-stra',
    'co-sta',
    'o-spe-da-le',
    'stra-da',
    'spre-mu-ta',
    'in-spi-ra-re',
  ],
  'gruppi gn, gl, sc, ch, gh': [
    'ba-gno',
    'so-gno',
    'gnoc-chi',
    'fi-glio',
    'a-glio',
    'fa-mi-glia',
    'pe-sce',
    'scuo-la',
    'la-scia-re',
    'a-scen-so-re',
    'sciar-pa',
    'a-sciu-ga-ma-no',
    'oc-chio',
    'zuc-che-ro',
    'chie-sa',
    'chia-vi',
    'ghiac-cio',
    'Chia-ra',
  ],
  'l, m, n, r e altri gruppi si dividono': [
    'cam-po',
    'in-sie-me',
    'for-no',
    'giar-di-no',
    'Ro-ber-to',
    'rit-mo',
    'tec-ni-co',
    'at-le-ta',
    'at-lan-te',
    'com-pu-ter',
    'for-mag-gio',
  ],
  'ci, gi, sci + vocale': ['gio-co', 'ca-mi-cia', 'pi-gia-ma', 'Gior-gio', 'Gian-ni', 'Giu-lia'],
  dittonghi: [
    'pia-no',
    'buo-no',
    'pau-sa',
    'Eu-ro-pa',
    'neu-tro',
    'uo-vo',
    'gui-da',
    'fuo-ri',
    'lui',
    'Ma-rio',
    'più',
    'giù',
  ],
  trittonghi: ['miei', 'buoi', 'suoi'],
  'i tra due vocali': [
    'a-iuo-la',
    'a-iu-to',
    'no-ia',
    'gio-ia',
    'ma-ia-le',
    'feb-bra-io',
    'cuo-io',
    'gua-io',
    'cuc-chia-io',
  ],
  'iato tra vocali forti': [
    'pa-e-se',
    'po-e-ta',
    'ma-e-stra',
    'le-o-ne',
    'a-e-re-o',
    'Pa-o-lo',
    'cia-o',
  ],
  'iato con accento scritto': ['pa-ù-ra', 'Lu-cì-a', 'bu-gì-a'],
  'eccezioni senza accento scritto': [
    'mi-o',
    'zi-a',
    'tu-o',
    'Di-o',
    'vi-a',
    'far-ma-ci-a',
    'Lu-ci-a',
    'So-fi-a',
    'pa-u-ra',
  ],
  'consonanti finali e iniziali': ['sport', 'tram', 'bar', 'psi-co-lo-go', 'per-ché'],
};

describe('sillaba (SYL-1)', () => {
  const tutti = Object.entries(casi).flatMap(([gruppo, parole]) =>
    parole.map((p) => [gruppo, p] as const),
  );

  it('copre almeno 50 casi', () => {
    expect(tutti.length).toBeGreaterThanOrEqual(50);
  });

  it.each(tutti)('%s: %s', (_, atteso) => {
    expect(sillaba(atteso.replaceAll('-', '')).join('-')).toBe(atteso);
  });

  it('conserva le maiuscole', () => {
    expect(sillaba('CAFFÈ')).toEqual(['CAF', 'FÈ']);
    expect(sillaba('Caffè')).toEqual(['Caf', 'fè']);
  });

  it('divide ogni parola di un testo', () => {
    expect(sillaba('nonna Pina')).toEqual(['non', 'na', 'Pi', 'na']);
    expect(sillaba('  zia   Lucia ')).toEqual(['zi', 'a', 'Lu', 'ci', 'a']);
  });

  it('tiene l’apostrofo con la sillaba', () => {
    expect(sillaba("l'acqua")).toEqual(["l'ac", 'qua']);
    expect(sillaba("dell'uovo")).toEqual(['del', "l'uo", 'vo']);
  });

  it('non si blocca su testi senza vocali o vuoti', () => {
    expect(sillaba('TV')).toEqual(['TV']);
    expect(sillaba('')).toEqual([]);
  });
});

describe('formattaSillabe e sillabeCoerenti', () => {
  it('unisce le sillabe con il punto in mezzo', () => {
    expect(formattaSillabe(['caf', 'fè'])).toBe('caf · fè');
  });

  it('accetta una correzione che ricompone la parola', () => {
    expect(sillabeCoerenti('farmacia', ['far', 'ma', 'ci', 'a'])).toBe(true);
    expect(sillabeCoerenti('nonna Pina', ['non', 'na', 'Pi', 'na'])).toBe(true);
  });

  it('rifiuta sillabe che non ricompongono la parola o vuote', () => {
    expect(sillabeCoerenti('caffè', ['ca', 'fè'])).toBe(false);
    expect(sillabeCoerenti('caffè', ['caf', '', 'fè'])).toBe(false);
    expect(sillabeCoerenti('caffè', [])).toBe(false);
  });
});
