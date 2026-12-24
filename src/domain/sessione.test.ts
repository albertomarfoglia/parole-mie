import { describe, expect, it } from 'vitest';
import { conSeme } from './casuale';
import {
  generaSessione,
  passiPrevisti,
  piuFacili,
  risolviChiusura,
  risolviSecondoCanale,
  troppiAiutiDiFila,
  type DatiSessione,
  type ParolaSessione,
  type PassoSessione,
} from './sessione';
import type { WordProgress } from './types';

/** Id della parola di un passo (`undefined` per i passi cognitivi). */
const idDi = (p: PassoSessione | undefined): string | undefined =>
  p && 'parola' in p ? p.parola.id : undefined;

const ORA = new Date('2027-01-15T10:00:00').getTime();
const GIORNO = 86_400_000;

function parola(id: string, sillabe: string[], audio = true): ParolaSessione {
  return {
    id,
    text: sillabe.join(''),
    syllables: sillabe,
    themeId: 't',
    ...(audio ? { audioWordId: `a-${id}` } : {}),
  };
}

type Prog = Pick<WordProgress, 'wordId' | 'box' | 'dueAt' | 'daysSaidUnaided'>;
function prog(wordId: string, over: Partial<Prog> = {}): Prog {
  return { wordId, box: 1, dueAt: 0, daysSaidUnaided: [], ...over };
}
const CONQUISTATA = ['2027-01-10', '2027-01-11', '2027-01-12'];

function dati(
  parole: ParolaSessione[],
  over: Partial<DatiSessione<ParolaSessione>> = {},
  progressi: Prog[] = parole.map((p) => prog(p.id)),
): DatiSessione<ParolaSessione> {
  return {
    parole,
    progressi: new Map(progressi.map((p) => [p.wordId, p])),
    livelli: { ASC: 1, NOM: 1 },
    eserciziAttivi: ['ASC', 'NOM'],
    parolePerSessione: 10,
    riconosciute: new Set(),
    now: ORA,
    casuale: conSeme(1),
    ...over,
  };
}

const dodici = Array.from({ length: 12 }, (_, i) => parola(`p${i}`, ['pa', `${i}`]));

