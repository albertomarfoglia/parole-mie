# Changelog

Tutte le modifiche rilevanti al progetto. Formato ispirato a [Keep a Changelog](https://keepachangelog.com/it/1.1.0/).

## [Non rilasciato]

### Aggiunto
- Specifica dei requisiti (`docs/SPEC.md`), istruzioni per Claude Code (`CLAUDE.md`), prompt per milestone (`docs/PROMPTS.md`).
- **M0 · Scheletro del progetto**
  - Vite 8 + Svelte 5 + TypeScript 6 in modalità strict; ESLint, Prettier e svelte-check in `npm run lint` (CODE-1).
  - PWA con vite-plugin-pwa: precache completa di codice, font e icone, funziona in modalità aereo; la nuova versione si attiva alla riapertura dell'app, senza ricariche durante l'uso (PERF-1).
  - Regole ESLint che vietano `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, URL remoti e Web Speech API nel codice dell'app (PRIV-1).
  - Font Atkinson Hyperlegible incluso nel bundle (A11Y-3, PRIV-1).
  - Base dati Dexie con lo schema della sezione 11, migrazioni versionate e `SCHEMA_VERSION`; richiesta di archiviazione persistente (PRIV-2).
  - Hook pre-commit e controllo in CI contro i file di `content/` e i backup (PRIV-3).
  - Testi in `src/i18n/it.ts` e colori come token del tema, con test su contrasto e assenza di rosso (CODE-3, A11Y-4).
  - Componenti `BigButton` e `ProgressRing` (A11Y-1, A11Y-2, A11Y-5) e pagina segnaposto.
  - Test Vitest (tema, testi, schema e migrazioni, componenti) e Playwright (offline, nessuna richiesta esterna, bersagli ≥ 72 px), in orizzontale e verticale.
  - GitHub Actions: controlli su ogni pull request, pubblicazione su GitHub Pages solo dai push su `main`.
  - Struttura delle cartelle della sezione 10.
  - Verifica: installazione e apertura offline provate in locale con Chrome; la prova sul tablet Android in modalità aereo si fa dopo la pubblicazione su GitHub Pages.

- **M1.1 · Dominio e dati**
  - `src/domain/`: giorni in ora locale; scheduler Leitner a 5 scatole, mosso solo da «Dillo tu» (NAME-6); livelli adattivi per esercizio, sopra l'85% / sotto il 60% su 10 tentativi senza aiuti (EX-2, EX-3); tempo attivo che esclude le pause oltre 60 s e la «Pausa», minuti di oggi e della settimana, ore verso le 50, giorni di pratica da 5 minuti (PROG-1, HOME-3); parole conquistate in 3 giorni senza aiuto (PROG-2); gradini della scala con quelli senza esercizio attivo saltati (PATH-1); ricalcolo di `WordProgress` dai tentativi; impostazioni predefinite della fase 1 (CARE-5).
  - Sillabazione italiana con 121 casi di test, comprese doppie, gl, gn, sc, dittonghi, trittonghi e iati, ed eccezioni per gli iati senza accento scritto (SYL-1).
  - `src/data/repository/`: parole (sillabe proposte e verificate, media eliminati se non usati, tentativi conservati), temi, media, tentativi con aggiornamento del progresso nella stessa transazione e segnale di nuova conquista, sessioni, impostazioni (EX-1, NAME-4, CARE-3).
- Verifica di M0: installazione e apertura in modalità aereo riuscite sul tablet Android.

### Modificato
- SPEC A11Y-4: contrasto ≥ 4,5:1 per il testo grande e ≥ 3:1 per le icone, con le tonalità derivate del tema (decisione D1).
- SPEC §11: le tabelle Dexie sono otto, non sette; i booleani si filtrano in memoria (D5, D6).
