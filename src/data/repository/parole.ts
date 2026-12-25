import { progressoIniziale } from '../../domain/progresso';
import { sillaba, sillabeCoerenti } from '../../domain/sillabe';
import { allineaAudioSillabe, audioSillabeTolti, idAudioSillabe } from '../../domain/sillabeAudio';
import type { Sentence, Word } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';
import { eliminaMediaNonUsati, tabelleDeiMedia } from './media';
import { ricalcolaParola } from './progressi';

/** Dati per una parola nuova; se mancano, le sillabe si propongono in automatico (SYL-1). */
export type NuovaParola = Omit<Word, 'id' | 'createdAt' | 'syllables'> & { syllables?: string[] };
export type ModificheParola = Partial<Omit<Word, 'id' | 'createdAt'>>;

export class SillabeNonValide extends Error {
  constructor(testo: string, sillabe: readonly string[]) {
    super(`Le sillabe «${sillabe.join('-')}» non ricompongono «${testo}»`);
    this.name = 'SillabeNonValide';
  }
}

function verificaSillabe(w: Pick<Word, 'text' | 'syllables'>): void {
  if (!sillabeCoerenti(w.text, w.syllables)) throw new SillabeNonValide(w.text, w.syllables);
}

export async function aggiungiParola(
  db: ParoleMieDB,
  dati: NuovaParola,
  now: number = Date.now(),
): Promise<Word> {
  const parola: Word = {
    ...dati,
    syllables: dati.syllables ?? sillaba(dati.text),
    id: nuovoId(),
    createdAt: now,
  };
  verificaSillabe(parola);
  await db.transaction('rw', [db.words, db.wordProgress, db.settings], async () => {
    const { enabledExercises } = await leggiImpostazioni(db);
    await db.words.add(parola);
    await db.wordProgress.put(progressoIniziale(parola.id, enabledExercises));
  });
  return parola;
}

/** Se cambia il testo e non arrivano sillabe nuove, le sillabe si ripropongono. */
export async function aggiornaParola(
  db: ParoleMieDB,
  id: string,
  modifiche: ModificheParola,
): Promise<Word> {
  return db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.words.get(id);
    if (!prima) throw new Error(`Parola ${id} inesistente`);
    const testoCambiato = modifiche.text !== undefined && modifiche.text !== prima.text;
    const dopo: Word = {
      ...prima,
      ...modifiche,
      syllables:
        modifiche.syllables ??
        (testoCambiato ? sillaba(modifiche.text ?? prima.text) : prima.syllables),
    };
    // Se le sillabe cambiano e chi modifica non manda le registrazioni nuove, restano solo
    // quelle delle sillabe rimaste uguali (decisione J7).
    if (modifiche.audioSyllableIds === undefined && prima.audioSyllableIds) {
      dopo.audioSyllableIds = allineaAudioSillabe(
        prima.syllables,
        dopo.syllables,
        prima.audioSyllableIds,
      );
    }
    verificaSillabe(dopo);
    await db.words.put(dopo);
    // Una foto o un audio sostituiti non servono più.
    await eliminaMediaNonUsati(db, [
      prima.imageId,
      prima.audioWordId,
      prima.audioFirstSyllableId,
      prima.videoId,
      ...audioSillabeTolti(prima.audioSyllableIds, dopo.audioSyllableIds),
    ]);
    return dopo;
  });
}

/** Disattivare è reversibile (CARE-3): la parola esce dalle sessioni ma resta con i suoi progressi. */
export async function impostaAttiva(db: ParoleMieDB, id: string, active: boolean): Promise<void> {
  await db.words.update(id, { active });
}

/** La frase senza la parola tra le foto sbagliate (I3). */
export function senzaAlternativa(f: Sentence, id: string): Sentence {
  return {
    ...f,
    agentFoilIds: (f.agentFoilIds ?? []).filter((x) => x !== id),
    objectFoilIds: (f.objectFoilIds ?? []).filter((x) => x !== id),
  };
}

/**
 * Elimina la parola, il suo progresso e i media che nessun altro usa.
 * I tentativi restano: sono lo storico per il report del logopedista (CARE-6).
 */
export async function eliminaParola(db: ParoleMieDB, id: string): Promise<void> {
  await db.transaction('rw', [...tabelleDeiMedia(db), db.wordProgress], async () => {
    const parola = await db.words.get(id);
    if (!parola) return;
    await db.words.delete(id);
    await db.wordProgress.delete(id);
    // Una frase di «Chi fa cosa» senza una delle sue parole non si può più usare (I3); se la
    // parola era solo una foto sbagliata, si toglie da lì e la frase resta.
    const tutte = await db.sentences.toArray();
    const frasi = tutte.filter((f) => [f.verbId, f.agentId, f.objectId].includes(id));
    await db.sentences.bulkDelete(frasi.map((f) => f.id));
    const conAlternativa = tutte.filter(
      (f) =>
        !frasi.includes(f) && [...(f.agentFoilIds ?? []), ...(f.objectFoilIds ?? [])].includes(id),
    );
    await db.sentences.bulkPut(conAlternativa.map((f) => senzaAlternativa(f, id)));
    await eliminaMediaNonUsati(db, [
      ...frasi.map((f) => f.audioId),
      parola.imageId,
      parola.audioWordId,
      parola.audioFirstSyllableId,
      parola.videoId,
      ...idAudioSillabe(parola),
    ]);
  });
}

export async function leggiParola(db: ParoleMieDB, id: string): Promise<Word | undefined> {
  return db.words.get(id);
}

/** Parole attive, dalla più vecchia. `active` non è indicizzabile: si filtra in memoria (D6). */
export async function paroleAttive(db: ParoleMieDB): Promise<Word[]> {
  return (await db.words.orderBy('createdAt').toArray()).filter((w) => w.active);
}

export async function tutteLeParole(db: ParoleMieDB): Promise<Word[]> {
  return db.words.orderBy('createdAt').toArray();
}

export async function paroleDelTema(db: ParoleMieDB, themeId: string): Promise<Word[]> {
  return (await db.words.where('themeId').equals(themeId).toArray()).sort(
    (a, b) => a.createdAt - b.createdAt,
  );
}

export { ricalcolaParola };
