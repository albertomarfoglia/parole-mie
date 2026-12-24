import type { Media } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';

/** Salva foto, audio o video come Blob nella base dati (§11): il backup resta un unico file. */
export async function salvaMedia(db: ParoleMieDB, kind: Media['kind'], blob: Blob): Promise<Media> {
  const media: Media = { id: nuovoId(), kind, mime: blob.type || 'application/octet-stream', blob };
  await db.media.add(media);
  return media;
}

export async function leggiMedia(db: ParoleMieDB, id: string): Promise<Media | undefined> {
  return db.media.get(id);
}

export async function eliminaMedia(db: ParoleMieDB, id: string): Promise<void> {
  await db.media.delete(id);
}

/** Media ancora usati da parole, temi, sequenze o impostazioni (saluto, complimenti, sorprese). */
export async function mediaInUso(db: ParoleMieDB): Promise<Set<string>> {
  const [parole, temi, sequenze, impostazioni] = await Promise.all([
    db.words.toArray(),
    db.themes.toArray(),
    db.sequences.toArray(),
    db.settings.toArray(),
  ]);
  const ids = [
    ...parole.flatMap((w) => [w.imageId, w.audioWordId, w.audioFirstSyllableId, w.videoId]),
    ...temi.map((t) => t.imageId),
    ...sequenze.flatMap((s) => s.steps.flatMap((p) => [p.imageId, p.audioId])),
    ...impostazioni.flatMap((s) => [
      s.greetingAudioId,
      ...s.praiseAudioIds,
      // Un record salvato prima di M2 non ha ancora le sorprese (FB-7).
      ...((s as Partial<typeof s>).surprises ?? []).map((x) => x.mediaId),
    ]),
  ];
  return new Set(ids.filter((id): id is string => id !== undefined && id !== ''));
}

/** Elimina i media indicati che nessuno usa più. */
export async function eliminaMediaNonUsati(
  db: ParoleMieDB,
  candidati: readonly (string | undefined)[],
): Promise<void> {
  const inUso = await mediaInUso(db);
  const daEliminare = candidati.filter((id): id is string => id !== undefined && !inUso.has(id));
  await db.media.bulkDelete(daEliminare);
}
