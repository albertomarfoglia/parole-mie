/**
 * Etichette parlate dei pulsanti della paziente (A11Y-1, decisione E3).
 * I file sono generati in sviluppo con Piper e inclusi nella cache offline (PERF-1):
 * nessuna sintesi vocale sul tablet, nessuna richiesta di rete.
 */
import type { EtichettaParlata } from '../i18n/it';
import { riproduci } from './riproduttore';

export const CARTELLA_ETICHETTE = 'audio/ui';

export function urlEtichetta(chiave: EtichettaParlata): string {
  return `${import.meta.env.BASE_URL}${CARTELLA_ETICHETTE}/${chiave}.opus`;
}

export function diciEtichetta(chiave: EtichettaParlata): Promise<boolean> {
  return riproduci(urlEtichetta(chiave));
}
