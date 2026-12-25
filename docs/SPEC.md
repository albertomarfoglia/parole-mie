# Parole Mie — Requisiti e piano di sviluppo

Versione 1.0 · 28 novembre 2026

> Questo file è la fonte della verità per lo sviluppo. Ogni requisito ha un codice (es. `NAME-2`): citalo nei commit e nelle discussioni. Se cambi idea su qualcosa, aggiorna prima questo file, poi il codice.

## 1. Obiettivo e contesto

Parole Mie è una web app installabile (PWA), offline e open-source, per allenare a casa il recupero delle parole in una persona con afasia cronica post-ictus. Va usata su un tablet Android in autonomia, con un caregiver che prepara i contenuti; funziona anche su uno smartphone Android in verticale (A11Y-9).

- **Utente principale:** adulto con afasia grave in fase cronica (anni dopo l'ictus).
- **Scopo clinico:** aumentare le ore di pratica tra una seduta di logopedia e l'altra, su parole personalmente rilevanti, e sostenere l'umore con un'esperienza di successo frequente.
- **Scopo tecnico:** codice pubblico, solo strumenti open-source, nessun dato personale fuori dal tablet.
- **Non è** un dispositivo medico né sostituisce il logopedista: integra la terapia, non la prescrive.

## 2. Principi guida dalla letteratura

Ogni scelta di prodotto discende da uno di questi principi; se un requisito li contraddice, vincono i principi.

| # | Principio | Evidenza | Conseguenza per l'app |
| --- | --- | --- | --- |
| P1 | Conta la quantità totale di pratica | RELEASE 2022: oltre 3 mesi post-ictus i guadagni maggiori con 3–4 h/settimana e ≥50 h totali; ESO 2025: ≥20 h, ≥4 giorni/settimana | Misurare il tempo di pratica effettivo e mostrarlo come obiettivo |
| P2 | Parole personalmente rilevanti | Big CACTUS 2019: +16,2% nel recupero di 100 parole scelte dal paziente, anche anni dopo l'ictus | Il caregiver carica foto e audio propri; nessun vocabolario generico obbligatorio |
| P3 | Successo frequente e aiuti graduati | Pratica di denominazione con aiuti (cueing) usata in Big CACTUS e iTalkBetter | Gerarchia di aiuti: sillaba iniziale, parola scritta, parola intera |
| P4 | Il trasferimento alla vita reale non è automatico | Big CACTUS: nessun miglioramento in conversazione; revisione 2025 sul "generalization gap" | Esercizi su più canali, frasi e dialoghi funzionali |
| P5 | Feedback affidabile o nessun feedback | ASR generico poco accurato sul parlato afasico (NUVA 89,5% vs servizi commerciali) | Autovalutazione o conferma del caregiver di default; ASR opzionale e conservativo |
| P6 | Umore e senso di agency | Alta prevalenza di depressione nell'afasia; co-design iReadMore (agency, design intuitivo) | Gamification gentile, mai punizioni, sessioni brevi, scelta del tema |
| P7 | Supervisione professionale | Big CACTUS: software tarato dal logopedista | Esportazione dei progressi in formato leggibile per il logopedista |

## 3. Utenti e ruoli

| Ruolo | Cosa fa | Accesso |
| --- | --- | --- |
| Paziente | Si allena da sola: sceglie un tema, svolge gli esercizi, chiede aiuti, vede i progressi | Schermata principale, nessun PIN, nessun testo da leggere obbligatorio |
| Caregiver | Carica foto, registra l'audio di parole e sillabe, organizza i temi, fa il backup | Area protetta da PIN a 4 cifre |
| Logopedista | Indica parole, livello di difficoltà, aiuti ed esercizi da attivare; consulta i progressi esportati | Riceve un report (CSV o pagina stampabile) dal caregiver; non serve un account |

Non ci sono account, login o server: un tablet, una paziente.

## 4. Requisiti funzionali

Priorità: **M** = obbligatorio per la prima versione usabile, **S** = dopo, **C** = se c'è tempo.

### 4.1 Home paziente (HOME)

- **HOME-1 (M)** Schermata con 2–4 grandi pulsanti a icona: "Allenati", "I miei progressi", "Il mio cammino". Nessun menu nascosto. «Il mio cammino» arriva con PATH-3.
- **HOME-2 (M)** Saluto con nome e una frase audio registrata dal caregiver (es. "Ciao mamma, iniziamo?"). La frase suona da sola quando la home riappare dopo un tocco (per esempio alla fine di una sessione); all'apertura dell'app, quando il browser non permette ancora l'audio, c'è il pulsante con l'altoparlante.
- **HOME-3 (M)** Indicatore visivo del traguardo giornaliero (es. 15 minuti) come anello che si riempie, più i giorni di pratica della settimana (da lunedì). Un giorno conta come giorno di pratica con almeno 5 minuti attivi; con meno il pallino resta vuoto, ma nulla si perde.
- **HOME-4 (S)** Scelta del tema (Famiglia, Casa, Cibo, …) tramite schede con foto. È spenta di base perché le parole le sceglie la ripetizione spaziata; se il caregiver la accende, «Allenati» fa scegliere un tema oppure «Tutte», e il nucleo prende prima le parole in scadenza di quel tema (decisione H6). Il livello conta più del tema: prima le parole del tema adatte al livello di «Dillo tu», poi le altre adatte, poi le parole del tema più lunghe. Con meno di due temi che hanno parole la scelta si salta.
- **HOME-5 (S)** Scelta dell'esercizio (decisione K1). È spenta di base: la sessione mista resta quella consigliata, perché solo «Dillo tu» fa conquistare le parole. Se il caregiver la accende, «Allenati» apre «Che cosa facciamo?» con la scheda «Tutto» (la sessione di §7.2), in evidenza e sempre prima, e cinque gruppi: **Parole** (Ascolta e scegli, Dillo tu, Azioni), **Leggere e scrivere** (Leggi e abbina, Scrivi, Componi), **Frasi** (Chi fa cosa, Ritmo e melodia), **Dialoghi** (Leggiamo insieme) e **Memoria** (i quattro esercizi cognitivi, in viola). Ogni scheda ha un'icona e 1–2 parole e compare solo se ha esercizi accesi e contenuti pronti; con nessun gruppo disponibile si va dritti alla sessione. Con la scelta del tema accesa, il tema si chiede dopo, solo per «Tutto», «Parole» e «Leggere e scrivere».

Decisioni di M5 (approvate il 2026-12-24):

- **K1 · Le sessioni dei gruppi.** Durano come la sessione mista e finiscono con la chiusura di sempre, un successo facile (FB-5): una parola conquistata, altrimenti «Ascolta e scegli» su una parola già riconosciuta, altrimenti «Dillo tu» in «Facile» sulla parola più corta. **Parole**: riscaldamento con «Ascolta e scegli», nucleo con «Dillo tu» e «Azioni», senza secondo canale, cognitivi né dialogo. **Leggere e scrivere**: tante parole quante quelle del nucleo, nell'ordine della ripetizione spaziata, a turno tra «Leggi e abbina», «Scrivi» (al massimo 4) e «Componi». **Frasi**: fino a 6 frasi di «Chi fa cosa» e, se acceso, fino a 2 «Ritmo e melodia». **Dialoghi**: 2 dialoghi diversi. **Memoria**: un blocco per ogni esercizio cognitivo acceso e possibile, come nel riscaldamento; con uno solo, due blocchi. La scelta della paziente non cambia le regole di conquista e ripasso.
- **K2 · La guida.** Dentro l'app e non in un documento a parte, così è sempre a portata di mano e offline. Le immagini sono schermate del pacchetto di prova in WebP (meno di 1 MB in tutto), fatte con Playwright e convertite dal browser, senza dipendenze nuove; nessun dato personale. I testi stanno in `src/i18n/it.ts`.
- **K3 · Il segno delle azioni (EX-5).** Icona «persona che cammina» bianca su un tondo arancio `#B86E12` (contrasto ≥ 3:1, A11Y-4), 56 px (40 px nelle figurine dell'album), nell'angolo in alto a sinistra della foto (a destra c'è già la spunta di «Ascolta e scegli»), con un bordo bianco per staccarsi da qualsiasi foto. Non è un pulsante e non si tocca. Le foto delle persone e degli oggetti restano senza segno.

### 4.2 Esercizio di denominazione (NAME) — è l'esercizio EX-NOM

- **NAME-1 (M)** Mostra una foto a tutto schermo; la paziente prova a dire la parola ad alta voce.
- **NAME-2 (M)** Pulsante "Aiuto" che rivela gli aiuti in ordine crescente: 1) audio della sillaba iniziale + sillaba scritta ("CA…"); 2) parola scritta; 3) audio della parola intera da ripetere.
- **NAME-3 (M)** Autovalutazione con due pulsanti grandi e non giudicanti: "Detta!" (verde) e "Ancora" (neutro, mai rosso).
- **NAME-4 (M)** Registrare per ogni tentativo: parola, esercizio, numero di aiuti usati, esito, durata.
- **NAME-5 (M)** Sessione di 10 parole o tempo libero; pausa possibile in ogni momento. Se le parole in scadenza sono meno di quelle per sessione, si completa con quelle che scadono prima: «Allenati» ha sempre qualcosa da proporre.
- **NAME-6 (M)** Selezione delle parole con ripetizione spaziata semplice (Leitner a 5 scatole): le parole difficili tornano più spesso. Muove le scatole solo EX-NOM: detta senza aiuto → sale di una scatola; con l'aiuto 1 o 2 → resta; con l'aiuto 3 o «Ancora» → torna alla scatola 1. Attese: scatola 1 alla sessione successiva, poi 1, 3, 7 e 14 giorni (dall'inizio del giorno stabilito). La paziente non vede le scatole.
- **NAME-7 (S)** Difficoltà adattiva: se 3 parole di fila richiedono l'aiuto 3, il sistema propone parole più facili o passa alla modalità "Facile" (FB-2). In pratica: dopo 3 tentativi di fila di EX-NOM con l'aiuto massimo, le parole rimaste nel nucleo vengono riordinate dalla più corta alla più lunga.

### 4.3 Sillabe come supporto (SYL)

- **SYL-1 (M)** Ogni parola ha la scomposizione in sillabe (proposta con regole di sillabazione italiana, modificabile dal caregiver).
- **SYL-2 (S)** Esercizio "Componi" (EX-SIL): la paziente tocca le sillabe nell'ordine giusto, ascoltandole. Compare nel secondo canale per le parole che nella stessa sessione hanno avuto «Ancora» in EX-NOM (decisione H4).
- **SYL-3 (C)** Ripetizione di sillabe e frasi a ritmo (EX-RIT), da attivare solo su indicazione del logopedista.

### 4.4 Frasi e dialoghi (SCR) — è l'esercizio EX-DIA

- **SCR-1 (S)** Brevi dialoghi personali (2–4 battute, es. "Vorrei un caffè, per favore"), registrati dal caregiver. Ogni dialogo ha un titolo, una foto facoltativa e da 2 a 4 battute; ogni battuta è dell'«altro» o «sua», con testo e audio. La paziente ripete le battute «sue».
- **SCR-2 (S)** Modalità "leggi insieme": l'audio scorre evidenziando le parole; poi la paziente ripete battuta per battuta con aiuti che si riducono. L'evidenziazione segue il numero di sillabe di ogni parola sulla durata dell'audio, senza allineamento vero con la voce. La ripetizione ha tre livelli: testo intero e audio, solo le prime parole scritte, solo la foto del dialogo (decisione I4). Un dialogo non è legato a una parola: i suoi tentativi non hanno `wordId`.

### 4.5 Riconoscimento vocale (ASR) — opzionale

- **ASR-1 (S)** Riconoscimento offline nel browser con Vosk (vosk-browser, modello italiano piccolo), attivabile dal caregiver.
- **ASR-2 (S)** Grammatica ristretta: vocabolario = parola attesa + `[unk]`; esito positivo solo con confidenza sopra soglia.
- **ASR-3 (S)** In caso di dubbio l'app non dice "sbagliato": chiede l'autovalutazione. Un falso negativo è peggiore di un falso positivo.
- **ASR-4 (C)** Modalità "taratura": per 20 parole il caregiver conferma l'esito, l'app calcola l'accordo ASR–umano e suggerisce la soglia.

Decisioni di M4 per il riconoscimento (confermate il 2026-12-24):

- **J1 · Il modello.** `vosk-model-small-it-0.22` (Apache 2.0, 48 MB, circa 90 MB estratto), riconfezionato in `.tar.gz` e pubblicato nella cartella `models/` dello stesso sito, fuori dalla precache. Il repository non lo contiene: la pubblicazione lo scarica dal sito di Vosk e ne controlla l'impronta SHA-256 (`npm run asr:modello`). Il caregiver lo scarica dalle Impostazioni con «Scarica»: è l'unica richiesta di rete dopo l'installazione, verso lo stesso sito e solo su sua scelta (PERF-4, eccezione a PRIV-1). Poi resta nel tablet (IndexedDB) e funziona in modalità aereo; «Togli» lo cancella.
- **J2 · La libreria.** vosk-browser 0.0.8 (Apache-2.0) ha il motore WebAssembly dentro e lavora in un Web Worker. Si carica solo con l'ASR attivo, ma entra nella precache (circa 6 MB), così funziona offline anche dopo un aggiornamento. Tutto passa dall'interfaccia `Riconoscitore` di `src/asr/`, sostituibile (§14).
- **J3 · Dove ascolta.** Solo in «Dillo tu» e «Azioni» (EX-NOM, EX-AZI), senza pulsanti nuovi. Con l'ASR acceso e il modello pronto, il microfono ascolta mentre la foto è sullo schermo, e un segno blu «Ti ascolto», che non è un pulsante, lo mostra. Se riconosce la parola vale come «Detta!» (fonte `asr`, con la confidenza). Altrimenti non succede niente: «Detta!» e «Ancora» restano sempre (ASR-3) e l'app non dice mai che è sbagliata. Mentre l'app parla (aiuti, parola modello) il microfono non conta, per non sentire la sua stessa voce.
- **J4 · Quando la parola è riconosciuta.** Grammatica: la parola attesa, scritta in minuscolo e senza punteggiatura, più `[unk]`. È riconosciuta se le sue parole compaiono di fila in ciò che il riconoscitore ha sentito, anche con parole in più come l'articolo («la mamma» per «mamma»), e se la confidenza più bassa fra quelle parole è almeno la soglia. Soglia di partenza 0,8 (§14), regolabile da 0,5 a 0,95.
- **J5 · Taratura (ASR-4).** Nelle Impostazioni, «Taratura» propone 20 parole con la foto, in ordine casuale. Per ognuna la paziente prova a dirla, l'app mostra che cosa ha sentito e con quale confidenza, e il caregiver tocca «L'ha detta» o «Non l'ha detta». Alla fine l'app mostra l'accordo con la soglia attuale e suggerisce la soglia con più accordo tra 0,5 e 0,95; a parità sceglie la più alta, perché qui un falso negativo porta solo all'autovalutazione, mentre un falso positivo conterebbe una parola non detta. «Usa questa soglia» la salva. I campioni non si salvano.
- **J6 · Avvio.** Il modello si carica nel Worker quando parte la sessione, non all'apertura dell'app (PERF-2). Finché non è pronto, «Dillo tu» funziona come sempre.

### 4.6 Progressi (PROG)

- **PROG-1 (M)** Minuti di pratica di oggi e della settimana; ore totali verso l'obiettivo di 50 h.
- **PROG-2 (M)** Parole "conquistate": dette senza aiuto in 3 giorni diversi del calendario locale. Contano solo i successi in EX-NOM (la parola detta, non solo riconosciuta), con qualsiasi fonte dell'esito.
- **PROG-3 (S)** Serie di giorni clemente (vedi FB-6).
- **PROG-4 (S)** Album: ogni parola conquistata diventa una figurina colorata. Le parole non ancora conquistate si vedono in grigio, come figurine da trovare; l'album si sfoglia a pagine di 8 con «Avanti» e «Indietro», senza scorrimento (decisione H5).

### 4.7 Area caregiver (CARE)

- **CARE-1 (M)** Accesso con PIN di 4 cifre, salvato come impronta con sale; uscita automatica dopo 5 minuti di inattività. «PIN dimenticato» si sblocca scrivendo «CANCELLA PIN» e fa scegliere un PIN nuovo, senza perdere dati.
- **CARE-2 (M)** Aggiungi parola: foto (fotocamera o galleria, ritaglio quadrato), parola, sillabe, tema, audio della parola e della sillaba iniziale registrati con MediaRecorder.
- **CARE-3 (M)** Modifica, disattiva, elimina parole; gestione dei temi. Al primo accesso ci sono quattro temi modificabili (Famiglia, Casa, Cibo e bevande, Fuori casa); un tema si elimina solo se è vuoto.
- **CARE-4 (M)** Backup ed esportazione di tutto in un file .zip; importazione su altro dispositivo. L'importazione sostituisce tutti i dati, dopo una conferma. Promemoria se l'ultimo backup ha più di 7 giorni o non è mai stato fatto.
- **CARE-5 (M)** Impostazioni: nome della paziente e forma dei complimenti («Brava!» o «Bravo!»), saluto registrato, traguardo giornaliero, durata sessione, esercizi attivi, modalità di aiuto, suoni, ASR, frasi di complimento registrate.
- **CARE-6 (S)** Report per il logopedista (CSV + pagina stampabile): parole, accuratezza senza aiuti per esercizio, aiuto medio e suo andamento, minuti per settimana. Fatto in M2: scheda «Report» con tre tabelle (settimane, con giorni di pratica e umore medio; parole per esercizio, con gradino e andamento dell'aiuto confrontando le ultime 2 settimane con le 2 prima; esercizi cognitivi con soli minuti e livello, COG-2). Ogni tabella si scarica in CSV (separatore «;», virgola decimale, UTF-8 con BOM); la stampa nasconde barra e pulsanti. In M3: tabella «Dialoghi» a parte, perché le battute non sono legate a una parola; nelle settimane «Azioni» conta con «Dillo tu».
- **CARE-7 (S)** Pacchetto dimostrativo di parole comuni con immagini libere, per provare l'app senza dati personali. Fatto in M1: 80 parole con icone OpenMoji (CC BY-SA 4.0), sillabe e audio Piper, in `src/demo/`. In M3 si sono aggiunti 8 verbi con icona OpenMoji e audio Piper ma senza video, 6 frasi e 2 dialoghi; nonna, nonno, mamma e papà sono di tipo «Persona» (decisione I9). Poi allargato a 158 parole (8 persone e 17 azioni), 14 sequenze, 43 frasi con le foto sbagliate e 16 dialoghi; in M9 a 240 parole (12 persone e 30 azioni), 28 sequenze, 90 frasi e 28 dialoghi.
- **CARE-8 (S)** Schede del caregiver per i contenuti di M3: «Frasi» (EX-FRA), «Dialoghi» (EX-DIA) e «Agenda» (COG-4), accanto a «Sequenze». La barra delle schede va a capo se non c'entra (decisione I10).
- **CARE-9 (S)** Scheda «Guida» nell'area caregiver (decisione K2): capitoli brevi, ognuno con una schermata dell'app del pacchetto di prova e 3–4 punti, su come è fatta l'app, primi passi, la sessione, gli aiuti, conquista e album, fasi, gli esercizi e che cosa allenano (una scheda per esercizio, nei gruppi di HOME-5, con la fase da cui compare), contenuti, impostazioni, il riconoscimento vocale (che cosa fa e i passi per configurarlo), report e backup, domande frequenti. Funziona offline, si stampa o si salva in PDF dal pulsante «Stampa». Le schermate si rifanno con `npm run guida:foto`. La barra dell'area caregiver ha in vista Parole, Temi e Guida, e due menu a tendina: «Contenuti» (Frasi, Dialoghi, Sequenze) e «Altro» (Agenda, Report, Impostazioni, Backup).

## 5. Catalogo degli esercizi

Nove esercizi di linguaggio, ciascuno legato a una terapia pubblicata e tutti alimentati dalla stessa lista di parole personali. Il livello di prova dice quanto fidarsi: **A** = trial controllato, spesso già testato come app; **B** = revisioni di studi su casi singoli o piccoli gruppi; **C** = studi pilota o prove indirette, da usare solo su indicazione del logopedista.

| Codice | Esercizio | Cosa allena | Terapia di riferimento | Prova | Come funziona nell'app |
| --- | --- | --- | --- | --- | --- |
| EX-ASC | Ascolta e scegli | Comprensione di parole parlate | Listen-In (Fleming et al., JNNP 2021, RCT crossover, 35 pazienti cronici) | A | L'app pronuncia una parola, lei tocca la foto giusta. Livelli: 2 foto, 4 foto, distrattori che suonano simili o di significato vicino, parola dentro una frase, parola con rumore di fondo |
| EX-NOM | Dillo tu | Recupero delle parole (denominazione) | Big CACTUS (Palmer et al., Lancet Neurol 2019, RCT 278 pazienti); iTalkBetter (Upton et al., eClinicalMedicine 2024) | A | Foto, tentativo a voce, aiuti graduati (sezione 4.2) |
| EX-LEG | Leggi e abbina | Lettura di parole | iReadMore (Woodhead et al., Brain 2018, RCT crossover, 21 pazienti) | A | Parola scritta grande: lei tocca la foto giusta tra 2–4, poi la ascolta e la legge ad alta voce. L'esito è la scelta della foto; la lettura è un invito, senza «Detta!» (decisione H10) |
| EX-DIA | Dialoghi | Frasi funzionali della vita quotidiana | Script training (Cherney et al.; RCT fattoriale con 85 pazienti, JSLHR 2026) | A | Brevi dialoghi personali: ascolto, lettura insieme, ripetizione con aiuti che si riducono (sezione 4.4) |
| EX-SCR | Scrivi | Ortografia, e per effetto anche la denominazione a voce | Copy and Recall Treatment, CART e versione su tastiera T-CART (Beeson et al., JSLHR 2003 e 2013) | B | Copia la parola 3 volte con lettere grandi, poi la scrive a memoria e la ripete ad alta voce. Tastiera a lettere grandi, uso con una mano. Una lettera sbagliata non viene scritta e quella giusta si illumina; conta come aiuto solo nella scrittura a memoria (decisione H3). Per questo non c'è il tasto per cancellare del mockup 07 |
| EX-AZI | Azioni | Verbi | Osservazione di azioni (Marangolo et al., 2010 e 2012; Bonifazi et al., 2013) | B | Breve video di un'azione girato in famiglia (bere, pettinarsi, aprire), poi prova a dire il verbo con aiuti |
| EX-FRA | Chi fa cosa | Parole dentro una frase | Verb Network Strengthening Treatment, VNeST (Edmonds et al., 2009 e 2014) | B | Dato un verbo («cucinare»), sceglie tra foto chi lo fa e su cosa, poi dice la frase intera |
| EX-SIL | Componi | Struttura della parola, come supporto | Pratica clinica con sillabe e anagrammi; prove dirette scarse | C | Tocca le sillabe nell'ordine giusto ascoltandole. È un aiuto ponte, non una terapia a sé |
| EX-RIT | Ritmo e melodia | Produzione nelle afasie non fluenti gravi | Melodic Intonation Therapy (Van der Meulen et al., 2016, pilota RCT con pochi pazienti) | C | Frasi brevi cantilenate a ritmo, con un battito visivo da toccare. Solo su indicazione del logopedista (decisione J7) |

Decisioni di M3 per questi esercizi:

- **I1 · Forma del verbo.** EX-AZI accetta il testo scritto dal caregiver; l'editor consiglia l'infinito («bere»). Le frasi di EX-FRA sono coniugate («La mamma cucina la pasta»).
- **I2 · Video di EX-AZI.** Al massimo 8 secondi, ricompresso a 640 px (circa 1 MB), registrato dall'editor della parola di tipo «Azione» o scelto dalla galleria. Per la paziente il video è muto e si ripete due volte; poi gli aiuti sono quelli di EX-NOM. Un verbo senza video usa la sua foto, come EX-NOM.
- **I3 · Chi fa cosa.** Ogni frase ha un verbo, un «chi» (parola di tipo «Persona») e un «cosa» (oggetto), scelti tra le parole del caregiver, con l'audio della frase intera. La paziente vede il verbo al centro, sceglie chi e cosa tra 2–3 foto (una scelta sbagliata non viene accettata e quella giusta si illumina, H3), poi ascolta e dice la frase: «Detta!» o «Ancora». Il tentativo conta sul verbo. Le foto sbagliate le sceglie il caregiver per ogni frase, da 1 a 2 per parte («Non lo fa» per il chi, «Non c'entra» per il cosa), tra tutte le parole con foto: devono essere senza dubbi, perché un'altra persona di famiglia potrebbe fare la stessa azione (la nonna e la mamma lavano tutte e due la maglietta, il cane no). Al livello 1 si usa 1 foto sbagliata, dal livello 2 fino a 2. Una frase senza foto sbagliate non va negli esercizi e nella scheda «Frasi» ha l'avviso «Scegli le foto sbagliate»; eliminando una parola che era una foto sbagliata, la frase resta senza quella foto.

Decisione di M4 per EX-RIT (confermata il 2026-12-24):

- **J7 · Ritmo e melodia.** Per ora su parole di 2–4 sillabe, non su frasi intere. Le sillabe si cantano su due note morbide generate dall'app (nessun file nuovo): alta sulla penultima sillaba, dove cade l'accento della maggior parte delle parole italiane, bassa sulle altre, una sillaba ogni 1,2 secondi. Tre passi, con una sola azione ciascuno: «Ascolta» (le sillabe si illuminano mentre si sentono, poi si sente la parola), «Insieme» (le note ripartono e lei tocca il tamburo a ogni battito; ogni tocco va bene, anche fuori tempo, A11Y-6), «Tocca a te» (la dice da sola battendo il tamburo, poi «Detta!» o «Ancora»; la risposta giusta si vede e si sente, FB-1). Livelli: 1 = sillabe scritte in tutti i passi; 2 = nel terzo passo solo la foto; 3 = si parte da «Insieme» e nel terzo passo solo la foto. Arriva nel secondo canale dalla fase 4, solo se il caregiver lo attiva (EX-4), per al massimo 2 parole del nucleo che hanno avuto «Ancora» o l'aiuto 3. Non muove le scatole (NAME-6). Aggiornata in M6: se il caregiver ha registrato le sillabe, a ogni battito si sente la sillaba con la sua voce sopra la nota, più piana; senza registrazione resta la sola nota. Le registrazioni sono facoltative, una per sillaba dopo la prima (la prima è quella dell'aiuto di «Dillo tu»); se le sillabe cambiano restano solo quelle delle sillabe uguali e nello stesso posto. Le parole di prova le hanno, generate con Piper, un file per sillaba. Le stesse registrazioni servono a «Componi» (SYL-2): ogni tessera posata fa sentire la sua sillaba. In alto tre segni, che non sono pulsanti, mostrano il passo in corso («Ascolta», «Insieme», «Tocca a te»): qui il tablet non ascolta, l'esito è solo «Detta!» o «Ancora».

