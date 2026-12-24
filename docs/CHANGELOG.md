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
- **M1.2 · Area caregiver**
  - Accesso dal lucchetto della home con PIN di 4 cifre, salvato come impronta PBKDF2-SHA-256 con sale; «PIN dimenticato» chiede di scrivere «CANCELLA PIN» e non cancella i dati; uscita automatica dopo 5 minuti senza interazione (CARE-1, PRIV-4, decisione C1).
  - Schede Parole, Temi, Impostazioni e Backup; la scheda Report resta nascosta fino a M2 (C5). Al primo accesso si creano i temi Famiglia, Casa, Cibo e bevande, Fuori casa (C4).
  - Editor della parola: foto dalla fotocamera o dalla galleria con ritaglio quadrato e zoom, salvata in WebP fino a 1024 px; sillabe proposte e correggibili, controllate perché ricompongano la parola; audio della parola e della sillaba iniziale registrati in Opus, con ascolto e forma d'onda (CARE-2, SYL-1, PERF-3).
  - Elenco delle parole con filtro per tema, gradino della scala e interruttore attiva/disattiva; modifica ed eliminazione; temi rinominabili, ordinabili ed eliminabili se vuoti (CARE-3).
  - Impostazioni: nome, «Brava!»/«Bravo!» (C2), saluto registrato, traguardo, parole per sessione, esercizi attivi, modalità di aiuto, aiuti, suoni, 5–10 complimenti registrati, cambio PIN (CARE-5, HOME-2, FB-3).
  - Backup in un file `.zip` con fflate (dati, foto e audio); l'importazione verifica il file e sostituisce tutto dopo una conferma (C3); promemoria se l'ultimo backup ha più di 7 giorni o non è mai stato fatto; spazio usato (CARE-4).
  - Test: PIN, ritaglio, percorsi, inattività, forma d'onda, editor delle sillabe, tastierino, giro completo del backup con byte identici; e2e «aggiungi parola» con fotocamera e microfono finti, in orizzontale e in verticale (§13).
- **M1.3 · Ascolta e scegli + Dillo tu**
  - «Dillo tu» (EX-NOM): foto a tutto schermo, aiuti graduati sillaba → parola scritta → modello con la voce del caregiver, «Detta!» come unica azione principale e «Ancora» neutro (NAME-1–3, A11Y-5).
  - Modalità «Facile» con aiuti decrescenti, e passaggio automatico a «Facile» dopo 5 tentativi sotto il 60% (FB-2, decisioni E1, E6).
  - Risposta giusta dopo ogni tentativo, con parola grande, sillabe e audio; «Ci riproviamo insieme» dopo «Ancora» (FB-1, E5).
  - Feedback a tre livelli: suono morbido sintetizzato con Web Audio, coriandoli con canvas-confetti (senza animazioni se il tablet chiede meno movimento), complimento di famiglia a caso senza ripetizioni, «Conquistata!» per una parola appena conquistata (FB-3, E4).
  - «Ascolta e scegli» (EX-ASC): la parola con la voce del caregiver, 2 o 4 foto, distrattori simili al livello 3; nessun segnale negativo (EX-2, E2, E5).
  - Etichette parlate generate con Piper (voce Paola lenta), incluse nell'app e nella cache offline, con un test che segnala i file non aggiornati; impostazione «Leggi i pulsanti» (A11Y-1, E3).
  - Pausa in ogni momento e sessione provvisoria da «Allenati»: 2 parole di riscaldamento, poi le parole in scadenza; registra tentativi, sessione e tempo attivo. In M1.4 la sostituisce il generatore di sessione (NAME-4, NAME-5).
  - Test: stati di «Dillo tu», distrattori, feedback, componenti degli esercizi; e2e della sessione con controllo di bersagli ≥ 72 px e assenza di rosso, in orizzontale e verticale.
