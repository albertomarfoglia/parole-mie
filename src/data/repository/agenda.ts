/**
 * Agenda illustrata (COG-4, decisione I8): impegni con ora, etichetta, foto e audio, per un
 * giorno o in alcuni giorni della settimana. Foto e audio non più usati si eliminano.
 */
import { minutiDiOrario } from '../../domain/promemoria';
import type { AgendaItem } from '../../domain/types';
import { nuovoId, type ParoleMieDB } from '../db';
import { eliminaMediaNonUsati, tabelleDeiMedia } from './media';

export type DatiImpegno = Omit<AgendaItem, 'id'>;

function mediaDi(i: AgendaItem | undefined): (string | undefined)[] {
  return [i?.imageId, i?.audioId];
}

/** Impegni in ordine di ora, poi di etichetta. */
export async function elencoImpegni(db: ParoleMieDB): Promise<AgendaItem[]> {
  const tutti = await db.agenda.toArray();
  return tutti.sort(
    (a, b) =>
      (minutiDiOrario(a.time) ?? 0) - (minutiDiOrario(b.time) ?? 0) ||
      a.label.localeCompare(b.label, 'it'),
  );
}

export async function leggiImpegno(db: ParoleMieDB, id: string): Promise<AgendaItem | undefined> {
  return db.agenda.get(id);
}

export async function aggiungiImpegno(db: ParoleMieDB, dati: DatiImpegno): Promise<AgendaItem> {
  const i: AgendaItem = { id: nuovoId(), ...dati };
  await db.agenda.add(i);
  return i;
}

export async function aggiornaImpegno(
  db: ParoleMieDB,
  id: string,
  dati: DatiImpegno,
): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.agenda.get(id);
    await db.agenda.put({ id, ...dati });
    await eliminaMediaNonUsati(db, mediaDi(prima));
  });
}

export async function eliminaImpegno(db: ParoleMieDB, id: string): Promise<void> {
  await db.transaction('rw', tabelleDeiMedia(db), async () => {
    const prima = await db.agenda.get(id);
    await db.agenda.delete(id);
    await eliminaMediaNonUsati(db, mediaDi(prima));
  });
}