Rimane fuori, per ora, la **Semantic Feature Analysis**: funziona meglio nelle afasie fluenti lievi o moderate e si estende poco alle parole non allenate (Efstratiadou et al., JSLHR 2018). Ne entra solo un pezzo, come aiuto «a cosa serve?» dentro EX-NOM.

### Requisiti comuni agli esercizi (EX)

- **EX-1 (M)** Ogni esercizio legge la stessa entità `Word` e scrive `Attempt` con il campo `exercise`, per misurare ogni parola su ogni canale.
- **EX-2 (M)** Ogni esercizio ha 3 livelli di difficoltà e un algoritmo comune che sale o scende di livello in base al successo recente (EX-3). EX-ASC: 1 = 2 foto, 2 = 4 foto, 3 = 4 foto con distrattori simili (stessa sillaba iniziale, poi stesso tema); «parola in una frase» e «rumore di fondo» del catalogo restano per dopo. EX-NOM: il livello decide la lunghezza delle parole (1 = fino a 2 sillabe, 2 = fino a 3, 3 = tutte).
- **EX-3 (M)** Obiettivo di successo per esercizio intorno al 75%: sopra l'85% su 10 tentativi si sale di livello, sotto il 60% si scende. Soglie iniziali, da tarare con il logopedista. Successo = detta, o scelta giusta, senza aiuti. Si guardano gli ultimi 10 tentativi al livello attuale; dopo un cambio di livello il conteggio riparte. Il livello si ricalcola dai tentativi, non si salva.
- **EX-4 (S)** Il caregiver attiva o disattiva ciascun esercizio; quelli di livello C partono sempre disattivati.
- **EX-5 (S)** Le foto delle parole di tipo «Azione» (`kind: 'verb'`) hanno un segno fisso nell'angolo, un'icona di movimento su un tondo arancio, così non si confondono con gli oggetti (decisione K3). Compare in tutti gli esercizi della paziente che mostrano la foto di una parola e nell'album; nessuna parola da leggere.