- **M1.4 · Sessione, home e fine sessione**
  - Generatore di sessione: riscaldamento con «Ascolta e scegli» sulle parole conquistate, nucleo di «Dillo tu» sulle parole in scadenza completato da quelle che scadono prima, chiusura con una parola facile scelta a fine nucleo (PATH-2, NAME-5, NAME-6, FB-5, decisioni F1, F5). Sostituisce la sessione provvisoria di M1.3.
  - Fine sessione sempre positiva: minuti di oggi, parole dette da sola, parole conquistate con il nome, «meno aiuti della settimana scorsa» solo quando è vero, festa grande se il traguardo di oggi è raggiunto (FB-3, FB-4, FB-5, decisioni F4, F6).
  - Home vera: saluto con nome e voce di casa, anello del traguardo di oggi, giorni di pratica della settimana, «Allenati» e «I miei progressi» (HOME-1–3, decisioni F2, F3).
  - «I miei progressi», versione base: ore verso le 50, minuti e giorni di questa settimana, parole conquistate (PROG-1, PROG-2).
  - Nuove etichette parlate (Indietro, Fine, «Che bella sessione!», traguardo, «I miei progressi»); lo script audio rigenera solo i testi cambiati.
  - Test: generatore (16 casi), riepilogo, pallini della settimana; e2e della sessione completa con aiuti, «Ancora», pausa, chiusura in «Facile», fine sessione, home e progressi (§13).
  - Verifica §13 in locale: Lighthouse sulla home con Accessibility 100, Best Practices 100, Performance 95 e nessuna richiesta esterna.
- **Parole di prova** (pacchetto dimostrativo): 16 parole d'uso quotidiano, 4 per tema, con immagini OpenMoji 16.0.0 (CC BY-SA 4.0) e audio della parola e della sillaba iniziale generati con Piper; «Carica parole di prova» e «Togli parole di prova» nella scheda Parole. I file sono nel bundle, in un pezzo caricato solo a richiesta, e le immagini diventano WebP 1024 px (PRIV-3, PERF-1, PERF-3). Lo script `scripts/genera-audio.py` (`npm run audio:genera`) sostituisce `genera-audio-etichette.py`.
- Verifica di M0: installazione e apertura in modalità aereo riuscite sul tablet Android.
- **M2.1 · Dominio di M2**
  - Fasi del programma con soglie di 20 e 40 parole conquistate e sblocco confermato dal caregiver; esercizi cognitivi solo se approvati (PATH-3, COG-5).
  - Serie clemente di 4 giorni su 7, segnale di umore basso per il caregiver (3 giorni su 7 con la faccina più triste) e album delle figurine a pagine di 8 (FB-6, PROG-3, FB-8, PROG-4, decisioni H5, H8).
  - Logica senza errori di «Scrivi» (copia 3 volte e poi a memoria, tastiera QWERTY o alfabetica), «Componi», «Ricorda la sequenza» e «Metti in ordine»: una scelta sbagliata non viene accettata e conta come aiuto (EX-SCR, EX-SIL, SYL-2, COG-SEQ, COG-ORD, decisioni H2, H3).
  - Generatore di sessione con secondo canale (LEG e SCR, SIL per le parole con «Ancora»), riscaldamento cognitivo a giorni alterni e parole più corte dopo 3 aiuti massimi di fila (PATH-2, NAME-7, COG-1, decisioni H4, H9).
  - Report per il logopedista: righe per parola, per settimana e per esercizio cognitivo, andamento degli aiuti, esportazione CSV (CARE-6, COG-2).
  - Nuove impostazioni `cogApproved`, `moodEnabled`, `themeChoice` e `surprises`, senza migrazione della base dati; i media delle sorprese non vengono eliminati (FB-7, HOME-4).
  - SPEC aggiornata con le decisioni H1–H10.
- **M2.2 · Leggi e abbina e Componi**
  - «Leggi e abbina»: la parola scritta grande (da 72 a 48 px secondo la lunghezza, sempre su una riga) e 2–4 foto; la parola si sente solo dopo la scelta, con l'invito «Leggila!» e senza autovalutazione; l'esito è la scelta (EX-LEG, decisione H10).
  - «Componi»: foto, caselle vuote e tessere delle sillabe in disordine; una tessera sbagliata non si muove e quella giusta si illumina in arancio, e conta come aiuto; a parola composta si sente la parola intera. Si sente anche la sillaba iniziale, l'unica registrata (EX-SIL, SYL-2, decisione H3).
  - Nella sessione arrivano nel secondo canale, dopo «Dillo tu»; nell'area caregiver si attivano tra gli esercizi (§7.2, H4).
  - Test dei componenti e test end-to-end del secondo canale, in orizzontale e in verticale, con bersagli ≥ 72 px e nessun rosso.
