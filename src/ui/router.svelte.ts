import { hashDi, leggiPercorso, type Percorso } from './percorso';

/** Percorso attuale, aggiornato a ogni cambio dell'indirizzo (anche col tasto indietro). */
export const router = $state<{ percorso: Percorso }>({ percorso: leggiPercorso(location.hash) });

window.addEventListener('hashchange', () => {
  router.percorso = leggiPercorso(location.hash);
});

export function vai(p: Percorso): void {
  const hash = hashDi(p);
  if (location.hash === hash) router.percorso = p;
  else location.hash = hash;
}

/** Sostituisce la voce attuale della cronologia: il tasto indietro non ci ritorna. */
export function sostituisci(p: Percorso): void {
  history.replaceState(null, '', hashDi(p));
  router.percorso = p;
}