## 6. Stimolazione cognitiva (COG)

Memoria e attenzione contano per il recupero del linguaggio. Questi esercizi però sono **stimolazione complementare, non terapia**: le prove sono più deboli di quelle sul linguaggio, e l'app non misura né diagnostica le funzioni cognitive.

### Cosa dice la ricerca

- **Perché servono.** Nell'afasia cronica il 37% dei pazienti aveva deficit cognitivi non linguistici; funzioni esecutive e memoria visiva a breve termine predicevano i guadagni della terapia del linguaggio e il loro mantenimento (Gilmore et al., Arch Phys Med Rehabil 2019).
- **Memoria dopo ictus.** Migliora la memoria riferita dal paziente nel breve periodo, senza effetti su umore e autonomia (Cochrane, das Nair et al., 2016).
- **Attenzione dopo ictus.** Nessuna prova convincente di effetti su autonomia, umore e qualità di vita (Cochrane, Loetscher et al., 2019).
- **Allenamento al computer.** Migliora la cognizione generale; sessioni brevi e frequenti funzionano meglio di sessioni lunghe e rare (meta-analisi di 19 trial, JMIR 2025). Gli effetti variano molto da programma a programma.
- **Memoria di lavoro nell'afasia.** Solo studi su casi singoli, con compiti di ripetizione o "n-back" su forme; il trasferimento alla vita quotidiana è poco studiato (Zakariás et al., JSLHR 2019).
- **Attenzione dentro il linguaggio.** Secondo i pazienti, l'attenzione allenata dentro compiti di linguaggio migliorava comunicazione e attenzione più di un allenamento generico al computer (JSLHR 2019).