- **M2.3 · Scrivi**
  - «Scrivi»: 3 copie con il modello visibile e tre pallini per le copie, poi a memoria con la sola foto, poi l'invito «Ripetila!» e la parola che si sente (EX-SCR, mockup 07).
  - Tastiera a lettere grandi: QWERTY con È in orizzontale, alfabetica a 7 lettere per riga in verticale; le altre accentate solo se servono alla parola; tasti da 80 px con 12 px di spazio (decisione H2).
  - Senza errori: una lettera sbagliata non viene scritta e il tasto giusto si illumina in arancio; conta come aiuto solo a memoria. Niente tasto per cancellare (H3).
  - Nel secondo canale si alterna con «Leggi e abbina», al massimo 2 per sessione; si attiva tra gli esercizi dell'area caregiver.
  - Il controllo end-to-end dei bersagli accetta 12 px solo tra i tasti della tastiera.
- **M2.4 · Esercizi cognitivi e sequenze**
  - Sequenze di «Metti in ordine» salvate nella base dati, con foto e audio dei passi che si eliminano quando non servono più; due sequenze di prova, «Fare il caffè» e «Lavarsi i denti», con icone OpenMoji e audio Piper, caricate e tolte insieme alle parole di prova (COG-3).
  - «Ricorda la sequenza»: 2, 3 o 4 foto si illuminano una dopo l'altra («Guarda»), poi la paziente le tocca nello stesso ordine («Tocca tu!»), con i cerchi numerati e «Rivedi» senza penalità; una foto sbagliata non conta e quella giusta si illumina in arancio (COG-SEQ, H3).
  - «Metti in ordine»: il primo passo è già al suo posto; si tocca ogni volta la foto che viene dopo, tra 2, 3 o tutte secondo il livello; ogni passo si fa sentire e alla fine l'app racconta tutta la sequenza (COG-ORD, H3).
  - Colore viola del modulo cognitivo, anche nei pallini di avanzamento (COG-6).
  - Nel riscaldamento a giorni alterni, alternando i due esercizi (COG-1, H9).
  - Impostazioni: gli esercizi cognitivi si possono attivare solo dopo aver segnato il parere favorevole del logopedista o del neuropsicologo; togliendolo si spengono, con la nota che non sono un test (COG-5, COG-2).
  - Area caregiver, nuova scheda «Sequenze»: elenco con le anteprime dei passi; editor con nome dell'attività e 3–5 passi, ognuno con foto (ritagliata al centro, quadrata), una o due parole e la voce del caregiver; i passi si spostano con «su» e «giù» e si possono togliere o aggiungere (COG-3).
- **M2.5 · Album, cammino, umore, sorprese e temi**
  - «I miei progressi» con l'album delle figurine: le parole conquistate a colori (verde-acqua, arancio, blu, in ordine di conquista), le altre in grigio da trovare; pagine di 8 con «Avanti» e «Indietro», senza scorrimento. I giorni della settimana contano verso l'obiettivo clemente di 4 su 7, con «Obiettivo raggiunto». La pagina sta in una schermata (PROG-3, PROG-4, FB-6, decisione H5).
  - «Il mio cammino», terzo pulsante della home: le quattro fasi come tappe, con la spunta su quelle fatte, «Sei qui» e le parole conquistate verso la prossima, e la frase «Ancora N parole per la prossima tappa»; da qui si può anche iniziare ad allenarsi (PATH-3, mockup 09).
  - Impostazioni, «Fase del programma»: il caregiver apre la fase successiva; prima della soglia di parole conquistate chiede conferma («come deciso dal logopedista»). Aprendo la fase 2 si accendono «Leggi e abbina», «Scrivi» e «Componi», e i cognitivi se approvati. Le fasi 3 e 4 si apriranno quando avranno le loro schermate (PATH-3, COG-5).
  - Fine sessione come nel mockup 08: ogni parola conquistata è «1 figurina nuova!», con la sua figurina (FB-5, PROG-4). Se il caregiver l'ha lasciato attivo, «Come ti senti?» con tre faccine verde, grigia e blu, mai rosse; la scelta si salva sulla sessione e si può cambiare (FB-8). Tutto sta in una schermata, in orizzontale e in verticale.
  - Sorprese: nelle Impostazioni il caregiver aggiunge foto (intere, ridotte a 1600 px), file audio o messaggi registrati, e ne decide l'ordine. La prima ancora da mostrare arriva alla fine della sessione che porta per la prima volta la settimana a 4 giorni di pratica, con la festa grande, e si segna come arrivata (FB-7, decisione H7).
  - Scelta del tema (spenta di base): se il caregiver la accende, «Allenati» mostra le schede con foto dei temi che hanno parole, più «Tutte»; il nucleo prende prima le parole del tema scelto, senza superare il livello. Con un solo tema si va dritti alla sessione; più di 6 schede si sfogliano a pagine (HOME-4, decisione H6).
  - Le parole di prova restano nell'ordine del pacchetto negli elenchi e nelle foto dei temi.
  - Impostazioni, «Umore»: attivazione delle faccine, andamento degli ultimi giorni e un avviso gentile se la faccina più triste compare in 3 giorni diversi negli ultimi 7, con l'invito a parlarne con il medico o il logopedista; la paziente non vede niente (FB-8, decisione H8).
