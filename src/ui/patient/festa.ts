/**
 * Suoni e voci del feedback (FB-3): suono morbido, coriandoli, complimento di famiglia.
 * Senza complimenti registrati si usa «Brava!»/«Bravo!» della voce sintetica (decisione E4).
 */
import { diciEtichetta } from '../../audio/etichette';
import { suonoFesta, suonoMorbido } from '../../audio/suoni';
import { riproduciMedia } from '../../audio/voci';
import { scegliComplimento, type LivelloFeedback } from '../../domain/feedback';
import type { Settings } from '../../domain/types';
import { coriandoli } from './coriandoli';

export type ContestoFesta = Pick<Settings, 'soundsOn' | 'praiseAudioIds' | 'patientGender'>;

let ultimoComplimento: string | undefined;

/** Suono e animazione subito, senza aspettare. */
export function avviaFesta(livello: LivelloFeedback, contesto: ContestoFesta): void {
  if (livello === 'piccolo') {
    if (contesto.soundsOn) suonoMorbido();
    return;
  }
  if (contesto.soundsOn) suonoFesta();
  coriandoli(livello);
}

/** Il complimento a voce, alla fine della sequenza audio. */
export async function diciComplimento(contesto: ContestoFesta): Promise<void> {
  const id = scegliComplimento(contesto.praiseAudioIds, ultimoComplimento);
  if (id) {
    ultimoComplimento = id;
    await riproduciMedia(id);
  } else {
    await diciEtichetta(contesto.patientGender === 'm' ? 'bravo' : 'brava');
  }
}