**Principio di progetto:** niente "brain training" generico. Esercizi brevi, con materiale personale, e quando possibile dentro un compito di linguaggio.

### Esercizi

| Codice | Esercizio | Funzione | Prova | Come funziona |
| --- | --- | --- | --- | --- |
| COG-ASF | Ascolta e fermati | Attenzione selettiva e divisa, dentro il linguaggio | B | Scorre una serie di parole pronunciate; lei tocca solo quando sente un nome di famiglia. Livelli: più veloce, rumore di fondo, due regole insieme («persone e cibi») |
| COG-SEQ | Ricorda la sequenza | Memoria visiva a breve termine | C | Si illuminano 2, poi 3, poi 4 foto personali; lei le tocca nello stesso ordine. Non verbale. Pulsante "Rivedi" senza penalità |
| COG-NBK | Era questa? | Memoria di lavoro | C | Una foto alla volta; tocca quando è uguale alla precedente (1-back). Il 2-back solo se il successo resta alto |
| COG-ORD | Metti in ordine | Funzioni esecutive, pianificazione | C | 3–5 foto di un'attività quotidiana (fare il caffè, apparecchiare) da mettere nella sequenza giusta toccandole (niente trascinamento); alla fine l'app racconta la sequenza a voce |
| COG-AGE | Agenda illustrata | Compenso per la memoria (non un esercizio) | — | Impegni della giornata con foto e audio inseriti dal caregiver; promemoria gentile all'ora giusta |

Decisioni di M3 per questi esercizi:

- **I5 · Ascolta e fermati.** Le parole scorrono con la loro voce: una ogni 2,5 s al livello 1, ogni 1,8 s al livello 2; al livello 3 un rumore di fondo leggero e due regole insieme (le persone e un tema, mostrato con la sua foto). Si tocca «Eccola!» quando passa una parola di tipo «Persona». Nessuna penalità: un nome perso si mostra alla fine, un tocco fuori tempo non conta. Servono almeno 3 persone con l'audio, altrimenti l'esercizio si salta.
- **I6 · Era questa?** La paziente va al suo ritmo con due pulsanti, «Uguale» e «Diversa», invece di toccare entro un tempo. Il 2-back compare solo dopo 3 serie con successo alto.
- **I8 · Agenda.** Il caregiver inserisce impegni con ora, foto e audio, per un giorno o ogni settimana in alcuni giorni. All'ora dell'impegno compare lo stesso invito del promemoria (FB-9); sulla home una piccola scheda «Oggi» mostra il prossimo impegno, senza un pulsante in più.

### Requisiti

- **COG-1 (S)** Ogni esercizio COG dura 3–4 minuti, usa le stesse regole di difficoltà adattiva (EX-3) e di gratificazione (FB-1–FB-5).
- **COG-2 (S)** Nessun punteggio cognitivo mostrato come misura delle capacità: al caregiver solo minuti svolti e livello raggiunto, con la nota che non è un test.
- **COG-3 (S)** Le sequenze per COG-ORD si creano nell'area caregiver: foto in ordine + audio di ogni passo. Scheda «Sequenze»: da 3 a 5 passi, ognuno con una o due parole; la foto si ritaglia al centro, quadrata; i passi si spostano con «su» e «giù».
- **COG-4 (C)** Agenda illustrata con promemoria (COG-AGE), integrata con FB-9 per non moltiplicare le notifiche. Fatto in M3: scheda «Agenda» del caregiver, scheda «Oggi» sulla home senza pulsanti e invito all'ora dell'impegno con «Va bene»; gli inviti compaiono uno alla volta (decisione I8).
- **COG-5 (S)** Gli esercizi COG si attivano solo dopo il parere del logopedista o del neuropsicologo.
- **COG-6 (S)** Colore dedicato al modulo cognitivo (viola) per distinguerlo a colpo d'occhio dagli esercizi di linguaggio.

## 7. Percorso riabilitativo

Il percorso ha tre livelli: la scala di ogni parola, lo schema di ogni sessione e le fasi del programma. Si avanza solo con il successo, mai perché è passato del tempo.

### 7.1 La scala di ogni parola

```
                                              6 · Usala          (in una frase o in un dialogo)
                                     5 · Scrivila                (copia e richiama, poi a memoria)
                          4 · Dillo da sola                      (senza aiuti, in 3 giorni diversi → figurina nell'album)
                3 · Dillo con aiuto                              (sillaba iniziale, parola scritta, modello)
       2 · Leggi e abbina                                        (abbina la parola scritta alla foto)
1 · Ascolta e scegli                                             (la riconosce tra 2–4 foto)
```