describe('generatore di sessione (PATH-2, §7.2)', () => {
  it('riscaldamento ASC, nucleo NOM fino al numero di parole, poi la chiusura', () => {
    const piano = generaSessione(dati(dodici));
    expect(piano.passi.map((p) => `${p.fase}:${p.esercizio}`)).toEqual([
      'riscaldamento:ASC',
      'riscaldamento:ASC',
      ...Array(10).fill('nucleo:NOM'),
    ]);
    expect(piano.chiusura).toBeDefined();
    expect(passiPrevisti(piano)).toBe(13);
  });

  it('il riscaldamento usa le parole conquistate, se ci sono', () => {
    const progressi = dodici.map((p, i) =>
      prog(p.id, i < 2 ? { daysSaidUnaided: CONQUISTATA, box: 4, dueAt: ORA + GIORNO } : {}),
    );
    for (let seme = 0; seme < 10; seme++) {
      const piano = generaSessione(dati(dodici, { casuale: conSeme(seme) }, progressi));
      const riscaldamento = piano.passi.filter((p) => p.fase === 'riscaldamento');
      expect(riscaldamento.map(idDi).sort()).toEqual(['p0', 'p1']);
    }
  });

  it('il nucleo segue la ripetizione spaziata: prima le scatole basse, poi chi aspetta di più', () => {
    const parole = ['a', 'b', 'c', 'd'].map((id) => parola(id, ['pa', id]));
    const progressi = [
      prog('a', { box: 3, dueAt: ORA - 5 * GIORNO }),
      prog('b', { box: 1, dueAt: ORA - GIORNO }),
      prog('c', { box: 1, dueAt: ORA - 3 * GIORNO }),
      prog('d', { box: 2, dueAt: ORA + GIORNO }),
    ];
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'] }, progressi));
    expect(piano.passi.map(idDi)).toEqual(['c', 'b', 'a', 'd']);
  });

  it('F5: se le parole in scadenza sono poche si completa con quelle che scadono prima', () => {
    const parole = ['a', 'b', 'c'].map((id) => parola(id, ['pa', id]));
    const progressi = [
      prog('a', { dueAt: ORA - GIORNO }),
      prog('b', { box: 3, dueAt: ORA + 5 * GIORNO }),
      prog('c', { box: 2, dueAt: ORA + 2 * GIORNO }),
    ];
    const piano = generaSessione(
      dati(parole, { eserciziAttivi: ['NOM'], parolePerSessione: 2 }, progressi),
    );
    expect(piano.passi.map(idDi)).toEqual(['a', 'c']);
  });

  it('livello 1 di Dillo tu: prima le parole fino a 2 sillabe (E2)', () => {
    const parole = [parola('lunga', ['te', 'le', 'fo', 'no']), parola('corta', ['pa', 'ne'])];
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'], parolePerSessione: 1 }));
    expect(piano.passi.map(idDi)).toEqual(['corta']);
  });

  it('HOME-4, H6: con un tema scelto il nucleo prende prima le sue parole', () => {
    const casa = (id: string, sillabe = ['pa', id]) => ({
      ...parola(id, sillabe),
      themeId: 'casa',
    });
    const parole = [parola('a', ['pa', 'a']), casa('b'), parola('c', ['pa', 'c']), casa('d')];
    const progressi = [
      prog('a', { dueAt: ORA - 3 * GIORNO }),
      prog('b', { dueAt: ORA - GIORNO }),
      prog('c', { dueAt: ORA - 2 * GIORNO }),
      prog('d', { dueAt: ORA + GIORNO }),
    ];
    const piano = generaSessione(
      dati(parole, { eserciziAttivi: ['NOM'], parolePerSessione: 3, tema: 'casa' }, progressi),
    );
    // Il tema non basta per tutto il nucleo: si completa con le altre, in ordine di scadenza.
    expect(piano.passi.map(idDi)).toEqual(['b', 'd', 'a']);
  });

  it('H6: le parole del tema troppo lunghe per il livello vengono dopo le altre adatte', () => {
    const lunga = { ...parola('lunga', ['te', 'le', 'fo', 'no']), themeId: 'casa' };
    const piano = generaSessione(
      dati([lunga, parola('corta', ['pa', 'ne'])], {
        eserciziAttivi: ['NOM'],
        parolePerSessione: 2,
        tema: 'casa',
      }),
    );
    expect(piano.passi.map(idDi)).toEqual(['corta', 'lunga']);
  });

  it('la stessa parola non compare mai due volte di fila', () => {
    const quattro = dodici.slice(0, 4);
    for (let seme = 0; seme < 40; seme++) {
      const piano = generaSessione(dati(quattro, { casuale: conSeme(seme) }));
      const ids = piano.passi.map(idDi);
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
      const c = piano.chiusura;
      if (c && 'parola' in c) expect(c.parola.id).not.toBe(ids.at(-1));
    }
  });

  it('nessuna parola, nessun esercizio attivo: sessione vuota', () => {
    expect(generaSessione(dati([]))).toEqual({ passi: [], secondoCanale: 0, chiusura: undefined });
    expect(generaSessione(dati(dodici, { eserciziAttivi: [] })).passi).toEqual([]);
  });

  it('una sola parola: niente Ascolta e scegli, solo Dillo tu', () => {
    const piano = generaSessione(dati([parola('a', ['ca', 'sa'])]));
    expect(piano.passi.map((p) => p.esercizio)).toEqual(['NOM']);
  });

  it('due parole: Ascolta e scegli con 2 foto', () => {
    const piano = generaSessione(dati(dodici.slice(0, 2)));
    const asc = piano.passi.find((p) => p.esercizio === 'ASC');
    expect(asc && 'scelte' in asc ? asc.scelte : []).toHaveLength(2);
  });

  it('parole senza audio: niente Ascolta e scegli', () => {
    const mute = dodici.slice(0, 4).map((p) => parola(p.id, [...p.syllables], false));
    const piano = generaSessione(dati(mute));
    expect(piano.passi.every((p) => p.esercizio === 'NOM')).toBe(true);
  });

  it('solo Ascolta e scegli attivo: anche il nucleo è Ascolta e scegli', () => {
    const piano = generaSessione(dati(dodici, { eserciziAttivi: ['ASC'] }));
    expect(piano.passi).toHaveLength(10);
    expect(piano.passi.every((p) => p.esercizio === 'ASC' && p.fase === 'nucleo')).toBe(true);
  });

  it('solo Dillo tu attivo: niente riscaldamento', () => {
    const piano = generaSessione(dati(dodici, { eserciziAttivi: ['NOM'] }));
    expect(piano.passi.every((p) => p.esercizio === 'NOM')).toBe(true);
  });
});

