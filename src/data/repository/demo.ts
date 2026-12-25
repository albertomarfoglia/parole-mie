/**
 * Parole di prova (pacchetto dimostrativo, PRIV-3): si caricano e si tolgono dalla scheda
 * Parole, insieme alle sequenze di prova di «Metti in ordine». Si riconoscono dall'id fisso
 * `demo-<chiave>` (e `demo-seq-<chiave>`), così la base dati non cambia.
 * Togliendole si eliminano anche i loro progressi e tentativi.
 */
import { chiaveAudioSillaba, PAROLE_DEMO, PREFISSO_DEMO, type ParolaDemo } from '../../demo/parole';
import { idAudioSillabe } from '../../domain/sillabeAudio';
import { DIALOGHI_DEMO, FRASI_DEMO, type DialogoDemo, type FraseDemo } from '../../demo/frasi';
import { SEQUENZE_DEMO, type SequenzaDemo } from '../../demo/sequenze';
import { progressoIniziale } from '../../domain/progresso';
import type { Dialogue, Media, Sentence, Sequence, Theme, Word } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { leggiImpostazioni } from './impostazioni';

/** File di una parola di prova, già pronti da salvare. */
export interface FileDemo {
  immagine: Blob;
  parola: Blob;
  sillaba: Blob;
  /** Le sillabe dopo la prima, nell'ordine della parola (decisione J7); facoltative. */
  altreSillabe?: Blob[];
}

export type CaricaFile = (parola: ParolaDemo) => Promise<FileDemo>;

/** File dei passi di una sequenza di prova, in ordine. */
export type FileSequenzaDemo = { immagine: Blob; audio: Blob }[];

export type CaricaFileSequenza = (sequenza: SequenzaDemo) => Promise<FileSequenzaDemo>;

/** File preparati insieme: pochi alla volta, perché ogni foto occupa una tela da 1024 px. */
export const FILE_INSIEME = 4;