L'ordine va dal riconoscere al produrre, coerente con l'indicazione ESO di adattare la difficoltà. È però una scelta di progetto, non una sequenza testata in un trial: il logopedista può saltare o riordinare i gradini (es. saltare il 2 se la lettura è molto compromessa, anticipare il 5 se la scrittura è più conservata del parlato).

### 7.2 Lo schema di una sessione (15–20 minuti)

1. **Riscaldamento (2 min):** EX-ASC su parole già conquistate, oppure un esercizio COG a giorni alterni, per partire con un successo. Se gli esercizi cognitivi sono attivi (COG-5), nei giorni alterni il riscaldamento è COG-SEQ o COG-ORD per circa 3 minuti, alternandoli (decisione H9).
2. **Nucleo (10 min):** EX-NOM sulle parole in scadenza secondo la ripetizione spaziata. Dalla fase 3 i verbi con un video fanno EX-AZI invece di EX-NOM, e il riscaldamento cognitivo ruota tra COG-SEQ, COG-ORD, COG-ASF e COG-NBK (decisione I7).
3. **Secondo canale (5 min):** EX-LEG o EX-SCR sulle stesse parole del nucleo, fino a 4 parole e al massimo 2 di EX-SCR. Le parole che nel nucleo hanno avuto «Ancora» fanno invece EX-SIL (decisione H4). Dalla fase 3, fino a 2 EX-FRA sui verbi del nucleo che hanno frasi (decisione I7).
3b. **Dialogo (3 min, dalla fase 4):** un dialogo per sessione, prima della chiusura (decisione I7).
4. **Chiusura (1 min):** una parola facile, riepilogo positivo, festa. La parola facile è, in ordine: EX-NOM su una parola conquistata non usata nel nucleo; altrimenti EX-ASC su una parola già riconosciuta; altrimenti EX-NOM in «Facile» sulla parola detta con meno aiuti nella sessione. Se anche lì la risposta è «Ancora», la fine resta positiva e non si aggiungono parole.

Con 2 sessioni al giorno per 4–5 giorni si arriva a circa 3 ore a settimana, la soglia suggerita da ESO 2025, e a 50 ore in circa 4 mesi.

### 7.3 Le fasi del programma

| Fase | Esercizi attivi | Si sblocca quando (proposta da tarare) |
| --- | --- | --- |
| 1 · Le prime parole | EX-ASC, EX-NOM | Subito |
| 2 · Più canali | + EX-LEG, EX-SCR, EX-SIL, COG-SEQ, COG-ORD | 20 parole conquistate, oppure decisione del logopedista |
| 3 · Verbi e frasi | + EX-AZI, EX-FRA, COG-ASF, COG-NBK | 40 parole conquistate, oppure decisione del logopedista |
| 4 · Dialoghi | + EX-DIA; EX-RIT se indicato | Via libera del logopedista |

Una fase sbloccata non chiude le precedenti: le parole già conquistate tornano nel riscaldamento e nel ripasso.

- **PATH-1 (M)** Stato di ogni parola sulla scala, visibile al caregiver. I gradini 1, 2, 3, 5 e 6 si superano con un esito positivo del loro esercizio (ASC, LEG, NOM o AZI anche con aiuti, SCR, FRA) in 2 giorni diversi; il gradino 4 coincide con «parola conquistata». I gradini il cui esercizio non è attivo si saltano. Il gradino attuale è quello dopo il più alto superato: chi dice la parola la sa anche riconoscere, anche se non ha mai fatto EX-ASC su di essa. Il gradino 6 si supera solo con EX-FRA: un dialogo non è legato a una parola (decisione I4).
- **PATH-2 (M)** Generatore di sessione che segue lo schema 7.2. Dopo «Allenati» una schermata «Iniziamo!» di circa 1,5 secondi, senza numeri né conto alla rovescia, precede la prima parola.
- **PATH-3 (S)** Sblocco delle fasi con conferma del caregiver e schermata «Il mio cammino» per la paziente. «Il mio cammino» è il terzo pulsante della home: come «I miei progressi» ha 3 parole, per il possessivo (F2). Il caregiver può aprire la fase anche prima della soglia, con una conferma; una fase si può aprire solo quando i suoi esercizi hanno le schermate.

## 8. Gratificazione e feedback

Ogni sessione deve lasciare la sensazione di avercela fatta. Le regole uniscono le prove sull'apprendimento con il bisogno di sostenere l'umore.

### Cosa dice la ricerca

- **La risposta giusta va sempre data.** In uno studio sulla denominazione, sbagliare senza ricevere poi la parola corretta non dava più beneficio delle parole non allenate; con il feedback miglioravano sia l'apprendimento «senza errori» sia quello «con errori» (McKissock e Ward, Neuropsychol Rehabil 2007).
- **Senza errori o con errori dà risultati simili.** Una revisione del 2023 (JSLHR) indica un vantaggio della pratica di recupero, cioè provare a ricordare prima di ricevere l'aiuto.
- **Aiuti crescenti e decrescenti funzionano uguale,** ma i pazienti preferivano quelli decrescenti, che danno più successi e meno fallimenti (Conroy et al., 2009).
- **Il calo degli aiuti necessari è un buon segnale.** In un protocollo di ricerca su 30 pazienti, la riduzione del livello di aiuto già nella prima sessione era il predittore più forte della risposta alla terapia.
- **Più feedback non vuol dire meglio.** Nello script training al computer la quantità di feedback durante l'esercizio non ha avuto effetti significativi (Cherney et al.).
- **L'umore è a rischio.** La depressione è molto frequente nell'afasia (stima storica: circa 70%).

### Regole per l'app (FB)

- **FB-1 (M)** Dopo ogni tentativo, riuscito o no, l'app mostra e fa sentire la risposta giusta e la paziente può ripeterla. Mai lasciarla senza la risposta. In EX-NOM «Ancora» mostra la parola scritta, la fa sentire e dice «Ci riproviamo insieme»; la parola non si ripete subito nella stessa sessione. In EX-ASC, se tocca un'altra foto, non c'è nessun segnale negativo: la foto giusta si illumina e la parola si risente. Un solo tentativo per parola.
- **FB-2 (M)** Due modalità di aiuto: «Prova tu» (crescente, predefinita: prima il tentativo, poi gli aiuti) e «Facile» (decrescente: prima il modello, poi gli aiuti si tolgono). L'app propone «Facile» quando una sessione scende sotto il 60% di successo, oppure su scelta del caregiver. In pratica: dopo almeno 5 tentativi di EX-NOM in «Prova tu» con meno del 60% di successi senza aiuti, la sessione continua da sola in «Facile», senza chiedere niente alla paziente. In «Facile», per ogni parola: si parte dal modello (parola scritta e audio); dopo un «Detta!» resta la sola sillaba iniziale, dopo un altro la sola foto. «Ancora» chiude la parola; il tentativo registra l'aiuto più debole con cui la parola è stata detta (0 se con la sola foto).
- **FB-3 (M)** Feedback a tre livelli:
  - *Piccolo*, a ogni tentativo: suono morbido e scintilla sul pulsante; anche «Ancora» riceve un «Ci riproviamo insieme».
  - *Medio*, risposta giusta senza aiuti: coriandoli e un complimento con la voce di un familiare, scelto a caso tra 5–10 frasi registrate, mai lo stesso due volte di fila. Finché non ci sono complimenti registrati si usa «Brava!»/«Bravo!» con la voce sintetica (A11Y-1).
  - *Grande*, traguardo giornaliero o parola conquistata: animazione più lunga, figurina nell'album, messaggio speciale di un familiare sbloccato.
- **FB-4 (M)** I progressi si raccontano come sforzo e conquiste: minuti, parole conquistate, «ti servono meno aiuti della settimana scorsa». Quest'ultima frase compare solo se la media degli aiuti per tentativo di EX-NOM di questa settimana è più bassa di quella della settimana prima, con almeno 5 tentativi in ciascuna. Nessuna percentuale di errore mostrata alla paziente: gli errori stanno solo nel report del caregiver.
- **FB-5 (M)** Fine sessione sempre con una parola facile e un riepilogo positivo: «Oggi 18 minuti, 3 parole dette da sola, 1 figurina nuova». I minuti sono quelli di tutta la giornata, sessione compresa; se il traguardo del giorno viene raggiunto proprio in questa sessione c'è la festa grande (FB-3).
- **FB-6 (S)** Serie di giorni clemente: conta raggiungere 4 giorni su 7, un giorno saltato non azzera nulla.
- **FB-7 (S)** Piccole sorprese occasionali scelte dal caregiver: una foto di famiglia nuova, una canzone preferita alla fine della settimana. Una sorpresa compare alla fine della sessione con cui la paziente raggiunge per la prima volta i 4 giorni della settimana; una alla volta, nell'ordine scelto dal caregiver (decisione H7).
- **FB-8 (S)** Termometro dell'umore facoltativo a fine sessione (tre faccine). Il caregiver vede l'andamento; se resta basso per più giorni, l'app suggerisce di parlarne con il medico o il logopedista. Non è uno strumento diagnostico. Le faccine sono verde, grigia e blu, mai rosse. «Basso per più giorni» vuol dire la faccina più triste in 3 giorni diversi negli ultimi 7; l'avviso compare solo nell'area caregiver (decisione H8).
- **FB-9 (S)** Un solo promemoria al giorno, all'ora scelta, con la voce di un familiare; nessun promemoria se ha già praticato. Una PWA offline non può mandare notifiche affidabili ad app chiusa senza un server, quindi (decisione H1): se l'app è aperta all'ora scelta e la paziente non ha ancora praticato, compare un invito gentile con la voce registrata; per l'app chiusa l'area caregiver spiega come impostare una sveglia ricorrente nell'app Orologio di Android. L'invito compare sulla home, dall'ora scelta fino a fine giornata, e fa sentire il saluto registrato della famiglia (`greetingAudioId`); «Allenati» e «Più tardi». Un orario vuoto vuol dire nessun promemoria.

