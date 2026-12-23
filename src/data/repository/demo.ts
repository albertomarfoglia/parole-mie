/**
 * Parole di prova (pacchetto dimostrativo, PRIV-3): si caricano e si tolgono dalla scheda
 * Parole. Si riconoscono dall'id fisso `demo-<chiave>`, così la base dati non cambia.
 * Togliendole si eliminano anche i loro progressi e tentativi.
 */
import { PAROLE_DEMO, PREFISSO_DEMO, type ParolaDemo } from '../../demo/parole';
import { progressoIniziale } from '../../domain/progresso';
import type { Media, Theme, Word } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';

/** File di una parola di prova, già pronti da salvare. */
export interface FileDemo {
  immagine: Blob;
  parola: Blob;
  sillaba: Blob;
}

export type CaricaFile = (parola: ParolaDemo) => Promise<FileDemo>;

export function idParolaDemo(chiave: string): string {
  return `${PREFISSO_DEMO}${chiave}`;
}

export function eParolaDemo(id: string): boolean {
  return id.startsWith(PREFISSO_DEMO);
}

export async function ciSonoParoleDemo(db: ParoleMieDB): Promise<boolean> {
  return (await db.words.where('id').startsWith(PREFISSO_DEMO).count()) > 0;
}

/**
 * Aggiunge le parole di prova che mancano, nei temi con il nome giusto: se un tema è stato
 * rinominato o eliminato, si ricrea. Restituisce quante parole ha aggiunto.
 */
export async function caricaParoleDemo(
  db: ParoleMieDB,
  nomiTemi: readonly string[],
  caricaFile: CaricaFile,
  now: number = Date.now(),
): Promise<number> {
  const presenti = new Set(
    (await db.words.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[],
  );
  const mancanti = PAROLE_DEMO.filter((p) => !presenti.has(idParolaDemo(p.chiave)));
  // I file si preparano fuori dalla transazione: IndexedDB non aspetta altre promesse.
  const file = await Promise.all(mancanti.map(caricaFile));

  await db.transaction(
    'rw',
    [db.words, db.media, db.themes, db.wordProgress, db.settings],
    async () => {
      const { enabledExercises } = await leggiImpostazioni(db);
      const temi = await db.themes.toArray();
      const temaPerNome = new Map(temi.map((t) => [t.name, t.id]));
      let ordine = temi.reduce((m, t) => Math.max(m, t.order + 1), 0);
      const nuoviTemi: Theme[] = [];
      function temaDi(p: ParolaDemo): string {
        const nome = nomiTemi[p.tema] ?? nomiTemi[0] ?? '';
        let id = temaPerNome.get(nome);
        if (!id) {
          id = nuovoId();
          temaPerNome.set(nome, id);
          nuoviTemi.push({ id, name: nome, order: ordine++ });
        }
        return id;
      }

      const media: Media[] = [];
      const parole: Word[] = [];
      mancanti.forEach((p, i) => {
        const f = file[i] as FileDemo;
        const id = idParolaDemo(p.chiave);
        media.push(
          { id: `${id}-immagine`, kind: 'image', mime: f.immagine.type, blob: f.immagine },
          { id: `${id}-parola`, kind: 'audio', mime: f.parola.type, blob: f.parola },
          { id: `${id}-sillaba`, kind: 'audio', mime: f.sillaba.type, blob: f.sillaba },
        );
        parole.push({
          id,
          text: p.testo,
          syllables: [...p.sillabe],
          themeId: temaDi(p),
          imageId: `${id}-immagine`,
          audioWordId: `${id}-parola`,
          audioFirstSyllableId: `${id}-sillaba`,
          kind: 'noun',
          active: true,
          createdAt: now,
        });
      });

      await db.themes.bulkAdd(nuoviTemi);
      await db.media.bulkPut(media);
      await db.words.bulkAdd(parole);
      await db.wordProgress.bulkPut(parole.map((w) => progressoIniziale(w.id, enabledExercises)));
    },
  );
  return mancanti.length;
}

/**
 * Toglie le parole di prova con i loro media, progressi e tentativi. Se il caregiver ha
 * sostituito una foto o un audio con uno suo, anche quel file va via con la parola.
 */
export async function togliParoleDemo(db: ParoleMieDB): Promise<number> {
  return db.transaction('rw', [db.words, db.media, db.wordProgress, db.attempts], async () => {
    const parole = await db.words.where('id').startsWith(PREFISSO_DEMO).toArray();
    const ids = parole.map((w) => w.id);
    const mediaIds = parole.flatMap((w) =>
      [w.imageId, w.audioWordId, w.audioFirstSyllableId, w.videoId].filter(
        (m): m is string => m !== undefined,
      ),
    );
    await db.media.bulkDelete([
      ...new Set([
        ...mediaIds,
        ...((await db.media.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[]),
      ]),
    ]);
    await db.attempts.where('wordId').anyOf(ids).delete();
    await db.wordProgress.bulkDelete(ids);
    await db.words.bulkDelete(ids);
    return ids.length;
  });
}