/** Come `Promise.all(elenco.map(prepara))`, ma con al massimo `FILE_INSIEME` in corso. */
export async function aQuattroAllaVolta<T, R>(
  elenco: readonly T[],
  prepara: (x: T) => Promise<R>,
): Promise<R[]> {
  const risultati: R[] = new Array<R>(elenco.length);
  let prossimo = 0;
  const lavora = async (): Promise<void> => {
    while (prossimo < elenco.length) {
      const i = prossimo++;
      risultati[i] = await prepara(elenco[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(FILE_INSIEME, elenco.length) }, lavora));
  return risultati;
}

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
  const file = await aQuattroAllaVolta(mancanti, caricaFile);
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

export type CaricaAudioFrase = (frase: FraseDemo) => Promise<Blob>;

/** Foto della scena e audio delle battute di un dialogo di prova, in ordine. */
export interface FileDialogoDemo {
  immagine: Blob;
  battute: Blob[];
}

export type CaricaFileDialogo = (dialogo: DialogoDemo) => Promise<FileDialogoDemo>;

export function idFraseDemo(chiave: string): string {
  return `${PREFISSO_DEMO}frase-${chiave}`;
}

export function idDialogoDemo(chiave: string): string {
  return `${PREFISSO_DEMO}dialogo-${chiave}`;
}

/**
 * Aggiunge le frasi di prova di «Chi fa cosa» che mancano (EX-FRA, decisione I9), solo se le
 * loro tre parole di prova ci sono ancora. Restituisce quante ne ha aggiunte.
 */
export async function caricaFrasiDemo(
  db: ParoleMieDB,
  caricaAudio: CaricaAudioFrase,
): Promise<number> {
  const presenti = new Set(
    (await db.sentences.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[],
  );
  const parole = new Set(
    (await db.words.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[],
  );
  const mancanti = FRASI_DEMO.filter(
    (f) =>
      !presenti.has(idFraseDemo(f.chiave)) &&
      [f.chi, f.azione, f.cosa, ...f.nonLoFa, ...f.nonCentra].every((c) =>
        parole.has(idParolaDemo(c)),
      ),
  );
  const audio = await aQuattroAllaVolta(mancanti, caricaAudio);
  const media: Media[] = [];
  const frasi: Sentence[] = mancanti.map((f, i) => {
    const id = idFraseDemo(f.chiave);
    const blob = audio[i] as Blob;
    media.push({ id: `${id}-audio`, kind: 'audio', mime: blob.type, blob });
    return {
      id,
      verbId: idParolaDemo(f.azione),
      agentId: idParolaDemo(f.chi),
      objectId: idParolaDemo(f.cosa),
      text: f.testo,
      audioId: `${id}-audio`,
      agentFoilIds: f.nonLoFa.map(idParolaDemo),
      objectFoilIds: f.nonCentra.map(idParolaDemo),
    };
  });
  await db.transaction('rw', [db.sentences, db.media], async () => {
    await db.media.bulkPut(media);
    await db.sentences.bulkAdd(frasi);
  });
  return frasi.length;
}

/** Aggiunge i dialoghi di prova che mancano (EX-DIA, decisione I9). */
export async function caricaDialoghiDemo(
  db: ParoleMieDB,
  caricaFile: CaricaFileDialogo,
): Promise<number> {
  const presenti = new Set(
    (await db.dialogues.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[],
  );
  const mancanti = DIALOGHI_DEMO.filter((d) => !presenti.has(idDialogoDemo(d.chiave)));
  const file = await aQuattroAllaVolta(mancanti, caricaFile);
  const media: Media[] = [];
  const dialoghi: Dialogue[] = mancanti.map((d, i) => {
    const id = idDialogoDemo(d.chiave);
    const f = file[i] as FileDialogoDemo;
    media.push({ id: `${id}-immagine`, kind: 'image', mime: f.immagine.type, blob: f.immagine });
    return {
      id,
      title: d.titolo,
      imageId: `${id}-immagine`,
      lines: d.battute.map((b, n) => {
        const blob = f.battute[n];
        if (!blob) throw new Error(`Audio mancante per ${id}`);
        media.push({ id: `${id}-${n + 1}`, kind: 'audio', mime: blob.type, blob });
        return { who: b.chi, text: b.testo, audioId: `${id}-${n + 1}` };
      }),
    };
  });
  await db.transaction('rw', [db.dialogues, db.media], async () => {
    await db.media.bulkPut(media);
    await db.dialogues.bulkAdd(dialoghi);
  });
  return dialoghi.length;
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
  const file = await aQuattroAllaVolta(mancanti, caricaFile);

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
      const sillabeSalvate = new Set<string>();
      const parole: Word[] = [];
      mancanti.forEach((p, i) => {
        const f = file[i] as FileDemo;
        const id = idParolaDemo(p.chiave);
        media.push(
          { id: `${id}-immagine`, kind: 'image', mime: f.immagine.type, blob: f.immagine },
          { id: `${id}-parola`, kind: 'audio', mime: f.parola.type, blob: f.parola },
          { id: `${id}-sillaba`, kind: 'audio', mime: f.sillaba.type, blob: f.sillaba },
        );
        // Le altre sillabe hanno un file per sillaba, condiviso fra le parole di prova.
        const altre = f.altreSillabe?.map((blob, k) => {
          const idSillaba = `${PREFISSO_DEMO}${chiaveAudioSillaba(p.sillabe[k + 1] ?? '')}`;
          if (!sillabeSalvate.has(idSillaba)) {
            sillabeSalvate.add(idSillaba);
            media.push({ id: idSillaba, kind: 'audio', mime: blob.type, blob });
          }
          return idSillaba;
        });
        parole.push({
          id,
          text: p.testo,
          syllables: [...p.sillabe],
          themeId: temaDi(p),
          imageId: `${id}-immagine`,
          audioWordId: `${id}-parola`,
          audioFirstSyllableId: `${id}-sillaba`,
          ...(altre && altre.length > 0 ? { audioSyllableIds: [null, ...altre] } : {}),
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
  const tabelle = [
    db.words,
    db.media,
    db.wordProgress,
    db.attempts,
    db.sequences,
    db.sentences,
    db.dialogues,
  ];
  return db.transaction('rw', tabelle, async () => {
    // Con le parole vanno via anche sequenze, frasi e dialoghi di prova, che usano media
    // `demo-`, e le frasi del caregiver costruite con le parole di prova.
    const sequenze = await db.sequences.where('id').startsWith(PREFISSO_DEMO).toArray();
    await db.sequences.bulkDelete(sequenze.map((s) => s.id));
    const dialoghi = await db.dialogues.where('id').startsWith(PREFISSO_DEMO).toArray();
    await db.dialogues.bulkDelete(dialoghi.map((d) => d.id));
    const tutte = await db.sentences.toArray();
    const frasi = tutte.filter((f) => [f.id, f.verbId, f.agentId, f.objectId].some(eParolaDemo));
    await db.sentences.bulkDelete(frasi.map((f) => f.id));
    // Le frasi del caregiver perdono le foto sbagliate che erano parole di prova (I3).
    await db.sentences.bulkPut(
      tutte
        .filter(
          (f) =>
            !frasi.includes(f) &&
            [...(f.agentFoilIds ?? []), ...(f.objectFoilIds ?? [])].some(eParolaDemo),
        )
        .map((f) => ({
          ...f,
          agentFoilIds: (f.agentFoilIds ?? []).filter((x) => !eParolaDemo(x)),
          objectFoilIds: (f.objectFoilIds ?? []).filter((x) => !eParolaDemo(x)),
        })),
    );
    const parole = await db.words.where('id').startsWith(PREFISSO_DEMO).toArray();
    const ids = parole.map((w) => w.id);
    const mediaIds = parole.flatMap((w) =>
      [w.imageId, w.audioWordId, w.audioFirstSyllableId, w.videoId, ...idAudioSillabe(w)].filter(
        (m): m is string => m !== undefined,
      ),
    );
    await db.media.bulkDelete([
      ...new Set([
        ...mediaIds,
        ...sequenze.flatMap((s) => s.steps.flatMap((p) => [p.imageId, p.audioId ?? ''])),
        ...dialoghi.flatMap((d) => [d.imageId ?? '', ...d.lines.map((b) => b.audioId ?? '')]),
        ...frasi.map((f) => f.audioId ?? ''),
        ...((await db.media.where('id').startsWith(PREFISSO_DEMO).primaryKeys()) as string[]),
      ]),
    ]);
    await db.attempts.where('wordId').anyOf(ids).delete();
    await db.wordProgress.bulkDelete(ids);
    await db.words.bulkDelete(ids);
    return ids.length;
  });
}