describe('chiusura con una parola facile (FB-5, F1)', () => {
  it('1. Dillo tu su una parola conquistata non usata nel nucleo', () => {
    const progressi = dodici.map((p) =>
      prog(
        p.id,
        p.id === 'p11' ? { daysSaidUnaided: CONQUISTATA, box: 5, dueAt: ORA + 9 * GIORNO } : {},
      ),
    );
    const piano = generaSessione(dati(dodici, { parolePerSessione: 5 }, progressi));
    expect(piano.chiusura).toMatchObject({
      esercizio: 'NOM',
      fase: 'chiusura',
      parola: { id: 'p11' },
    });
  });

  it('2. altrimenti Ascolta e scegli su una parola già riconosciuta', () => {
    const piano = generaSessione(dati(dodici, { riconosciute: new Set(['p3']) }));
    expect(piano.chiusura).toMatchObject({ esercizio: 'ASC', parola: { id: 'p3' } });
  });

  it('3. altrimenti Dillo tu in Facile sulla parola detta meglio in questa sessione', () => {
    const parole = dodici.slice(0, 3);
    const piano = generaSessione(dati(parole, { eserciziAttivi: ['NOM'] }));
    expect(piano.chiusura).toEqual({ esercizio: 'NOM', fase: 'chiusura', dallaSessione: true });
    const tentativi = [
      { wordId: 'p0', exercise: 'NOM' as const, result: 'said' as const, hintsUsed: 2 as const },
      { wordId: 'p1', exercise: 'NOM' as const, result: 'said' as const, hintsUsed: 0 as const },
      { wordId: 'p2', exercise: 'NOM' as const, result: 'again' as const, hintsUsed: 0 as const },
    ];
    const ultima = idDi(piano.passi.at(-1));
    const chiusura = risolviChiusura(piano, tentativi, new Map());
    expect(chiusura).toMatchObject({ esercizio: 'NOM', modalita: 'facile' });
    expect(idDi(chiusura)).not.toBe(ultima);
    if (ultima !== 'p1') expect(idDi(chiusura)).toBe('p1');
  });

  it('una chiusura già scelta resta quella', () => {
    const piano = generaSessione(dati(dodici, { riconosciute: new Set(['p3']) }));
    expect(risolviChiusura(piano, [], new Map())).toBe(piano.chiusura);
  });
});