**Vietato:** punteggi negativi, vite, timer, classifiche, colore rosso, suoni di errore, conteggio degli errori mostrato alla paziente, notifiche insistenti, progressi persi per un giorno saltato.

## 9. Requisiti non funzionali

### 9.1 Accessibilità per l'afasia (A11Y)

- **A11Y-1** Ogni azione è rappresentata da icona + audio + al massimo 1–2 parole di testo; il testo non è mai l'unico canale. Unica eccezione: «I miei progressi» (3 parole), perché il possessivo dà senso di controllo (P6). Per scelta dopo le prime prove, **nessun pulsante dice la sua etichetta** (la voce rallentava i passaggi): l'audio di un'azione è il suo risultato (la parola in «Ascolta», gli aiuti, il feedback dopo «Detta!» e «Ancora»). La voce sintetica resta solo per alcune frasi di feedback («Che bella sessione!», «Traguardo di oggi raggiunto», «Ci riproviamo insieme», «Brava!»/«Bravo!»): file audio generati in fase di sviluppo con una sintesi vocale open-source (Piper, voce `it_IT-paola-medium` lenta) e inclusi nell'app; sul tablet non c'è sintesi vocale.
- **A11Y-2** Bersagli tattili ≥ 72 px (uso con la sola mano sinistra in caso di emiparesi destra); spaziatura ≥ 24 px. Unica eccezione la tastiera di EX-SCR: tasti ≥ 72 px con spazio di 12 px, QWERTY con È in orizzontale e in ordine alfabetico a 7 lettere per riga in verticale (decisione H2); sullo smartphone solo le lettere della parola e qualcuna in più, 3 per riga (decisione L2).
- **A11Y-3** Testo ≥ 28 px per le etichette, ≥ 48 px per la parola target; font Atkinson Hyperlegible (licenza OFL).
- **A11Y-4** Contrasto WCAG AAA per testo grande: ≥ 4,5:1 per tutto il testo (le etichette sono ≥ 28 px, quindi "testo grande"), ≥ 3:1 per le icone principali. Sull'arancio solo testo scuro; per il testo bianco su blu si usa una tonalità più scura (`#356BAD`); per le icone arancio su bianco `#B86E12`. Verificato da un test automatico sui colori del tema.
- **A11Y-5** Una sola azione principale per schermata; nessun gesto complesso (swipe, doppio tocco, pressione prolungata, trascinamento). L'azione principale è l'unica a colore pieno; le altre hanno solo il bordo (es. in EX-NOM «Detta!» è piena, «Aiuto» e «Ancora» no).
- **A11Y-6** Nessun limite di tempo per rispondere; nessun suono o colore che segnali "errore".
- **A11Y-7** Orientamento orizzontale prioritario, verticale supportato.
- **A11Y-8** Uscita accidentale impossibile: il README spiega come usare il blocco app di Android.
- **A11Y-9** Funziona anche su uno smartphone Android in verticale, da 360 px di larghezza, per la paziente e per il caregiver, con le stesse misure minime di A11Y-2 e A11Y-3: niente esce dallo schermo e niente si sovrappone. Le schermate della paziente stanno in una sola schermata senza scorrere, come sul tablet.

Decisioni di M7 per lo smartphone (approvate il 2026-12-25):

- **L1 · Dove si adatta.** Le regole valgono sotto i 600 px di larghezza (media query `max-width: 599px`), solo in verticale: in orizzontale un telefono è alto circa 360 px, troppo poco per le misure della paziente. Al massimo 2 foto per riga; i pallini dell'avanzamento restano su una riga, più piccoli, perché non si toccano, sotto «Pausa». Dove l'altezza non basta si toglie ciò che si ripete o è decorativo: nella home, con un impegno di oggi, i pallini della settimana lasciano il posto all'impegno; nel «Mio cammino» le tappe diventano righe e la tappa attuale non ripete il conteggio della frase in basso; a fine sessione la stella del titolo e i nomi delle figurine non si vedono. In «I miei progressi» l'album si apre a parte con «Album», 4 figurine per pagina.
- **L2 · La tastiera di «Scrivi».** L'alfabeto intero non ci sta (7 righe da 4 tasti sono 576 px solo di tasti): sul telefono la tastiera ha le lettere della parola più almeno due lettere in più, scelte tra le più comuni, in ordine alfabetico, 3 tasti da 72 px per riga con 12 px di spazio (9 tasti, 12 per le parole con molte lettere diverse). Sopra, in una riga, la foto piccola, «Ascolta» e le copie. Decisa il 2026-12-25 dopo aver misurato lo schermo; sul telefono l'esercizio è un po' più facile che sul tablet.
- **L3 · L'area caregiver.** Sul telefono un solo menu a tendina («Menu») con tutte le schede, e accanto «Esci», che resta sempre in vista; l'elenco delle parole su 2 colonne; nell'editor la foto non è più larga di 260 px; la guida resta con le schermate del tablet.

Decisioni di M8 (approvate il 2026-12-25):

- **N1 · La chiusura chiude al primo «Detta!».** Nell'ultima parola della sessione (FB-5), anche in «Facile» basta un «Detta!»: la parola si chiude subito con il successo e la risposta giusta. Togliere un aiuto dopo «Detta!» faceva comparire la sillaba e la faceva sentire, come se la paziente avesse toccato «Aiuto». Nelle altre parole «Facile» resta com'è (decisione E1); «Ancora» non cambia.
- **N2 · Frasi di tutti i giorni.** In «Chi fa cosa» la scena dev'essere quella che la paziente si aspetta nella vita di casa: chi fa l'azione è di solito un familiare, e una persona con un mestiere (dottore, infermiera, poliziotto) fa solo un'azione del suo lavoro («Il poliziotto guida l'auto», non «Il dottore guida l'autobus»). Anche l'azione e l'oggetto vanno insieme in modo naturale («ascolta la radio», non «ascolta la chitarra»). Vale per le frasi di prova, controllate da un test, e come consiglio per quelle del caregiver; si aggiunge alla regola di I3 sulle foto sbagliate.

### 9.2 Offline e prestazioni (PERF)

- **PERF-1** Funziona interamente offline dopo la prima installazione.
- **PERF-2** Avvio < 2 s su tablet Android di fascia media (es. 4 GB RAM).
- **PERF-3** Passaggio tra parole < 300 ms; immagini ridimensionate al caricamento (lato lungo 1024 px, WebP).
- **PERF-4** Il modello ASR (~50 MB) si scarica solo se l'ASR viene attivato.

### 9.3 Privacy e sicurezza (PRIV)

- **PRIV-1** Nessuna chiamata di rete a runtime: niente analytics, CDN o font remoti. Unica eccezione, il modello ASR che il caregiver sceglie di scaricare dallo stesso sito (PERF-4, decisione J1).
- **PRIV-2** Tutti i dati in IndexedDB sul dispositivo; richiedere `navigator.storage.persist()` per evitare cancellazioni automatiche.
- **PRIV-3** Nessun dato personale nel repository: la cartella `content/` locale è in `.gitignore`.
- **PRIV-4** Il PIN è una barriera d'uso, non crittografia: documentarlo onestamente.

### 9.4 Qualità del codice (CODE)

- **CODE-1** TypeScript in modalità strict; lint e format automatici.
- **CODE-2** Logica di dominio (scheduling, statistiche, sillabazione, livelli) in moduli puri testabili, separati dalla UI.
- **CODE-3** Interfaccia in italiano, con testi in un file di stringhe per poter aggiungere altre lingue.

## 10. Architettura e stack

Una single-page app statica, senza backend: build con Vite, distribuita su GitHub Pages, installata come PWA su Android tramite Chrome.

