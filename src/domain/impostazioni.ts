/** Impostazioni predefinite (CARE-5), al primo avvio e per completare dati parziali. */
import type { Settings } from './types';

export function impostazioniPredefinite(): Settings {
  return {
    /** Vuoto = PIN non ancora scelto: lo sceglie il caregiver al primo accesso (M1.2). */
    pinHash: '',
    patientName: '',
    patientGender: 'f',
    dailyGoalMin: 15,
    sessionSize: 10,
    hintsEnabled: true,
    defaultHintMode: 'prova',
    // Fase 1 del programma (§7.3).
    enabledExercises: ['ASC', 'NOM'],
    phase: 1,
    praiseAudioIds: [],
    soundsOn: true,
    // ASR spento di default, soglia prudente (§14).
    asrEnabled: false,
    asrThreshold: 0.8,
    // COG-5: gli esercizi cognitivi aspettano il parere del professionista.
    cogApproved: false,
    moodEnabled: true,
    themeChoice: false,
    exerciseChoice: false,
    surprises: [],
  };
}

export function pinImpostato(s: Pick<Settings, 'pinHash'>): boolean {
  return s.pinHash !== '';
}

/** Completa con i valori predefiniti un record salvato da una versione precedente. */
export function completaImpostazioni(salvate: Partial<Settings> | undefined): Settings {
  return { ...impostazioniPredefinite(), ...salvate };
}
