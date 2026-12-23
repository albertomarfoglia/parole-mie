# CLAUDE.md — Parole Mie

App PWA offline per la riabilitazione dell'afasia post-ictus, usata in autonomia su un tablet Android da una persona con afasia grave, con un caregiver che prepara i contenuti.

**La specifica completa è in `docs/SPEC.md`.** Leggila prima di ogni attività. Le schermate di riferimento sono in `docs/mockups/`. Cita sempre gli ID dei requisiti (es. `NAME-2`, `FB-3`) nei piani e nei messaggi di commit.

## Come lavorare

- Lavora **una milestone alla volta** (sezione 12 di SPEC.md). Prima di scrivere codice proponi un piano: file da creare o modificare, dipendenze con la loro licenza, test. Aspetta l'approvazione.
- A fine attività: `npm run lint`, `npm run test`, `npm run build` devono passare. Aggiorna `docs/CHANGELOG.md`.
- Se trovi un requisito ambiguo o in contraddizione, **chiedi** invece di inventare. Se la specifica va cambiata, proponi la modifica a SPEC.md.
- Commit piccoli e descrittivi, in italiano, con gli ID dei requisiti.

## Git e pull request (una PR per milestone)

- Lavora sempre sul branch della milestone corrente (`milestone/m0`, `milestone/m1`, …). Se non esiste, chiedimi prima di crearlo.
- Fai commit locali piccoli e frequenti su quel branch. **Non fare push e non aprire pull request di tua iniziativa.**
- Non creare branch secondari per singole funzioni o correzioni: tutte le sessioni di una milestone lavorano sullo stesso branch.
- A fine milestone, solo quando te lo chiedo: fai push del branch e apri **un'unica pull request verso `main`**, con il riepilogo dei requisiti implementati (ID della SPEC) e l'esito di lint, test e build.
- La pubblicazione su GitHub Pages parte solo dai push su `main`, mai dai branch di milestone.

## Regole vincolanti

- **Solo open-source**, con licenza compatibile con GPL-3.0-or-later. Ogni nuova dipendenza va elencata con la sua licenza nel README.
- **Nessuna richiesta di rete a runtime**: niente CDN, analytics, font remoti, Web Speech API o servizi cloud. Tutto deve funzionare in modalità aereo.
- **Nessun dato personale nel repository**: `content/` è in `.gitignore`; per sviluppo e test usa solo il pacchetto dimostrativo in `src/demo/` (e i disegni originali in `tests/fixtures/`).
- **Logica di dominio** in `src/domain/` come funzioni pure, con test Vitest (scheduler Leitner, livelli adattivi, minuti attivi, parole conquistate, gradini della scala, generatore di sessione, sillabazione italiana).
- **Testi dell'interfaccia** solo in `src/i18n/it.ts`, mai scritti direttamente nei componenti.

## Regole di interfaccia (paziente)

- Bersagli tattili ≥ 72 px, spaziatura ≥ 24 px; testo ≥ 28 px, parola target ≥ 48 px; font Atkinson Hyperlegible incluso nel bundle.
- Una sola azione principale per schermata. Niente swipe, doppio tocco, pressione prolungata o trascinamento.
- Ogni azione: icona + al massimo 1–2 parole; i pulsanti non leggono la loro etichetta, l'audio è il risultato dell'azione.
- **Mai** rosso, suoni di errore, timer, vite, punteggi negativi o conteggi di errori mostrati alla paziente.
- Dopo ogni tentativo mostra e fai sentire la risposta giusta (FB-1). Chiudi ogni sessione con un successo (FB-5).
- Colori: verde-acqua `#0F7C6E` per successo e azioni principali, arancio `#E8901F` per aiuti e stelle, blu `#3E7BC4` per ascolto, viola `#7A4FB0` per il modulo cognitivo, sfondo `#F3F5F7`, testo `#1B2430`.

## Comandi

- `npm run dev` — server di sviluppo
- `npm run build` — build di produzione
- `npm run preview` — anteprima della build
- `npm run test` — test unitari (Vitest)
- `npm run test:e2e` — test end-to-end (Playwright)
- `npm run lint` — lint e controllo formattazione