- **M2.6 · Report, promemoria e chiusura della milestone**
  - Scheda «Report» per il logopedista: settimane (minuti, giorni di pratica, «Dillo tu» senza aiuti, aiuto medio, umore medio), parole per esercizio (gradino, conquista, tentativi, accuratezza senza aiuti, aiuto medio e andamento) ed esercizi cognitivi con soli minuti e livello. Stampa senza barra né pulsanti; ogni tabella si scarica in CSV per un foglio di calcolo italiano (CARE-6, COG-2).
  - Promemoria all'ora scelta: con l'app aperta e nessuna pratica oggi, sulla home compare «È ora di allenarsi!» con il saluto della famiglia, «Allenati» e «Più tardi»; uno al giorno. Le Impostazioni spiegano come mettere una sveglia ricorrente nell'app Orologio per quando l'app è chiusa (FB-9, decisione H1).
  - SPEC §13: segnati i criteri verificati dai test automatici; restano la prova in modalità aereo sul tablet, i 90 secondi per una parola, la prova d'uso di una settimana e Lighthouse.
- **M3.1 · Dati e logica di M3**
  - Base dati alla versione 2 con le tabelle `sentences`, `dialogues` e `agenda`; il backup le esporta e importa anche i backup della versione 1; eliminando una parola si eliminano le frasi che la usano (§11, EX-FRA, EX-DIA, COG-4, CARE-4, decisioni I3, I4, I8).
  - «Azioni» conta come «Dillo tu» per la conquista, il ripasso, la scala e il riepilogo; il gradino 6 si supera con «Chi fa cosa» (EX-AZI, PATH-1, decisioni I2, I4).
  - `src/domain/`: logica di «Chi fa cosa» con 2–3 foto e scelte sbagliate non accettate; dialoghi con le parole evidenziate in proporzione alle sillabe e i tre livelli di aiuto; «Ascolta e fermati» con le persone come bersaglio e, al livello 3, anche un tema; «Era questa?» al ritmo della paziente, 2-back solo al livello 3; agenda con impegni del giorno, prossimo impegno e invito all'ora dell'impegno (EX-FRA, EX-DIA, SCR-1, SCR-2, COG-ASF, COG-NBK, COG-4, decisioni I3–I6, I8).
  - Generatore di sessione: i verbi con video fanno «Azioni» nel nucleo; al massimo 2 «Chi fa cosa» nel secondo canale; un dialogo prima della chiusura dalla fase 4; il riscaldamento cognitivo ruota tra i quattro esercizi possibili (§7.2, decisione I7). Le schermate arrivano da M3.2: finché non ci sono, la sessione salta questi passi.
- **M3.2 · Azioni**
  - Editor della parola: per il tipo «Azione» il consiglio di scrivere il verbo all'infinito e il video dell'azione, registrato con la fotocamera posteriore o scelto dalla galleria. Il video si ricomprime nel tablet: 640 px, muto, al massimo 8 secondi, circa 1 MB. Il conto dei secondi lo vede solo il caregiver (EX-AZI, decisioni I1, I2).
  - Schermata «Azioni» per la paziente: il video muto parte da solo e si vede due volte, poi resta fermo con «Rivedi»; aiuti, «Detta!» e «Ancora» sono quelli di «Dillo tu», con la risposta giusta dopo ogni tentativo (EX-AZI, FB-1, decisione I2).
  - «Azioni» si attiva nelle Impostazioni; nella sessione i verbi con il video la fanno al posto di «Dillo tu» e contano allo stesso modo (§7.2, decisione I7).
  - Test end-to-end con un video di prova originale in `tests/fixtures/`.
