/** Voci registrate dal caregiver (parole, sillabe, complimenti), lette dalla base dati. */
import { getDb } from '../data/db';
import { leggiMedia } from '../data/repository/media';
import { riproduci } from './riproduttore';

/**
 * Riproduce un audio salvato; se manca, si risolve subito con `true` (il testo resta a
 * schermo). `false` se è stato interrotto da un altro audio (vedi `riproduci`).
 */
export async function riproduciMedia(id: string | undefined): Promise<boolean> {
  if (!id) return true;
  const media = await leggiMedia(getDb(), id);
  return media ? riproduci(media.blob) : true;
}