describe('secondo canale (§7.2, decisione H4)', () => {
  const parole = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => parola(id, ['pa', id]));
  const fase2: DatiSessione<ParolaSessione>['eserciziAttivi'] = ['ASC', 'NOM', 'LEG', 'SCR', 'SIL'];

  it('in fase 1 non c’è', () => {
    expect(generaSessione(dati(parole)).secondoCanale).toBe(0);
  });

  it('prevede fino a 4 parole del nucleo, contate nei pallini', () => {
    const piano = generaSessione(dati(parole, { eserciziAttivi: fase2, parolePerSessione: 6 }));
    expect(piano.secondoCanale).toBe(4);
    expect(passiPrevisti(piano)).toBe(piano.passi.length + 4 + 1);
  });

  it('«Componi» per le parole con «Ancora», poi a turno «Leggi e abbina» e «Scrivi»', () => {
    const d = dati(parole, { eserciziAttivi: fase2, parolePerSessione: 6 });
    const piano = generaSessione(d);
    const nucleo = piano.passi.filter((p) => p.fase === 'nucleo').map(idDi);
    const conAncora = nucleo[3] ?? '';
    const secondo = risolviSecondoCanale(piano, d, [
      { wordId: conAncora, exercise: 'NOM', result: 'again', hintsUsed: 0 },
    ]);
    expect(secondo).toHaveLength(4);
    expect(secondo[0]).toMatchObject({ esercizio: 'SIL', fase: 'secondo' });
    expect(idDi(secondo[0])).toBe(conAncora);
    const resto = secondo.slice(1).map((p) => p.esercizio);
    expect(resto).toEqual(['LEG', 'SCR', 'LEG']);
    expect(secondo.every((p) => nucleo.includes(idDi(p)))).toBe(true);
  });

  it('al massimo 2 «Scrivi» per sessione', () => {
    const d = dati(parole, { eserciziAttivi: ['NOM', 'SCR'], parolePerSessione: 6 });
    const secondo = risolviSecondoCanale(generaSessione(d), d, []);
    expect(secondo.filter((p) => p.esercizio === 'SCR')).toHaveLength(2);
  });

  it('«Leggi e abbina» ha le sue foto tra cui scegliere', () => {
    const d = dati(parole, { eserciziAttivi: ['NOM', 'LEG'], parolePerSessione: 6 });
    const secondo = risolviSecondoCanale(generaSessione(d), d, []);
    const leg = secondo.find((p) => p.esercizio === 'LEG');
    expect(leg && 'scelte' in leg ? leg.scelte.length : 0).toBe(2);
  });
});

describe('«Ritmo e melodia» nel secondo canale (EX-RIT, decisione J7)', () => {
  const parole = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => parola(id, ['pa', id, 'ro']));
  const fase4: DatiSessione<ParolaSessione>['eserciziAttivi'] = [
    'ASC',
    'NOM',
    'LEG',
    'SCR',
    'SIL',
    'DIA',
    'RIT',
  ];

  function nucleoDi(d: DatiSessione<ParolaSessione>) {
    const piano = generaSessione(d);
    return { piano, nucleo: piano.passi.filter((p) => p.fase === 'nucleo').map(idDi) };
  }

  it('solo per le parole con «Ancora» o l’aiuto 3, al massimo 2', () => {
    const d = dati(parole, { eserciziAttivi: fase4, parolePerSessione: 6 });
    const { piano, nucleo } = nucleoDi(d);
    const [a = '', b = '', c = ''] = nucleo.slice(3);
    const secondo = risolviSecondoCanale(piano, d, [
      { wordId: a, exercise: 'NOM', result: 'again', hintsUsed: 3 },
      { wordId: b, exercise: 'NOM', result: 'said', hintsUsed: 3 },
      { wordId: c, exercise: 'AZI', result: 'again', hintsUsed: 0 },
    ]);
    const ritmi = secondo.filter((p) => p.esercizio === 'RIT').map(idDi);
    expect(ritmi).toEqual([a, b]);
    // La terza parola difficile fa «Componi».
    expect(secondo.find((p) => idDi(p) === c)?.esercizio).toBe('SIL');
  });

  it('senza parole difficili non compare', () => {
    const d = dati(parole, { eserciziAttivi: fase4, parolePerSessione: 6 });
    const secondo = risolviSecondoCanale(generaSessione(d), d, []);
    expect(secondo.some((p) => p.esercizio === 'RIT')).toBe(false);
  });

  it('se il caregiver non lo attiva non compare (EX-4)', () => {
    const d = dati(parole, {
      eserciziAttivi: fase4.filter((e) => e !== 'RIT'),
      parolePerSessione: 6,
    });
    const { piano, nucleo } = nucleoDi(d);
    const secondo = risolviSecondoCanale(piano, d, [
      { wordId: nucleo[0] ?? '', exercise: 'NOM', result: 'again', hintsUsed: 3 },
    ]);
    expect(secondo.some((p) => p.esercizio === 'RIT')).toBe(false);
  });

  it('salta le parole troppo corte o troppo lunghe', () => {
    const corte = ['a', 'b', 'c', 'd'].map((id) => parola(id, [id]));
    const d = dati(corte, { eserciziAttivi: ['NOM', 'RIT'], parolePerSessione: 4 });
    const { piano, nucleo } = nucleoDi(d);
    expect(piano.secondoCanale).toBe(4);
    const secondo = risolviSecondoCanale(piano, d, [
      { wordId: nucleo[0] ?? '', exercise: 'NOM', result: 'again', hintsUsed: 3 },
    ]);
    expect(secondo).toEqual([]);
  });
});

