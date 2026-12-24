/** Voci registrate dal caregiver (parole, sillabe, complimenti), lette dalla base dati. */
import { getDb } from '../data/db';
import { leggiMedia } from '../data/repository/media';
import { decodifica } from './registratore';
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

/**
 * Come `riproduciMedia`, con la frazione ascoltata (0–1) a ogni fotogramma: serve a
 * evidenziare le parole in «Leggi insieme» (SCR-2). La durata si legge decodificando l'audio,
 * perché quella dei file registrati nel browser spesso non è nota prima della fine.
 */
export async function riproduciConAvanzamento(
  id: string | undefined,
  frazione: (f: number) => void,
): Promise<boolean> {
  if (!id) return true;
  const media = await leggiMedia(getDb(), id);
  if (!media) return true;
  const durata = await decodifica(media.blob)
    .then((d) => d.durata)
    .catch(() => 0);
  const fatto = await riproduci(media.blob, (secondi) => {
    if (durata > 0) frazione(Math.min(0.999, secondi / durata));
  });
  frazione(1);
  return fatto;
}
