/** Voci registrate dal caregiver (parole, sillabe, complimenti), lette dalla base dati. */
import { getDb } from '../data/db';
import { leggiMedia } from '../data/repository/media';
import { riproduci } from './riproduttore';

/** Riproduce un audio salvato; se manca, si risolve subito (il testo resta a schermo). */
export async function riproduciMedia(id: string | undefined): Promise<void> {
  if (!id) return;
  const media = await leggiMedia(getDb(), id);
  if (media) await riproduci(media.blob);
}