describe('riscaldamento cognitivo a giorni alterni (COG-1, COG-5, decisione H9)', () => {
  const parole = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => parola(id, ['pa', id]));
  const cog: DatiSessione<ParolaSessione>['eserciziAttivi'] = ['ASC', 'NOM', 'COG-SEQ', 'COG-ORD'];
  const foto = parole.map((p) => `img-${p.id}`);
  const sequenze = [{ id: 'caffe', passi: 4 }];
  const giorni = [0, 1, 2, 3].map((n) => ORA + n * GIORNO);

  it('senza parere del professionista non compare mai', () => {
    for (const now of giorni) {
      const piano = generaSessione(dati(parole, { now, fotoCognitive: foto, sequenze }));
      expect(piano.passi.some((p) => p.esercizio.startsWith('COG'))).toBe(false);
    }
  });

  it('un giorno sì e uno no, alternando sequenza e ordine', () => {
    const tipi = giorni.map((now) => {
      const piano = generaSessione(
        dati(parole, { now, eserciziAttivi: cog, fotoCognitive: foto, sequenze }),
      );
      const r = piano.passi.filter((p) => p.fase === 'riscaldamento');
      return [...new Set(r.map((p) => p.esercizio))].join();
    });
    expect(tipi.filter((t) => t === 'ASC')).toHaveLength(2);
    expect(tipi.filter((t) => t.startsWith('COG')).sort()).toEqual(['COG-ORD', 'COG-SEQ']);
  });

  it('«Ricorda la sequenza» fa 4 giri sulle foto delle parole', () => {
    const giornoSeq = giorni.find((now) =>
      generaSessione(
        dati(parole, { now, eserciziAttivi: ['NOM', 'COG-SEQ'], fotoCognitive: foto }),
      ).passi.some((p) => p.esercizio === 'COG-SEQ'),
    );
    const piano = generaSessione(
      dati(parole, {
        now: giornoSeq ?? ORA,
        eserciziAttivi: ['NOM', 'COG-SEQ'],
        fotoCognitive: foto,
      }),
    );
    const seq = piano.passi.filter((p) => p.esercizio === 'COG-SEQ');
    expect(seq).toHaveLength(4);
    expect(seq[0]).toMatchObject({ foto });
  });

  it('senza sequenze valide «Metti in ordine» non c’è', () => {
    for (const now of giorni) {
      const piano = generaSessione(
        dati(parole, {
          now,
          eserciziAttivi: ['NOM', 'COG-ORD'],
          sequenze: [{ id: 'x', passi: 2 }],
        }),
      );
      expect(piano.passi.some((p) => p.esercizio === 'COG-ORD')).toBe(false);
    }
  });
});

describe('difficoltà adattiva nella sessione (NAME-7)', () => {
  const t = (hintsUsed: 0 | 1 | 2 | 3, hintMode: 'prova' | 'facile' = 'prova') => ({
    exercise: 'NOM' as const,
    hintMode,
    hintsUsed,
  });

  it('3 parole di fila con l’aiuto 3', () => {
    expect(troppiAiutiDiFila([t(3), t(3)])).toBe(false);
    expect(troppiAiutiDiFila([t(0), t(3), t(3), t(3)])).toBe(true);
    expect(troppiAiutiDiFila([t(3), t(3), t(2)])).toBe(false);
    expect(troppiAiutiDiFila([t(3), t(3), t(3, 'facile')])).toBe(false);
  });

  it('le parole del nucleo ancora da fare vanno dalla più corta alla più lunga', () => {
    const lunga = parola('lunga', ['te', 'le', 'fo', 'no']);
    const media = parola('media', ['pa', 'ta', 'ta']);
    const corta = parola('corta', ['pa', 'ne']);
    const passi: PassoSessione[] = [
      { esercizio: 'NOM', fase: 'nucleo', parola: lunga },
      { esercizio: 'NOM', fase: 'nucleo', parola: lunga },
      { esercizio: 'NOM', fase: 'nucleo', parola: media },
      { esercizio: 'NOM', fase: 'nucleo', parola: corta },
    ];
    expect(piuFacili(passi, 1).map(idDi)).toEqual(['lunga', 'corta', 'media', 'lunga']);
  });
});