- **M3.3 · Chi fa cosa**
  - Scheda «Frasi» nell'area caregiver: elenco con le foto di chi, azione e cosa; editor con le tre scelte tra le parole (persone, azioni, oggetti), il testo coniugato e la voce che legge la frase intera. Un avviso dice se mancano le persone o gli oggetti alternativi che servono all'esercizio (EX-FRA, CARE-8, decisioni I1, I3).
  - Schermata «Chi fa cosa»: al centro l'azione con il suo nome, che si sente all'inizio; la paziente sceglie chi e cosa tra 2 o 3 foto. Una foto sbagliata non viene accettata e quella giusta si illumina in arancio, contando come aiuto. Poi la frase si vede e si sente, con «Detta!» e «Ancora»; dopo «Ancora» si risente (EX-FRA, FB-1, decisione I3).
  - Sessione: nel secondo canale, dopo le parole con «Ancora», vengono prima i verbi che hanno una frase, così «Chi fa cosa» non resta escluso quando i verbi sono in fondo al nucleo (decisione I7).
- **M3.4 · Ascolta e fermati ed Era questa?**
  - «Ascolta e fermati»: a sinistra la regola con le foto delle persone di famiglia (al livello 3 anche il tema), a destra «Ascolta» per partire quando lo decide lei e poi il grande «Eccola!». Le 10 parole arrivano solo a voce, ogni 2,5 s al livello 1 e ogni 1,8 s dal 2; al livello 3 c'è un rumore di fondo leggero, se i suoni sono attivi. Ogni persona colta accende una stella; un tocco fuori tempo non fa niente; alla fine «C'erano anche» mostra i nomi passati, senza giudizio. Con «Pausa» le parole si fermano e alla ripresa continuano (COG-ASF, A11Y-6, decisione I5).
  - «Era questa?»: una foto alla volta, con «Guarda bene» e «Avanti» per la prima (le prime due al livello 3), poi «Era questa?» con «Uguale» e «Diversa», al suo ritmo. Tra una foto e l'altra un attimo di vuoto, così anche una foto uguale si nota. Una risposta sbagliata non viene accettata e quella giusta si illumina in arancio (COG-NBK, decisioni H3, I6).
  - I due esercizi si attivano in Impostazioni, dopo il parere del professionista, e ruotano con gli altri nei giorni cognitivi (COG-5, decisione I7).
  - Pacchetto di prova: nonna, nonno, mamma e papà sono di tipo «Persona», così «Ascolta e fermati» si può provare subito (decisione I9). Chi ha già caricato le parole di prova deve toglierle e ricaricarle.
- **M3.5 · Dialoghi e fase 4**
  - Scheda «Dialoghi» nell'area caregiver: elenco con le battute; editor con titolo, foto facoltativa della scena e da 2 a 4 battute, ognuna dell'altra persona o sua, con testo e voce, spostabili con su e giù. L'editor dice che cosa manca: titolo, numero di battute, testi, almeno una battuta sua (EX-DIA, SCR-1, CARE-8, decisione I4).
  - Schermata del dialogo: «Leggiamo insieme» fa sentire tutte le battute con la parola che si sente illuminata, in proporzione alle sillabe; «Avanti» compare dopo il primo ascolto. Poi «Ora tu!»: per ogni battuta sua si sente quella dell'altra persona, e lei la ripete con il testo intero (livello 1), le prime parole (livello 2) o solo la foto (livello 3; senza foto, le prime parole). «Aiuto» mostra e fa sentire la battuta intera; dopo «Detta!» o «Ancora» la battuta giusta si vede e si sente sempre (SCR-2, FB-1, decisione I4).
  - Nella sessione il dialogo arriva dopo il secondo canale e prima della chiusura, uno per sessione; i suoi tentativi non hanno `wordId` (§7.2, decisioni I4, I7).
  - Impostazioni: «Dialoghi» tra gli esercizi; le fasi 3 e 4 si possono aprire, perché tutte le loro schermate sono pronte (PATH-3).
  - Il riproduttore riporta i secondi ascoltati e la durata si legge decodificando l'audio, perché quella delle registrazioni del browser spesso non è nota prima della fine.
