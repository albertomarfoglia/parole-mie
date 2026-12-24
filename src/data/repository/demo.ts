/**
 * Parole di prova (pacchetto dimostrativo, PRIV-3): si caricano e si tolgono dalla scheda
 * Parole, insieme alle sequenze di prova di «Metti in ordine». Si riconoscono dall'id fisso
 * `demo-<chiave>` (e `demo-seq-<chiave>`), così la base dati non cambia.
 * Togliendole si eliminano anche i loro progressi e tentativi.
 */
import { PAROLE_DEMO, PREFISSO_DEMO, type ParolaDemo } from '../../demo/parole';
import { SEQUENZE_DEMO, type SequenzaDemo } from '../../demo/sequenze';
import { progressoIniziale } from '../../domain/progresso';
import type { Media, Sequence, Theme, Word } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';

/** File di una parola di prova, già pronti da salvare. */
export interface FileDemo {
  immagine: Blob;
  parola: Blob;
  sillaba: Blob;
}

export type CaricaFile = (parola: ParolaDemo) => Promise<FileDemo>;

/** File dei passi di una sequenza di prova, in ordine. */
export type FileSequenzaDemo = { immagine: Blob; audio: Blob }[];

export type CaricaFileSequenza = (sequenza: SequenzaDemo) => Promise<FileSequenzaDemo>;

export function idSequenzaDemo(chiave: string): string {
  return `${PREFISSO_DEMO}seq-${chiave}`;
}

/**
 * Aggiunge le sequenze di prova di «Metti in ordine» che mancano (COG-3). Restituisce quante
 * ne ha aggiunte.
 */
export async function caricaSequenzeDemo(
  db: ParoleMieDB,
  caricaFile: CaricaFileSequenza,
): Promise<number> {
  const presenti = new Set(
    (await db.sequences.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[],
  );
  const mancanti = SEQUENZE_DEMO.filter((s) => !presenti.has(idSequenzaDemo(s.chiave)));
  const file = await Promise.all(mancanti.map(caricaFile));
  const media: Media[] = [];
  const sequenze: Sequence[] = mancanti.map((s, i) => {
    const id = idSequenzaDemo(s.chiave);
    const f = file[i] ?? [];
    return {
      id,
      title: s.titolo,
      steps: s.passi.map((p, n) => {
        const passo = f[n];
        if (!passo) throw new Error(`File mancanti per ${id}`);
        const base = `${id}-${n + 1}`;
        media.push(
          {
            id: `${base}-immagine`,
            kind: 'image',
            mime: passo.immagine.type,
            blob: passo.immagine,
          },
          { id: `${base}-audio`, kind: 'audio', mime: passo.audio.type, blob: passo.audio },
        );
        return { imageId: `${base}-immagine`, audioId: `${base}-audio`, label: p.etichetta };
      }),
    };
  });
  await db.transaction('rw', [db.sequences, db.media], async () => {
    await db.media.bulkPut(media);
    await db.sequences.bulkAdd(sequenze);
  });
  return sequenze.length;
}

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
          kind: p.tipo ?? 'noun',
          active: true,
          // Un millisecondo l'una dall'altra: negli elenchi restano nell'ordine del pacchetto.
          createdAt: now + i,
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
  const tabelle = [db.words, db.media, db.wordProgress, db.attempts, db.sequences];
  return db.transaction('rw', tabelle, async () => {
    // Con le parole vanno via anche le sequenze di prova, che usano media `demo-`.
    const sequenze = await db.sequences.where('id').startsWith(PREFISSO_DEMO).toArray();
    await db.sequences.bulkDelete(sequenze.map((s) => s.id));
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
        ...sequenze.flatMap((s) => s.steps.flatMap((p) => [p.imageId, p.audioId ?? ''])),
        ...((await db.media.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[]),
      ]),
    ]);
    await db.attempts.where('wordId').anyOf(ids).delete();
    await db.wordProgress.bulkDelete(ids);
    await db.words.bulkDelete(ids);
    return ids.length;
  });
}