| Livello | Scelta | Licenza | Note |
| --- | --- | --- | --- |
| Linguaggio | TypeScript | Apache-2.0 | strict |
| UI | Svelte 5 + Vite | MIT | componenti semplici, bundle piccolo |
| PWA | vite-plugin-pwa (Workbox) | MIT | precache di tutti gli asset |
| Dati | Dexie.js su IndexedDB | Apache-2.0 | foto e audio come Blob |
| Audio | MediaRecorder + Web Audio API | standard web | registrazione in Opus/WebM |
| ASR (opzionale) | vosk-browser + modello `vosk-model-small-it` | Apache-2.0 | in Web Worker; libreria poco aggiornata, isolarla dietro un'interfaccia |
| Backup | fflate (zip) | MIT | export/import |
| Festa | canvas-confetti | ISC | animazioni di successo |
| Font | Atkinson Hyperlegible | OFL | incluso nel bundle |
| Icone | Lucide o Tabler Icons | ISC / MIT | grandi e lineari |
| Immagini demo | OpenMoji | CC BY-SA 4.0 | attribuzione nel README |
| Test | Vitest + Playwright | MIT / Apache-2.0 | unit + end-to-end |
| CI/CD | GitHub Actions → GitHub Pages | — | alternativa: Codeberg + Forgejo Actions |
| Licenza progetto | GPL-3.0-or-later | — | |

Struttura del repository:

```
parole-mie/
  src/
    domain/        # logica pura: scheduler, livelli, stats, sillabazione, tipi
    data/          # Dexie: schema, repository, backup
    audio/         # registrazione, riproduzione, cache
    asr/           # interfaccia Recognizer + implementazione Vosk
    exercises/     # un modulo per esercizio (asc, nom, leg, scr, sil, azi, fra, dia, rit, cog-*)
    ui/
      patient/     # Home, Sessione, Progressi, Cammino, Fine sessione
      caregiver/   # PIN, Parole, Temi, Sequenze, Impostazioni, Report, Backup
      components/  # BigButton, PhotoCard, HintBar, ProgressRing, Celebration
    i18n/it.ts
    demo/          # pacchetto dimostrativo: parole di prova con immagini libere e voce sintetica
  tests/
  docs/            # SPEC.md, PROMPTS.md, CHANGELOG.md, mockups/
  CLAUDE.md
```

Il pacchetto dimostrativo sta in `src/demo/` e non in `public/`: i suoi file entrano nell'app con gli import di Vite, senza `fetch` (PRIV-1), in un pezzo che si carica solo quando il caregiver preme «Carica parole di prova».

## 11. Modello dati

Undici tabelle Dexie, con `sentences`, `dialogues` e `agenda` aggiunte nella versione 2 dello schema (M3); `settings` contiene un solo record; i media sono Blob nella stessa base dati, così il backup è un unico file. I booleani, come `Word.active`, non sono indicizzabili in IndexedDB: si filtrano in memoria.

```ts
type ExerciseCode =
  | 'ASC' | 'NOM' | 'LEG' | 'SCR' | 'SIL' | 'AZI' | 'FRA' | 'DIA' | 'RIT'
  | 'COG-ASF' | 'COG-SEQ' | 'COG-NBK' | 'COG-ORD';

interface Word {
  id: string;            // uuid
  text: string;          // "caffè"
  syllables: string[];   // ["caf", "fè"]
  themeId: string;
  imageId: string;       // -> Media
  audioWordId?: string;  // -> Media, voce del caregiver
  audioFirstSyllableId?: string;
  audioSyllableIds?: (string | null)[]; // -> Media, una per sillaba, facoltative (decisione J7)
  videoId?: string;      // -> Media, per EX-AZI (verbi)
  kind: 'noun' | 'verb' | 'name';
  active: boolean;
  createdAt: number;
}

interface Theme { id: string; name: string; imageId?: string; order: number; }

interface Media { id: string; kind: 'image' | 'audio' | 'video'; mime: string; blob: Blob; }

interface Sequence {     // per COG-ORD
  id: string; title: string;
  steps: { imageId: string; audioId?: string; label: string }[];
}

interface Sentence {     // per EX-FRA (decisione I3)
  id: string;
  verbId: string;        // -> Word di tipo 'verb'
  agentId: string;       // -> Word di tipo 'name' (chi)
  objectId: string;      // -> Word (che cosa)
  text: string;          // "La mamma cucina la pasta"
  audioId?: string;      // -> Media, la frase intera
  agentFoilIds?: string[];  // -> Word, foto sbagliate per il chi (1–2, I3)
  objectFoilIds?: string[]; // -> Word, foto sbagliate per il cosa (1–2, I3)
}

interface Dialogue {     // per EX-DIA (SCR-1, decisione I4)
  id: string; title: string; imageId?: string;
  lines: { who: 'altro' | 'lei'; text: string; audioId?: string }[]; // da 2 a 4
}

interface AgendaItem {   // COG-4 (decisione I8)
  id: string;
  time: string;          // "10:30"
  date?: string;         // "2026-12-28": una volta sola
  weekdays?: number[];   // 1 = lunedì … 7 = domenica: ogni settimana
  label: string; imageId?: string; audioId?: string;
}

interface Attempt {
  id: string;
  wordId?: string;       // assente per esercizi COG non legati a una parola
  sessionId: string;
  exercise: ExerciseCode;
  level: 1 | 2 | 3;
  hintMode: 'prova' | 'facile';
  at: number;
  hintsUsed: 0 | 1 | 2 | 3;
  result: 'said' | 'again';
  source: 'self' | 'asr' | 'caregiver';
  asrConfidence?: number;
  durationMs: number;
}

interface Session {
  id: string; startedAt: number; endedAt?: number; activeMs: number;
  exercises: ExerciseCode[]; mood?: 1 | 2 | 3;
}

interface WordProgress {  // derivato, ricalcolabile dagli Attempt
  wordId: string;
  box: 1 | 2 | 3 | 4 | 5; // Leitner
  dueAt: number;
  daysSaidUnaided: string[]; // date ISO, "conquistata" a 3
  ladderStep: 1 | 2 | 3 | 4 | 5 | 6;
}

interface Settings {
  pinHash: string; patientName: string; patientGender: 'f' | 'm';
  greetingAudioId?: string; lastBackupAt?: number;
  dailyGoalMin: number; sessionSize: number;
  hintsEnabled: boolean; defaultHintMode: 'prova' | 'facile';
  enabledExercises: ExerciseCode[]; phase: 1 | 2 | 3 | 4;
  praiseAudioIds: string[]; soundsOn: boolean;
  asrEnabled: boolean; asrThreshold: number;
  reminderTime?: string; // "17:30"; vuoto = nessun promemoria (FB-9)
  cogApproved: boolean;   // esercizi cognitivi approvati dal logopedista (COG-5)
  moodEnabled: boolean;   // termometro dell'umore a fine sessione (FB-8)
  themeChoice: boolean;   // scelta del tema prima della sessione (HOME-4)
  exerciseChoice: boolean; // scelta del gruppo di esercizi prima della sessione (HOME-5)
  surprises: Surprise[];  // sorprese del caregiver, in ordine (FB-7)
}

interface Surprise { id: string; mediaId: string; kind: 'image' | 'audio'; shownAt?: number; }
```

- Il tempo di pratica (`activeMs`) esclude le pause oltre 60 s senza interazione: un intervallo più lungo non conta per niente, e non conta il tempo passato in «Pausa». Una sessione conta nel giorno in cui è iniziata.
- I campi di `Settings` aggiunti in M2 non richiedono una migrazione: le impostazioni sono un solo record, completato con i valori predefiniti alla lettura.
- Lo schema è versionato con le migrazioni di Dexie; il backup include `schemaVersion`.

## 12. Piano di sviluppo

Cinque milestone in sequenza; si passa alla successiva solo dopo la verifica.