- **M3.6 · Agenda, pacchetto di prova e report**
  - Scheda «Agenda» nell'area caregiver: impegni con che cosa (1–3 parole), ora, foto facoltativa e voce, per un giorno solo o in alcuni giorni ogni settimana; l'editor dice che cosa manca (COG-4, CARE-8, decisione I8).
  - Home della paziente: una piccola scheda «Oggi» mostra il prossimo impegno di oggi, con foto, ora e nome, senza pulsanti. All'ora dell'impegno (fino a 30 minuti dopo) compare il suo invito, con la foto, l'ora, la voce registrata e una sola azione, «Va bene»; ogni impegno si annuncia una volta al giorno. Gli inviti dell'agenda e il promemoria del giorno compaiono uno alla volta (COG-4, FB-9).
  - Pacchetto di prova: 8 azioni (bere, mangiare, cucinare, dormire, leggere, lavare, scrivere, camminare) con icona OpenMoji e audio Piper, senza video; 6 frasi di «Chi fa cosa» e 2 dialoghi, «Al bar» e «Al telefono», con la voce sintetica. Si caricano e si tolgono con le parole di prova; togliendole vanno via anche le frasi del caregiver fatte con parole di prova (CARE-7, decisione I9).
  - Report: nuova tabella «Dialoghi» (battute ripetute, senza aiuti, aiuto medio, minuti, livello) con il suo CSV; nelle settimane «Azioni» conta con «Dillo tu». «Chi fa cosa» ha già le sue righe sul verbo; «Ascolta e fermati» ed «Era questa?» stanno tra i cognitivi, con minuti e livello (CARE-6, COG-2).

### Modificato
- SPEC A11Y-4: contrasto ≥ 4,5:1 per il testo grande e ≥ 3:1 per le icone, con le tonalità derivate del tema (decisione D1).
- SPEC §11: le tabelle Dexie sono otto, non sette; i booleani si filtrano in memoria (D5, D6).
- SPEC: decisioni F1–F6 di M1.4 in HOME-1, HOME-2, NAME-5, §7.2 (chiusura), FB-4, FB-5 e A11Y-1 (eccezione «I miei progressi»).
- Il pacchetto dimostrativo sta in `src/demo/` e non in `public/demo/`, così i file entrano nell'app senza `fetch` (PRIV-1, PRIV-3).

- Nessun pulsante dice più la sua etichetta: tolti i file audio delle etichette e l'impostazione «Leggi i pulsanti» (`speakLabels`). La voce sintetica resta solo per «Che bella sessione!», il traguardo, «Ci riproviamo insieme» e «Brava!»/«Bravo!» (A11Y-1). Dopo «Allenati» una breve schermata «Iniziamo!» senza conto alla rovescia precede la prima parola (A11Y-1, PATH-2).

- Parole di prova portate da 16 a 80: 28 oggetti di casa, 28 cibi, 12 di famiglia e 12 fuori casa, con nuove icone OpenMoji e audio generati con Piper. Ogni immagine e ogni audio è ora un piccolo file a sé, caricato solo a richiesta, così nessun file si avvicina al limite di 2 MB della cache offline (PRIV-3, PERF-1, PERF-2).

### Corretto
- «Leggiamo insieme»: sui tablet con lo schermo più basso la prima e l'ultima battuta non vengono più tagliate. In orizzontale «Ascolta» e «Avanti» stanno nella colonna della scena, i fumetti sono più compatti e, se le battute non c'entrano comunque, l'elenco segue da solo quella che si sente, senza scorrere a mano (EX-DIA, A11Y-3).
- Impostazioni del caregiver: due caselle toccate in fretta non si sovrascrivono più (i salvataggi vanno in fila).
- «Ascolta» durante la risposta giusta non viene più coperto dal complimento o da «Ci riproviamo insieme»: la sequenza audio automatica si ferma quando la paziente riascolta (FB-1, FB-3).
- In «Ascolta e scegli» un doppio tocco su «Avanti» non fa più saltare una parola.
- Le foto non vengono più ingrandite e tagliate quando il riquadro è più alto che largo: si vedono sempre intere. In verticale le due foto di «Ascolta e scegli» stanno una sopra l'altra, e la sessione resta nello schermo senza scorrere (A11Y-2, EX-ASC).
