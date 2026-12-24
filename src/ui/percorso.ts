/**
 * Percorsi dell'app, letti dall'indirizzo dopo il «#» (es. `#/caregiver/parole/nuova`).
 * Il routing a hash funziona su GitHub Pages e offline senza configurazioni del server.
 */
import { eGruppo, usaIlTema, type GruppoEsercizi } from '../domain/gruppi';
import type { Settings } from '../domain/types';

export type Scheda =
  | 'parole'
  | 'temi'
  | 'frasi'
  | 'dialoghi'
  | 'sequenze'
  | 'agenda'
  | 'report'
  | 'impostazioni'
  | 'backup'
  | 'guida';

export type Percorso =
  | { nome: 'home' }
  /** `tema` assente = «Tutte» (HOME-4); `gruppo` assente = «Tutto» (HOME-5). */
  | { nome: 'sessione'; tema?: string; gruppo?: GruppoEsercizi }
  | { nome: 'scegli-tema'; gruppo?: GruppoEsercizi }
  | { nome: 'scegli-esercizio' }
  | { nome: 'progressi' }
  | { nome: 'cammino' }
  | { nome: 'caregiver'; scheda: Scheda }
  | { nome: 'nuova-parola' }
  | { nome: 'modifica-parola'; id: string }
  | { nome: 'nuova-sequenza' }
  | { nome: 'modifica-sequenza'; id: string }
  | { nome: 'nuova-frase' }
  | { nome: 'modifica-frase'; id: string }
  | { nome: 'nuovo-dialogo' }
  | { nome: 'modifica-dialogo'; id: string }
  | { nome: 'nuovo-impegno' }
  | { nome: 'modifica-impegno'; id: string };

const SCHEDE: readonly Scheda[] = [
  'parole',
  'temi',
  'frasi',
  'dialoghi',
  'sequenze',
  'agenda',
  'report',
  'impostazioni',
  'backup',
  'guida',
];

export function leggiPercorso(hash: string): Percorso {
  const parti = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parti[0] === 'sessione')
    return parti[1] ? { nome: 'sessione', tema: parti[1] } : { nome: 'sessione' };
  if (parti[0] === 'gruppo' && eGruppo(parti[1]))
    return parti[2]
      ? { nome: 'sessione', gruppo: parti[1], tema: parti[2] }
      : { nome: 'sessione', gruppo: parti[1] };
  if (parti[0] === 'tema')
    return eGruppo(parti[1]) ? { nome: 'scegli-tema', gruppo: parti[1] } : { nome: 'scegli-tema' };
  if (parti[0] === 'esercizio') return { nome: 'scegli-esercizio' };
  if (parti[0] === 'progressi') return { nome: 'progressi' };
  if (parti[0] === 'cammino') return { nome: 'cammino' };
  if (parti[0] !== 'caregiver') return { nome: 'home' };
  const [, scheda, terzo] = parti;
  if (scheda === 'parole' && terzo === 'nuova') return { nome: 'nuova-parola' };
  if (scheda === 'parole' && terzo) return { nome: 'modifica-parola', id: terzo };
  if (scheda === 'sequenze' && terzo === 'nuova') return { nome: 'nuova-sequenza' };
  if (scheda === 'sequenze' && terzo) return { nome: 'modifica-sequenza', id: terzo };
  if (scheda === 'frasi' && terzo === 'nuova') return { nome: 'nuova-frase' };
  if (scheda === 'frasi' && terzo) return { nome: 'modifica-frase', id: terzo };
  if (scheda === 'dialoghi' && terzo === 'nuovo') return { nome: 'nuovo-dialogo' };
  if (scheda === 'dialoghi' && terzo) return { nome: 'modifica-dialogo', id: terzo };
  if (scheda === 'agenda' && terzo === 'nuovo') return { nome: 'nuovo-impegno' };
  if (scheda === 'agenda' && terzo) return { nome: 'modifica-impegno', id: terzo };
  return { nome: 'caregiver', scheda: SCHEDE.find((s) => s === scheda) ?? 'parole' };
}

export function hashDi(p: Percorso): string {
  switch (p.nome) {
    case 'home':
      return '#/';
    case 'sessione': {
      const tema = p.tema === undefined ? '' : `/${encodeURIComponent(p.tema)}`;
      return p.gruppo === undefined ? `#/sessione${tema}` : `#/gruppo/${p.gruppo}${tema}`;
    }
    case 'scegli-tema':
      return p.gruppo === undefined ? '#/tema' : `#/tema/${p.gruppo}`;
    case 'scegli-esercizio':
      return '#/esercizio';
    case 'progressi':
      return '#/progressi';
    case 'cammino':
      return '#/cammino';
    case 'caregiver':
      return `#/caregiver/${p.scheda}`;
    case 'nuova-parola':
      return '#/caregiver/parole/nuova';
    case 'modifica-parola':
      return `#/caregiver/parole/${encodeURIComponent(p.id)}`;
    case 'nuova-sequenza':
      return '#/caregiver/sequenze/nuova';
    case 'modifica-sequenza':
      return `#/caregiver/sequenze/${encodeURIComponent(p.id)}`;
    case 'nuova-frase':
      return '#/caregiver/frasi/nuova';
    case 'modifica-frase':
      return `#/caregiver/frasi/${encodeURIComponent(p.id)}`;
    case 'nuovo-dialogo':
      return '#/caregiver/dialoghi/nuovo';
    case 'modifica-dialogo':
      return `#/caregiver/dialoghi/${encodeURIComponent(p.id)}`;
    case 'nuovo-impegno':
      return '#/caregiver/agenda/nuovo';
    case 'modifica-impegno':
      return `#/caregiver/agenda/${encodeURIComponent(p.id)}`;
  }
}

type SceltePrima = Partial<Pick<Settings, 'themeChoice' | 'exerciseChoice'>>;

/**
 * «Allenati»: con la scelta dell'esercizio accesa si passa prima dai gruppi (HOME-5), con la
 * scelta del tema dalle schede dei temi (HOME-4).
 */
export function percorsoAllenati(s: SceltePrima | undefined): Percorso {
  if (s?.exerciseChoice) return { nome: 'scegli-esercizio' };
  return percorsoDopoIlGruppo(s, undefined);
}

/** Dopo il gruppo: il tema si chiede solo per «Tutto» e i gruppi di parole (K1). */
export function percorsoDopoIlGruppo(
  s: SceltePrima | undefined,
  gruppo: GruppoEsercizi | undefined,
): Percorso {
  const conGruppo = gruppo === undefined ? {} : { gruppo };
  return s?.themeChoice && usaIlTema(gruppo)
    ? { nome: 'scegli-tema', ...conGruppo }
    : { nome: 'sessione', ...conGruppo };
}

export function eAreaCaregiver(p: Percorso): boolean {
  return !['home', 'sessione', 'scegli-tema', 'scegli-esercizio', 'progressi', 'cammino'].includes(
    p.nome,
  );
}