| Milestone | Contenuto | Requisiti | Verifica per passare oltre |
| --- | --- | --- | --- |
| **M0 · Scheletro** | Vite + Svelte + PWA, schema Dexie, componenti base, font, CI e pubblicazione su GitHub Pages | PERF-1, PRIV-1–3, CODE-1–3 | Si installa sul tablet Android e si apre in modalità aereo |
| **M1 · Prima versione usabile** | Area caregiver, Ascolta e scegli, Dillo tu con aiuti, ripetizione spaziata, feedback e festa, fine sessione | EX-ASC, EX-NOM, EX-1–3, FB-1–5, PATH-1–2, HOME-1–3, NAME-1–6, SYL-1, PROG-1–2, CARE-1–5, A11Y | Una settimana di prova con la paziente, poi revisione con il logopedista |
| **M2 · Più canali e gioco** | Leggi e abbina, Scrivi, Componi, Ricorda la sequenza, Metti in ordine, album, cammino, umore, report | EX-LEG, EX-SCR, EX-SIL, COG-SEQ, COG-ORD, COG-1–3, COG-5–6, PATH-3, FB-6–9, PROG-3–4, CARE-6–7, HOME-4, NAME-7 | La paziente si allena almeno 4 giorni su 7 di sua iniziativa |
| **M3 · Verbi, frasi e dialoghi** | Azioni da video di famiglia, Chi fa cosa, dialoghi personali, Ascolta e fermati, Era questa?, agenda | EX-AZI, EX-FRA, EX-DIA, SCR-1–2, COG-ASF, COG-NBK, COG-4, CARE-8 | Il logopedista approva gli script scelti |
| **M4 · Riconoscimento vocale (facoltativo)** | Vosk offline in Web Worker, grammatica ristretta, taratura con il caregiver; ritmo e melodia se indicato | ASR-1–4, PERF-4, EX-RIT, SYL-3 | — |
| **M5 · Scelta e guida** | Scelta del gruppo di esercizi per la paziente, segno sulle foto delle azioni, guida illustrata per il caregiver | HOME-5, CARE-9, EX-5 | La paziente sceglie da sola un gruppo e la sessione finisce con un successo; il caregiver trova le risposte nella guida |
| **M6 · Rifinitura dopo la prova** | Correzioni e miglioramenti che emergono dalle prove sul tablet e con la paziente | Requisiti esistenti indicati commit per commit | Ogni problema segnalato nella prova è corretto o ha una decisione scritta |
| **M7 · Smartphone** | Tutte le schermate della paziente e del caregiver su uno smartphone in verticale da 360 px | A11Y-9 | Su uno smartphone niente esce dallo schermo o si sovrappone, e la paziente completa una sessione |
| **M8 · Rifinitura dopo la prova sul telefono** | Correzioni che emergono dalle prove sul tablet e sullo smartphone dopo M7 | Requisiti esistenti indicati commit per commit | Ogni problema segnalato nella prova è corretto o ha una decisione scritta |
| **M9 · Più contenuti di prova** | Circa il doppio del materiale di prova per tutti gli esercizi: parole, azioni, persone, frasi, sequenze e dialoghi | CARE-7, EX-FRA (N2), COG-ORD, EX-DIA, COG-ASF | Ogni esercizio ha abbastanza materiale di prova da ripetere poco tra una sessione e l'altra |

La milestone 1 è il minimo che serve alla paziente per iniziare. Tutto il resto si decide dopo averla vista usare l'app per una settimana.

## 13. Criteri di accettazione e test

- [ ] Dopo l'installazione, con il tablet in modalità aereo, tutte le funzioni M funzionano.
- [ ] Il caregiver aggiunge una parola completa (foto, sillabe, 2 audio) in meno di 90 secondi.
- [ ] La paziente completa una sessione senza aiuto esterno dopo una prova guidata (osservazione diretta).
- [ ] Nessuna schermata paziente richiede di leggere più di 2 parole per proseguire.
- [x] Tutti i bersagli tattili misurano ≥ 72 px (test Playwright sulle dimensioni). Automatico: `controllaBersagli` in ogni schermata paziente dei test end-to-end, in orizzontale e in verticale.
- [x] Nessun elemento rosso e nessun suono di errore nelle schermate paziente (test automatico sui colori del tema). Automatico: `theme.test.ts` e `controllaNessunRosso` nei test end-to-end.
- [ ] Lighthouse: PWA installabile, Accessibility ≥ 95, nessuna richiesta di rete a runtime.
- [x] Export seguito da import su un browser pulito ripristina parole, media e progressi identici. Automatico: `src/data/backup.test.ts`, su una base dati vuota.
- [x] Unit test per: scheduler Leitner, livelli adattivi (EX-3), calcolo minuti attivi, "parola conquistata", gradino sulla scala, generatore di sessione, sillabazione italiana (≥ 50 casi tra cui gl, gn, sc, doppie, dittonghi, iati). Automatico: i test in `src/domain/` (sillabazione: 127 casi).
- [x] Test end-to-end: flusso caregiver (aggiungi parola) e flusso paziente (sessione completa con aiuti e fine sessione). Automatico: `tests/e2e/caregiver.spec.ts`, `esercizi.spec.ts`, `fine-sessione.spec.ts`; per M3 anche `azioni.spec.ts`, `chi-fa-cosa.spec.ts`, `dialoghi.spec.ts`, `cognitivi.spec.ts` e `agenda.spec.ts`.
- [ ] Prova d'uso di una settimana con la paziente; annotare dove si blocca e rivedere con il logopedista.

## 14. Fuori ambito, rischi e avvertenze

**Fuori ambito:** diagnosi, test standardizzati, account e cloud, condivisione in tempo reale col logopedista, comunicazione aumentativa (CAA), app per più pazienti, stimolazione cerebrale, terapie di gruppo.

| Rischio | Impatto | Mitigazione |
| --- | --- | --- |
| Esercizi non adatti al profilo clinico (es. aprassia non riconosciuta) | Frustrazione, tempo sprecato | Validare parole, aiuti ed esercizi attivi col logopedista prima dell'uso |
| Frustrazione o calo dell'umore | Abbandono | Gratificazione (sez. 8), sessioni brevi, caregiver presente nelle prime settimane |
| ASR che sbaglia | Feedback falso, sfiducia | ASR spento di default, soglia conservativa, mai "sbagliato" automatico |
| Perdita dei dati per pulizia del browser | Progressi persi | `storage.persist()`, promemoria di backup settimanale nell'area caregiver |
| vosk-browser non più mantenuto | ASR inutilizzabile in futuro | Interfaccia `Recognizer` sostituibile (es. Whisper via transformers.js) |
| Dati sanitari pubblicati per errore | Violazione della privacy | `.gitignore`, pacchetto demo separato, controllo pre-commit sui file in `content/` |

**Avvertenza:** progetto personale e sperimentale, non è un dispositivo medico, non sostituisce la logopedia; va usato con la supervisione di un professionista.

## 15. Bibliografia essenziale

- Brady MC et al. (2025). European Stroke Organisation (ESO) guideline on aphasia rehabilitation. *European Stroke Journal*.
- Brady MC et al. (2016). Speech and language therapy for aphasia following stroke. *Cochrane Database Syst Rev*, CD000425.
- RELEASE Collaborators (2022). Dosage, intensity, and frequency of language therapy for aphasia. *Stroke*, 53:956–967.
- Breitenstein C et al. (2017). Intensive speech and language therapy in chronic aphasia after stroke (FCET2EC). *Lancet*, 389:1528–1538.
- Palmer R et al. (2019). Self-managed computerised speech and language therapy for chronic aphasia (Big CACTUS). *Lancet Neurology*, 18(9):821–833.
- Upton E et al. (2024). Efficacy of a gamified digital therapy for speech production in chronic aphasia (iTalkBetter). *eClinicalMedicine*, 70:102483.
- Fleming V et al. (2021). Efficacy of spoken word comprehension therapy in chronic aphasia (Listen-In). *J Neurol Neurosurg Psychiatry*, 92(4):418–424.
- Woodhead ZVJ et al. (2018). Randomized trial of iReadMore word reading training in central alexia. *Brain*, 141(7):2127–2141.
- Cherney LR et al. (2008). Computerized script training for aphasia. *Am J Speech Lang Pathol*; RCT fattoriale su dose e generalizzazione, *JSLHR* 2026.
- Beeson PM et al. (2003). Writing treatment for severe aphasia: who benefits? *JSLHR*, 46:1038–1060; Beeson PM et al. (2013). Writing treatment for aphasia: a texting approach. *JSLHR*, 56(3):945–955.
- Marangolo P et al. (2010, 2012). Action observation and verb retrieval in aphasia. *Neuropsychologia*; *PLoS ONE*.
- Edmonds LA et al. (2009). Verb Network Strengthening Treatment (VNeST). *Aphasiology*, 23(3):402–424.
- Van der Meulen I et al. (2016). Melodic Intonation Therapy in chronic aphasia: pilot RCT. *Front Hum Neurosci*, 10:533.
- Efstratiadou EA et al. (2018). A systematic review of semantic feature analysis therapy studies for aphasia. *JSLHR*, 61(5):1261–1278.
- McKissock S, Ward J (2007). Do errors matter? Errorless and errorful learning in anomic picture naming. *Neuropsychol Rehabil*, 17(3):355–373.
- Conroy P, Sage K, Lambon Ralph MA (2009). The effects of decreasing and increasing cue therapy. *Aphasiology*, 23(6):707–730.
- Barbera DS et al. (2021). NUVA: a naming utterance verifier for aphasia treatment. *Computer Speech & Language*.
- Gilmore N et al. (2019). Non-linguistic cognitive factors predict treatment-induced recovery in chronic post-stroke aphasia. *Arch Phys Med Rehabil*, 100(7):1251–1258.
- das Nair R et al. (2016). Cognitive rehabilitation for memory deficits after stroke. *Cochrane Database Syst Rev*, CD002293.
- Loetscher T et al. (2019). Cognitive rehabilitation for attention deficits following stroke. *Cochrane Database Syst Rev*, CD002842.
- Gao M et al. (2025). Effectiveness of computerized cognitive training in post-stroke cognitive impairment. *J Med Internet Res*, 27:e73140.
- Zakariás L et al. (2019). The methodological quality of short-term/working memory treatments in post-stroke aphasia. *JSLHR*, 62(6):1979–2001.
