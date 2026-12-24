/**
 * Percorsi dell'app, letti dall'indirizzo dopo il «#» (es. `#/caregiver/parole/nuova`).
 * Il routing a hash funziona su GitHub Pages e offline senza configurazioni del server.
 */

export type Scheda = 'parole' | 'temi' | 'sequenze' | 'impostazioni' | 'backup';

export type Percorso =
  | { nome: 'home' }
  | { nome: 'sessione' }
  | { nome: 'progressi' }
  | { nome: 'cammino' }
  | { nome: 'caregiver'; scheda: Scheda }
  | { nome: 'nuova-parola' }
  | { nome: 'modifica-parola'; id: string }
  | { nome: 'nuova-sequenza' }
  | { nome: 'modifica-sequenza'; id: string };

const SCHEDE: readonly Scheda[] = ['parole', 'temi', 'sequenze', 'impostazioni', 'backup'];

export function leggiPercorso(hash: string): Percorso {
  const parti = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parti[0] === 'sessione') return { nome: 'sessione' };
  if (parti[0] === 'progressi') return { nome: 'progressi' };
  if (parti[0] === 'cammino') return { nome: 'cammino' };
  if (parti[0] !== 'caregiver') return { nome: 'home' };
  const [, scheda, terzo] = parti;
  if (scheda === 'parole' && terzo === 'nuova') return { nome: 'nuova-parola' };
  if (scheda === 'parole' && terzo) return { nome: 'modifica-parola', id: terzo };
  if (scheda === 'sequenze' && terzo === 'nuova') return { nome: 'nuova-sequenza' };
  if (scheda === 'sequenze' && terzo) return { nome: 'modifica-sequenza', id: terzo };
  return { nome: 'caregiver', scheda: SCHEDE.find((s) => s === scheda) ?? 'parole' };
}

export function hashDi(p: Percorso): string {
  switch (p.nome) {
    case 'home':
      return '#/';
    case 'sessione':
      return '#/sessione';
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
  }
}

export function eAreaCaregiver(p: Percorso): boolean {
  return !['home', 'sessione', 'progressi', 'cammino'].includes(p.nome);
}