describe('fasi 3 e 4: Azioni, Chi fa cosa, dialoghi, nuovi cognitivi (decisione I7)', () => {
  const verbo = (id: string, video = true): ParolaSessione => ({
    ...parola(id, ['man', id]),
    kind: 'verb',
    ...(video ? { videoId: `v-${id}` } : {}),
  });
  const persona = (id: string): ParolaSessione => ({ ...parola(id, ['ma', 'm']), kind: 'name' });
  const cosa = (id: string): ParolaSessione => ({ ...parola(id, ['pa', id]), kind: 'noun' });
  const persone = ['mamma', 'papà', 'nonna', 'nonno'].map(persona);
  const cose = ['pane', 'mela', 'pasta', 'uva', 'riso', 'latte', 'tè', 'miele'].map(cosa);
  const verbi = [verbo('mangiare'), verbo('bere', false)];
  const tutte = [...verbi, ...persone, ...cose];
  const fase3: DatiSessione<ParolaSessione>['eserciziAttivi'] = ['ASC', 'NOM', 'AZI', 'FRA'];
  const sbagliate = { agentFoilIds: ['miele'], objectFoilIds: ['tè'] };

  it('nel nucleo i verbi con un video fanno «Azioni», gli altri «Dillo tu»', () => {
    const piano = generaSessione(dati(verbi, { eserciziAttivi: fase3 }));
    const nucleo = piano.passi.filter((p) => p.fase === 'nucleo');
    expect(nucleo.find((p) => idDi(p) === 'mangiare')?.esercizio).toBe('AZI');
    expect(nucleo.find((p) => idDi(p) === 'bere')?.esercizio).toBe('NOM');
    const senzaAzi = generaSessione(dati(verbi));
    expect(senzaAzi.passi.some((p) => p.esercizio === 'AZI')).toBe(false);
  });

  it('«Chi fa cosa» sui verbi del nucleo con una frase possibile, al massimo 2', () => {
    const frasi = [
      { id: 'f1', verbId: 'mangiare', agentId: 'mamma', objectId: 'pane', ...sbagliate },
      { id: 'f2', verbId: 'bere', agentId: 'nonno', objectId: 'latte', ...sbagliate },
      { id: 'f3', verbId: 'bere', agentId: 'nonno', objectId: 'inesistente', ...sbagliate },
      // Senza foto sbagliate scelte dal caregiver la frase non va negli esercizi (I3).
      { id: 'f4', verbId: 'mangiare', agentId: 'papà', objectId: 'mela' },
    ];
    const d = dati(tutte, { eserciziAttivi: fase3, frasi, parolePerSessione: 4 }, [
      prog('mangiare'),
      prog('bere'),
      prog('mamma', { dueAt: ORA + GIORNO }),
      prog('pane', { dueAt: ORA + 2 * GIORNO }),
    ]);
    const piano = generaSessione(d);
    expect(piano.secondoCanale).toBe(4);
    const secondo = risolviSecondoCanale(piano, d, []);
    const fra = secondo.filter((p) => p.esercizio === 'FRA');
    expect(fra.map((p) => ('frase' in p ? p.frase : '')).sort()).toEqual(['f1', 'f2']);
    expect(fra.map(idDi).sort()).toEqual(['bere', 'mangiare']);
  });

  it('i verbi con una frase entrano nel secondo canale anche se sono in fondo al nucleo', () => {
    const lungo = { ...verbo('mangiare'), syllables: ['man', 'gia', 're'] };
    const parole = [lungo, ...persone, ...cose];
    const frasi = [
      { id: 'f1', verbId: 'mangiare', agentId: 'mamma', objectId: 'pane', ...sbagliate },
    ];
    const d = dati(parole, { eserciziAttivi: [...fase3, 'LEG'], frasi, parolePerSessione: 13 });
    const piano = generaSessione(d);
    const nucleo = piano.passi.filter((p) => p.fase === 'nucleo').map(idDi);
    expect(nucleo.indexOf('mangiare')).toBeGreaterThanOrEqual(piano.secondoCanale);
    const secondo = risolviSecondoCanale(piano, d, []);
    expect(secondo).toContainEqual(expect.objectContaining({ esercizio: 'FRA', frase: 'f1' }));
  });

  it('«Ancora» in «Azioni» porta a «Componi» come in «Dillo tu»', () => {
    const d = dati(verbi, { eserciziAttivi: [...fase3, 'SIL'] });
    const piano = generaSessione(d);
    const secondo = risolviSecondoCanale(piano, d, [
      { wordId: 'mangiare', exercise: 'AZI', result: 'again', hintsUsed: 2 },
    ]);
    expect(secondo[0]).toMatchObject({ esercizio: 'SIL', parola: { id: 'mangiare' } });
  });

  it('dalla fase 4 un dialogo prima della chiusura, contato nei pallini', () => {
    const d = dati(tutte, { eserciziAttivi: [...fase3, 'DIA'], dialoghi: [{ id: 'bar' }] });
    const piano = generaSessione(d);
    expect(piano.dialogo).toEqual({ esercizio: 'DIA', fase: 'dialogo', dialogo: 'bar' });
    expect(passiPrevisti(piano)).toBe(
      piano.passi.length + piano.secondoCanale + 1 + (piano.chiusura ? 1 : 0),
    );
    expect(generaSessione(dati(tutte, { dialoghi: [{ id: 'bar' }] })).dialogo).toBeUndefined();
    expect(
      generaSessione(dati(tutte, { eserciziAttivi: ['ASC', 'NOM', 'DIA'] })).dialogo,
    ).toBeUndefined();
  });

  it('i giorni cognitivi ruotano fra i quattro esercizi possibili', () => {
    const foto = tutte.map((p) => `img-${p.id}`);
    const eserciziAttivi: DatiSessione<ParolaSessione>['eserciziAttivi'] = [
      'ASC',
      'NOM',
      'COG-SEQ',
      'COG-ORD',
      'COG-ASF',
      'COG-NBK',
    ];
    const visti = Array.from({ length: 8 }, (_, n) => {
      const piano = generaSessione(
        dati(tutte, {
          now: ORA + n * GIORNO,
          eserciziAttivi,
          fotoCognitive: foto,
          sequenze: [{ id: 'caffe', passi: 4 }],
        }),
      );
      return piano.passi.find((p) => p.fase === 'riscaldamento')?.esercizio;
    });
    const cognitivi = visti.filter((e) => e?.startsWith('COG'));
    expect(cognitivi).toHaveLength(4);
    expect([...cognitivi].sort()).toEqual(['COG-ASF', 'COG-NBK', 'COG-ORD', 'COG-SEQ']);
  });

  it('«Ascolta e fermati» non c’è senza 3 persone con la voce', () => {
    for (let n = 0; n < 8; n++) {
      const piano = generaSessione(
        dati([...persone.slice(0, 2), ...cose], {
          now: ORA + n * GIORNO,
          eserciziAttivi: ['NOM', 'COG-ASF'],
        }),
      );
      expect(piano.passi.some((p) => p.esercizio === 'COG-ASF')).toBe(false);
    }
  });

  it('«Azioni» conta per i 3 aiuti di fila e per le parole più facili (NAME-7)', () => {
    const t = { exercise: 'AZI' as const, hintMode: 'prova' as const, hintsUsed: 3 as const };
    expect(troppiAiutiDiFila([t, t, t])).toBe(true);
    const lunga = { ...verbo('lunga'), syllables: ['te', 'le', 'fo'] };
    const corta = { ...parola('corta', ['va']), kind: 'verb' as const };
    const passi: PassoSessione[] = [
      { esercizio: 'AZI', fase: 'nucleo', parola: lunga },
      { esercizio: 'NOM', fase: 'nucleo', parola: corta },
    ];
    expect(piuFacili(passi, 0).map(idDi)).toEqual(['corta', 'lunga']);
  });
});
