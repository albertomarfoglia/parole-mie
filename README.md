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

In sviluppo. Vedi [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Installazione sul tablet

1. Apri con **Chrome** l'indirizzo dell'app pubblicata su GitHub Pages.
2. Menu ⋮ → **Aggiungi a schermata Home** (o **Installa app**).
3. Apri l'app una volta con la connessione attiva: da quel momento funziona offline.
4. Consigliato: attiva il **blocco app** di Android (Impostazioni → Sicurezza → Blocco app, il nome varia per produttore), così la paziente non esce dall'app per sbaglio.

Fai un **backup** regolare dall'area caregiver (file .zip): i dati vivono solo sul tablet.

## Sviluppo

Requisiti: Node.js LTS.

```bash
npm install
npm run dev        # sviluppo
npm run test       # test unitari
npm run build      # build di produzione
```

Lo sviluppo procede per milestone (vedi `docs/SPEC.md`, sezione 12) con l'aiuto di Claude Code; i prompt usati sono in [`docs/PROMPTS.md`](docs/PROMPTS.md).

### Privacy

Nessun dato personale va nel repository. La cartella `content/` è esclusa da git; per sviluppo e test si usa solo il pacchetto dimostrativo in `public/demo/`. L'app non fa richieste di rete dopo l'installazione.

## Dipendenze e licenze

| Componente | Licenza |
| --- | --- |
| Svelte, Vite, vite-plugin-pwa | MIT |
| TypeScript | Apache-2.0 |
| Dexie.js | Apache-2.0 |
| fflate | MIT |
| canvas-confetti | ISC |
| Atkinson Hyperlegible (font) | SIL Open Font License |
| Icone (Lucide / Tabler) | ISC / MIT |
| OpenMoji (immagini demo) | CC BY-SA 4.0 |
| vosk-browser (opzionale) | Apache-2.0 |
| Vitest, Playwright | MIT / Apache-2.0 |

*Aggiornare questa tabella a ogni nuova dipendenza.*

Immagini dimostrative: [OpenMoji](https://openmoji.org/), il progetto emoji open-source, licenza CC BY-SA 4.0.

## Licenza

Il codice è distribuito con licenza **GNU GPL v3.0 o successiva**. Vedi [`LICENSE`](LICENSE).
