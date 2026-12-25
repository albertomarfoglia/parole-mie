# Parole Mie

App web open-source per allenare a casa il linguaggio dopo un ictus, pensata per persone con **afasia cronica** e per chi le assiste.

Si installa su un tablet Android come app (PWA), funziona **completamente offline** e tiene tutti i dati **solo sul dispositivo**.

> ⚠️ **Avvertenza.** Parole Mie è un progetto personale e sperimentale. **Non è un dispositivo medico** e non sostituisce la logopedia. Va usato con la supervisione di un logopedista, che sceglie parole, esercizi e livelli adatti alla persona.

## Cosa fa

- **Esercizi di linguaggio** basati su terapie pubblicate: ascolta e scegli, dillo tu (denominazione con aiuti), leggi e abbina, scrivi (copia e richiama), azioni, chi fa cosa, dialoghi.
- **Stimolazione cognitiva** leggera e personale: ricorda la sequenza, metti in ordine, ascolta e fermati.
- **Parole personali**: foto e voce dei familiari, caricate dal caregiver.
- **Gratificazione gentile**: nessun errore mostrato, complimenti con la voce di casa, album delle parole conquistate.
- **Percorso a tappe** e report dei progressi per il logopedista.

La specifica completa, con le fonti scientifiche, è in [`docs/SPEC.md`](docs/SPEC.md).

## Stato

