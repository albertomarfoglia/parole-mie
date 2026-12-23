# Prompt per Claude Code

Prompt pronti da incollare in Claude Code, una milestone alla volta. Avvia Claude Code nella cartella del progetto (`claude`). Prima di ogni milestone, assicurati che quella precedente abbia superato la verifica (SPEC.md, sezione 12).

Schema di ogni sessione: **piano → tua approvazione → codice → lint/test/build → commit sul branch della milestone**.

Flusso git: **una pull request per milestone**.

1. All'inizio della milestone crea il branch: `git switch main && git pull && git switch -c milestone/mX`.
2. Tutte le sessioni di quella milestone fanno commit su quel branch, senza push e senza pull request.
3. A fine milestone usa il prompt "Chiudi la milestone" qui sotto: un solo push e un'unica pull request verso `main`.
4. Unisci la pull request su GitHub: il push su `main` pubblica su GitHub Pages e puoi provare sul tablet.

### Chiudi la milestone (da usare alla fine di ogni milestone)

```
La milestone MX è completa. Verifica i criteri della sezione 13 applicabili a MX ed esegui lint, test e build.
Se tutto passa, aggiorna docs/CHANGELOG.md, fai push del branch milestone/mX e apri un'unica pull request verso main
con: riepilogo delle funzioni, ID dei requisiti implementati, esito dei controlli, cose da provare sul tablet.
```

---

## M0 · Scheletro del progetto

```
Leggi CLAUDE.md, docs/SPEC.md e le immagini in docs/mockups/.
Proponi un piano per la milestone M0 (scheletro): Vite + Svelte 5 + TypeScript strict,
vite-plugin-pwa con precache completa, Dexie con lo schema della sezione 11,
font Atkinson Hyperlegible incluso nel bundle, src/i18n/it.ts, componenti base
(BigButton, ProgressRing), Vitest + Playwright configurati, ESLint + Prettier,
GitHub Actions che fa lint e test su ogni pull request e pubblica su GitHub Pages solo dai push su main.
Elenca ogni dipendenza con la sua licenza. Non scrivere codice finché non approvo.
```

Dopo l'approvazione:

```
Procedi con il piano approvato. Alla fine esegui lint, test e build,
aggiorna docs/CHANGELOG.md e il README (tabella licenze), poi fai il commit su milestone/m0.
```

**Verifica:** chiudi la milestone, unisci la pull request, poi apri l'indirizzo di GitHub Pages con Chrome sul tablet, installa l'app, attiva la modalità aereo e riaprila.

---

## M1 · Prima versione usabile (in 4 sessioni)

### M1.1 · Dominio e dati

```
Milestone M1, parte 1. Implementa in src/domain/ come funzioni pure con test Vitest:
scheduler Leitner a 5 scatole (NAME-6), livelli adattivi (EX-2, EX-3),
calcolo dei minuti attivi (pause oltre 60 s escluse), "parola conquistata" (PROG-2),
gradino della scala (PATH-1), sillabazione italiana (SYL-1, almeno 50 casi di test
inclusi gl, gn, sc, doppie, dittonghi e iati). Poi i repository Dexie in src/data/.
Prima proponi il piano.
```

### M1.2 · Area caregiver

```
Milestone M1, parte 2: area caregiver (CARE-1 … CARE-5) secondo il mockup
docs/mockups/05-caregiver.png. PIN, aggiungi/modifica parola con foto
(fotocamera o galleria, ritaglio quadrato, ridimensionamento a 1024 px WebP),
sillabe proposte e correggibili, registrazione audio con MediaRecorder,
temi, impostazioni, frasi di complimento registrate, backup/ripristino .zip con fflate.
Prima proponi il piano.
```

### M1.3 · Esercizi Ascolta e scegli + Dillo tu

```
Milestone M1, parte 3: esercizi EX-ASC e EX-NOM (sezioni 4.2 e 5) secondo i mockup
02-denominazione, 03-parola-detta e 06-ascolta-e-scegli. Gerarchia di aiuti (NAME-2),
modalità "Prova tu" e "Facile" (FB-2), feedback a tre livelli (FB-1, FB-3) con
canvas-confetti e audio dei familiari, autovalutazione Detta!/Ancora (NAME-3).
Registra ogni Attempt (NAME-4). Rispetta tutte le regole A11Y.
Prima proponi il piano.
```

### M1.4 · Sessione, home e fine sessione

```
Milestone M1, parte 4: generatore di sessione secondo lo schema 7.2 (PATH-2),
home paziente (HOME-1 … HOME-3) secondo il mockup 01-home, schermata di fine sessione
(FB-4, FB-5) secondo il mockup 08-fine-sessione, progressi base (PROG-1, PROG-2).
Aggiungi i test end-to-end Playwright: flusso caregiver "aggiungi parola" e
flusso paziente "sessione completa". Verifica tutti i criteri della sezione 13
applicabili a M1. Prima proponi il piano.
```

**Verifica:** una settimana di prova con la paziente. Annota dove si blocca, poi esporta il report e rivedilo con il logopedista. Aggiorna SPEC.md con quello che emerge **prima** di passare a M2.

---

## M2 · Più canali e gioco

```
Leggi docs/SPEC.md (aggiornato) e docs/CHANGELOG.md. Proponi un piano per la
milestone M2 diviso in sessioni piccole: EX-LEG, EX-SCR (tastiera a lettere grandi,
mockup 07-scrivi), EX-SIL, COG-SEQ (mockup 10), COG-ORD con editor delle sequenze
per il caregiver (mockup 11), album e cammino (mockup 04 e 09), serie clemente,
termometro dell'umore, sorprese, promemoria, report per il logopedista,
pacchetto demo con OpenMoji. Non scrivere codice finché non approvo.
```

---

## M3 · Verbi, frasi e dialoghi

```
Proponi un piano per la milestone M3 diviso in sessioni piccole: EX-AZI
(video brevi registrati dal caregiver), EX-FRA, EX-DIA (SCR-1, SCR-2),
COG-ASF, COG-NBK, agenda illustrata (COG-4). Non scrivere codice finché non approvo.
```

---

## M4 · Riconoscimento vocale (facoltativo)

```
Proponi un piano per la milestone M4: interfaccia Recognizer in src/asr/,
implementazione con vosk-browser in Web Worker e modello italiano piccolo scaricato
solo su richiesta (PERF-4), grammatica ristretta alla parola attesa (ASR-2),
comportamento prudente (ASR-3) e modalità taratura (ASR-4).
Valuta anche un'alternativa sostituibile (Whisper via transformers.js) e
indicane i costi. Non scrivere codice finché non approvo.
```

---

## Prompt utili in qualsiasi momento

- **Revisione accessibilità:** `Controlla tutte le schermate paziente rispetto ai requisiti A11Y e FB della SPEC ed elenca le violazioni con file e riga.`
- **Revisione privacy:** `Verifica che non ci siano richieste di rete a runtime né dati personali tracciati da git.`
- **Dopo un feedback del logopedista:** `Ecco le osservazioni del logopedista: [...]. Proponi le modifiche a docs/SPEC.md, poi un piano per applicarle al codice.`