In sviluppo. Fatte le milestone M0 (scheletro), M1 (le prime parole: Ascolta e scegli, Dillo tu, area caregiver, backup, progressi) e M2 (Leggi e abbina, Scrivi, Componi, Ricorda la sequenza, Metti in ordine, album, cammino, umore, sorprese, scelta del tema, promemoria e report per il logopedista). In corso M3: Azioni con i video di famiglia, Chi fa cosa, dialoghi, Ascolta e fermati, Era questa? e agenda illustrata. Vedi [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Installazione sul tablet

1. Apri con **Chrome** l'indirizzo dell'app pubblicata su GitHub Pages.
2. Menu ⋮ → **Aggiungi a schermata Home** (o **Installa app**).
3. Apri l'app una volta con la connessione attiva: da quel momento funziona offline.
4. Consigliato: attiva il **blocco app** di Android (Impostazioni → Sicurezza → Blocco app, il nome varia per produttore), così la paziente non esce dall'app per sbaglio.

Fai un **backup** regolare dall'area caregiver (file .zip): i dati vivono solo sul tablet.

Per un **promemoria quotidiano** anche ad app chiusa, imposta una sveglia ricorrente nell'app Orologio di Android: una PWA offline non può mandare notifiche senza un server. Con l'app aperta all'ora scelta, l'invito compare da solo (Impostazioni → Promemoria).

Il **report per il logopedista** si apre dall'area caregiver (scheda Report): si stampa dalla pagina o si scarica in CSV, con «;» come separatore, pronto per un foglio di calcolo italiano.

## Sviluppo

Requisiti: Node.js LTS.

```bash
npm install
git config core.hooksPath .githooks   # una volta: blocca i commit di dati personali
npx playwright install chromium       # una volta: browser per i test end-to-end
npm run dev        # sviluppo
npm run lint       # ESLint, Prettier, svelte-check
npm run test       # test unitari (Vitest)
npm run test:e2e   # test end-to-end sulla build (Playwright)
npm run build      # build di produzione
npm run icons      # rigenera le icone PNG da public/favicon.svg
npm run audio:genera      # rigenera le frasi parlate e gli audio delle parole di prova (vedi sotto)
npm run guida:foto        # rifà le schermate della guida del caregiver (dopo npm run build)
```

I test end-to-end girano su tre schermi: tablet in orizzontale (1280 × 800), tablet in verticale (800 × 1280) e smartphone in verticale (360 × 740, A11Y-9). Oltre alle misure dei pulsanti controllano che niente esca dallo schermo e che le schermate della paziente non scorrano.

### Guida del caregiver

La scheda «Guida» dell'area caregiver (CARE-9) usa schermate dell'app fatte con il pacchetto di prova, salvate in WebP in `src/assets/guida/` (circa 200 KB in tutto). Quando l'interfaccia cambia si rifanno con `npm run build` e poi `npm run guida:foto`: Playwright apre l'app, la porta nelle schermate giuste e il browser riduce e converte le immagini, senza dipendenze nuove. Non contengono dati personali. I testi della guida stanno in `src/i18n/it.ts`.

### Etichette parlate

Le poche frasi di feedback dette dalla voce sintetica (A11Y-1; i pulsanti non parlano) sono file Ogg Opus in `public/audio/ui/`, generati **sul computer di sviluppo** con [Piper](https://github.com/OHF-Voice/piper1-gpl) e inclusi nell'app: il tablet non fa sintesi vocale e non scarica nulla. I testi stanno in `etichetteParlate` dentro `src/i18n/it.ts`. Lo stesso script genera anche parola e sillaba iniziale delle parole di prova (`src/demo/parole.ts`) e, una volta sola ciascuna, le altre sillabe (`sil-<sillaba>.opus`), che servono a «Ritmo e melodia» e «Componi». Se un testo cambia, un test fallisce finché non si rigenerano i file:

```bash
python3 -m venv ~/.venv-piper && ~/.venv-piper/bin/pip install piper-tts==1.9.2 soundfile==0.14.0 numpy
# modello della voce: it_IT-paola-medium.onnx e .onnx.json da huggingface.co/rhasspy/piper-voices
PIPER_PYTHON=~/.venv-piper/bin/python PIPER_VOCE=/percorso/it_IT-paola-medium.onnx npm run audio:genera
```

### Pubblicazione

La CI (`.github/workflows/ci.yml`) esegue lint, test, build ed end-to-end su ogni pull request. La pubblicazione su GitHub Pages (`deploy.yml`) parte solo dai push su `main`. Va abilitata una volta su GitHub: *Settings → Pages → Source: GitHub Actions*.

### Aggiornamenti dell'app

Quando esce una nuova versione, il tablet la scarica in background e la usa dalla **riapertura successiva** dell'app (chiudila dalle app recenti e riaprila). Durante l'uso non compaiono avvisi e la pagina non si ricarica.

Lo sviluppo procede per milestone (vedi `docs/SPEC.md`, sezione 12) con l'aiuto di Claude Code; i prompt usati sono in [`docs/PROMPTS.md`](docs/PROMPTS.md).

### Privacy

Nessun dato personale va nel repository. La cartella `content/` è esclusa da git; per sviluppo e test si usa solo il pacchetto dimostrativo in `src/demo/` (vedi «Parole di prova»). L'app non fa richieste di rete dopo l'installazione.

Il PIN dell'area caregiver evita che la paziente entri per sbaglio, ma **non protegge i dati**: non c'è crittografia, e chi ha il tablet in mano può leggerli (PRIV-4). Il backup `.zip` contiene foto e voci di famiglia: conservalo in un posto sicuro e non caricarlo nel repository.

## Dipendenze e licenze

Incluse nell'app:

| Componente | Versione | Licenza |
| --- | --- | --- |
| Svelte | 5.63.0 | MIT |
| Dexie.js | 4.4.7 | Apache-2.0 |
| workbox-window | 7.4.1 | MIT |
| Atkinson Hyperlegible (font, @fontsource) | 5.3.1 | SIL Open Font License 1.1 |
| Lucide (icone, @lucide/svelte) | 1.96.0 | ISC |
| fflate (backup .zip) | 0.8.4 | MIT |
| canvas-confetti (festa) | 1.9.4 | ISC |
| vosk-browser (riconoscimento vocale facoltativo, con il motore WebAssembly di Vosk e Kaldi) | 0.0.8 | Apache-2.0 |
| uuid (dipendenza di vosk-browser) | 9.0.0 | MIT |
| Immagini OpenMoji delle parole di prova (`src/demo/immagini/`) | 16.0.0 | CC BY-SA 4.0 |
| Etichette parlate e audio delle parole di prova generati con Piper, voce `it_IT-paola-medium` (`public/audio/ui/`, `src/demo/audio/`) | — | dati della voce CC0; modello di base addestrato su Hi-Fi TTS, CC BY 4.0 (vedi sotto) |

Scaricato solo se il caregiver attiva il riconoscimento vocale (PERF-4), non nel repository:

| Componente | Versione | Licenza |
| --- | --- | --- |
| Modello italiano piccolo di Vosk, `vosk-model-small-it-0.22` (`public/models/`, preparato da `npm run asr:modello`) | 0.22 | Apache-2.0 |

Strumenti di sviluppo, build e test (non finiscono nell'app, tranne il service worker generato da Workbox, MIT):

| Componente | Versione | Licenza |
| --- | --- | --- |
| Vite | 8.4.5 | MIT |
| @sveltejs/vite-plugin-svelte | 7.4.0 | MIT |
| TypeScript | 6.0.3 | Apache-2.0 |
| svelte-check, @tsconfig/svelte | 4.8.2, 5.0.9 | MIT |
| vite-plugin-pwa (Workbox) | 2.0.0 | MIT |
| @vite-pwa/assets-generator | 2.0.0 | MIT |
| Vitest, jsdom | 5.1.2, 31.3.0 | MIT |
| @testing-library/svelte, /jest-dom, /dom | 5.4.2, 8.0.0, 10.4.2 | MIT |
| fake-indexeddb | 6.2.9 | Apache-2.0 |
| Playwright | 1.66.1 | Apache-2.0 |
| ESLint, @eslint/js, typescript-eslint | 10.17.0, 10.0.1, 8.77.0 | MIT |
| eslint-plugin-svelte, eslint-config-prettier, globals | 3.24.1, 10.2.0, 17.15.1 | MIT |
| Prettier, prettier-plugin-svelte | 3.10.3, 4.2.0 | MIT |
| @types/node, @types/canvas-confetti | 24.19.5, 1.9.0 | MIT |
| piper-tts (Python, solo per `npm run audio:genera`) | 1.9.2 | GPL-3.0 |
| soundfile, numpy (Python, idem) | 0.14.0, 2.x | BSD-3-Clause |

TypeScript resta alla 6.0 perché typescript-eslint 8.77 non supporta ancora la 7.

*Aggiornare queste tabelle a ogni nuova dipendenza.*

### Parole di prova

Nell'area caregiver, scheda Parole, «Carica parole di prova» aggiunge 240 parole d'uso quotidiano (29 di famiglia, con 12 persone; 81 di casa; 69 di cibo e bevande; 61 fuori casa; tra cui 30 azioni senza video) con immagine, sillabe e i due audio, per provare l'app senza dati personali (PRIV-3). Con le parole arrivano anche 28 sequenze di «Metti in ordine», 90 frasi di «Chi fa cosa» con le foto sbagliate già scelte e 28 dialoghi (al bar, al telefono, dal medico, in farmacia, a tavola, al mercato, al ristorante, dal parrucchiere, in autobus, la spesa, il compleanno, la visita, il tempo, al mattino, la passeggiata, la sera, dal panettiere, in gelateria, gli occhiali, il postino, che fame, che sete, che freddo, la televisione, Natale, il riposo, in taxi, dal fioraio), con la voce sintetica. «Togli parole di prova» le elimina con i loro progressi e tentativi, insieme a sequenze, frasi e dialoghi di prova; le parole del caregiver restano. I file stanno in `src/demo/` e si caricano solo quando servono.

Immagini delle parole di prova: [OpenMoji](https://openmoji.org/) 16.0.0, «the open-source emoji and icon project», licenza [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). I file SVG in `src/demo/immagini/` sono quelli originali; nell'app diventano WebP quadrati su fondo bianco. Chi li modifica deve ridistribuirli con la stessa licenza.

Voce sintetica delle frasi di feedback: Piper `it_IT-paola-medium` ([rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/it/it_IT/paola/medium)), addestrata su registrazioni di Paola rilasciate CC0 a partire da un modello di base addestrato sul dataset Hi-Fi TTS (Bakhturina et al., 2021, CC BY 4.0). I disegni e il video di prova (`azione.webm`, un cerchio che si muove) in `tests/fixtures/` sono originali del progetto; `pane.wav`, la voce del microfono finto nel test del riconoscimento, è generata con la stessa voce Piper.

## Licenza

Il codice è distribuito con licenza **GNU GPL v3.0 o successiva**. Vedi [`LICENSE`](LICENSE).
