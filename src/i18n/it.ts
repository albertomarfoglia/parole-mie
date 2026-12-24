/**
 * Testi dell'interfaccia in italiano (CODE-3). Nessun testo va scritto nei componenti.
 * Le altre lingue dovranno rispettare il tipo `Testi`.
 *
 * Regola A11Y-1: le etichette dei pulsanti della paziente hanno al massimo 1–2 parole.
 */
export const testi = {
  app: {
    nome: 'Parole Mie',
  },
  home: {
    saluto: 'Ciao!',
    salutoNome: 'Ciao {nome}!',
    ascoltaSaluto: 'Ascolta il saluto',
    allenati: 'Allenati',
    /** Mockup 01: unica eccezione alle 1–2 parole di A11Y-1 (decisione F2, il possessivo conta). */
    progressi: 'I miei progressi',
    /** Come «I miei progressi», 3 parole: il possessivo conta (decisione F2, PATH-3). */
    cammino: 'Il mio cammino',
    areaCaregiver: 'Area caregiver',
    /** Solo per gli screen reader: i pallini della settimana. */
    giornoPraticato: '{giorno}: praticato',
    giornoNonPraticato: '{giorno}',
    giorniSettimana: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
    nomiGiorni: ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'],
    settimana: 'Giorni di pratica di questa settimana',
    /** FB-9: invito gentile all'ora scelta, se l'app è aperta e oggi non ha ancora praticato. */
    promemoria: 'È ora di allenarsi!',
    piuTardi: 'Più tardi',
    /** COG-4: il prossimo impegno di oggi e l'invito all'ora dell'impegno. */
    oggi: 'Oggi',
    prossimoImpegno: 'Prossimo impegno di oggi: {ora}, {nome}',
    vaBene: 'Va bene',
  },
  /** Fine sessione (FB-4, FB-5, mockup 08). */
  fine: {
    titolo: 'Che bella sessione!',
    traguardo: 'Traguardo di oggi raggiunto',
    minuti: 'minuti di pratica',
    minuto: 'minuto di pratica',
    dette: { f: 'parole dette da sola', m: 'parole dette da solo' },
    detta: { f: 'parola detta da sola', m: 'parola detta da solo' },
    /** FB-5, PROG-4: ogni parola conquistata è una figurina nuova nell'album. */
    figurina: 'figurina nuova!',
    figurine: 'figurine nuove!',
    /** FB-8: termometro dell'umore, tre faccine (verde, grigia, blu). */
    comeTiSenti: 'Come ti senti?',
    umori: { 3: 'Bene', 2: 'Così così', 1: 'Giù' },
    /** FB-7: sorpresa del caregiver. */
    sorpresa: 'Una sorpresa per te!',
    ascoltaSorpresa: 'Ascolta',
    menoAiuti: 'Ti servono meno aiuti della settimana scorsa',
    fine: 'Fine',
  },
  /** Scelta del tema prima della sessione (HOME-4, decisione H6). */
  tema: {
    titolo: 'Che cosa alleniamo?',
    tutte: 'Tutte',
    indietro: 'Indietro',
    avanti: 'Avanti',
    paginaPrima: 'Temi di prima',
    paginaDopo: 'Altri temi',
  },
  /** Scelta del gruppo di esercizi prima della sessione (HOME-5, decisione K1). */
  esercizio: {
    titolo: 'Che cosa facciamo?',
    tutto: 'Tutto',
    indietro: 'Indietro',
    gruppi: {
      parole: 'Parole',
      leggere: 'Leggi e scrivi',
      frasi: 'Frasi',
      dialoghi: 'Dialoghi',
      memoria: 'Memoria',
    },
  },
  /** I miei progressi, versione base (PROG-1, PROG-2, mockup 04). */
  progressi: {
    titolo: 'I miei progressi',
    indietro: 'Indietro',
    ore: 'Ore di pratica',
    suObiettivo: 'su {totale}',
    settimana: 'Questa settimana',
    minutiSettimana: 'minuti',
    giorniSettimana: 'giorni su 7',
    conquistate: 'parole conquistate',
    conquistata: 'parola conquistata',
    /** FB-6: 4 giorni di pratica su 7 nella settimana. */
    obiettivo: 'Obiettivo raggiunto',
    album: 'Il mio album',
    avanti: 'Avanti',
    /** Solo per gli screen reader: i pulsanti delle pagine dell'album. */
    paginaPrima: 'Pagina prima dell’album',
    paginaDopo: 'Pagina dopo dell’album',
  },
  /** Il mio cammino (PATH-3, mockup 09): le fasi del programma come tappe. */
  cammino: {
    titolo: 'Il mio cammino',
    indietro: 'Indietro',
    allenati: 'Allenati',
    seiQui: 'Sei qui',
    fatta: 'Tappa fatta',
    fasi: {
      1: { nome: 'Le prime parole', esercizi: 'Ascolta · Dillo tu' },
      2: { nome: 'Più canali', esercizi: 'Leggi · Scrivi · Componi' },
      3: { nome: 'Verbi e frasi', esercizi: 'Azioni · Chi fa cosa' },
      4: { nome: 'Dialoghi', esercizi: 'Frasi di tutti i giorni' },
    },
    paroleSu: '{n} parole su {totale}',
    ancora: 'Ancora {n} parole per la prossima tappa',
    ancoraUna: 'Ancora 1 parola per la prossima tappa',
    pronta: 'Prossima tappa raggiunta! Il caregiver la apre per te.',
    conLogopedista: 'La prossima tappa si apre con il logopedista',
    ultima: 'Sei all’ultima tappa',
  },
  traguardo: {
    /** Sotto il numero dei minuti fatti oggi, es. "di 15 min". */
    diMinuti: 'di {totale} min',
    descrizione: '{fatti} minuti di pratica su {totale}',
  },
  /** Testi rivolti alla paziente che cambiano con il genere (decisione C2). */
  paziente: {
    brava: { f: 'Brava!', m: 'Bravo!' },
    daSola: { f: 'da sola', m: 'da solo' },
  },
  /** Schermate degli esercizi della paziente (mockup 02, 03, 06). */
  esercizi: {
    pausa: 'Pausa',
    riprendi: 'Riprendi',
    casa: 'Casa',
    aiuto: 'Aiuto',
    altroAiuto: 'Altro aiuto',
    detta: 'Detta!',
    ancora: 'Ancora',
    /** Segno, non pulsante: il riconoscimento vocale sta ascoltando (ASR-1, decisione J3). */
    tiAscolto: 'Ti ascolto',
    /** «Ritmo e melodia» (EX-RIT, decisione J7). */
    ritmo: {
      tamburo: 'Tocca',
      sillabe: 'Sillabe della parola',
    },
    ascolta: 'Ascolta',
    avanti: 'Avanti',
    /** Invito dopo la scelta in «Leggi e abbina» (EX-LEG): non è un pulsante. */
    leggila: 'Leggila!',
    /** Solo per gli screen reader (EX-SIL). */
    parolaDaComporre: 'Parola da comporre',
    sillaba: 'Sillaba {s}',
    /** «Scrivi» (EX-SCR): invito a dire la parola appena scritta; non è un pulsante. */
    ripetila: 'Ripetila!',
    /** Solo per gli screen reader (EX-SCR). */
    copie: 'Copia {n} di {totale}',
    parolaScritta: 'Parola scritta',
    tastiera: 'Tastiera',
    /** «Ricorda la sequenza» (COG-SEQ). */
    guarda: 'Guarda',
    toccaTu: 'Tocca tu!',
    rivedi: 'Rivedi',
    /** Solo per gli screen reader (COG-SEQ, COG-ORD). */
    toccate: '{n} foto toccate su {totale}',
    sequenzaInOrdine: 'Sequenza in ordine',
    /** «Ascolta e fermati» (COG-ASF). */
    toccaQuando: 'Tocca quando senti',
    persone: 'Persone',
    eccola: 'Eccola!',
    ascoltaBene: 'Ascolta bene',
    /** Alla fine: i nomi passati senza tocco, mostrati senza giudizio. */
    cerano: 'C’erano anche',
    /** Solo per gli screen reader. */
    paroleAscoltate: 'Parola {n} di {totale}',
    presi: '{n} presi',
    /** «Era questa?» (COG-NBK). */
    eraQuesta: 'Era questa?',
    eraDueFa: 'Era questa, due foto fa?',
    guardaBene: 'Guarda bene',
    uguale: 'Uguale',
    diversa: 'Diversa',
    fotoAttuale: 'Foto da confrontare',
    passoDi: 'Passo {n} di {totale}',
    /** Schermata breve e silenziosa prima della prima parola, senza numeri né conto alla rovescia. */
    iniziamo: 'Iniziamo!',
    si: 'Sì!',
    /** Frase che si sente dopo «Ancora» (FB-3): non è l'etichetta di un pulsante. */
    riproviamo: 'Ci riproviamo insieme',
    conquistata: 'Conquistata!',
    senzaAiuti: 'Senza aiuti: {n} giorni su 3',
    /** Solo per gli screen reader: la foto da nominare non deve suggerire la parola. */
    fotoDaNominare: 'Foto da nominare',
    videoAzione: 'Video dell’azione da nominare',
    /** «Chi fa cosa» (EX-FRA): solo per gli screen reader. */
    fraseDaComporre: 'Frase da comporre',
    /** EX-5: il segno sulle foto delle azioni, solo per chi usa un lettore di schermo. */
    azione: 'Azione',
    /** Dialoghi (EX-DIA, SCR-2). */
    leggiInsieme: 'Leggiamo insieme',
    oraTu: 'Ora tu!',
    dialogo: 'Dialogo',
    battutaDi: 'Battuta {n} di {totale}',
    ascoltaFrase: 'Ascolta la frase',
    foto: 'Foto {n}',
    avanzamento: 'Parola {n} di {totale}',
    ascoltaSillaba: 'Ascolta la sillaba',
    ascoltaParola: 'Ascolta la parola',
    inPausa: 'In pausa',
    nessunaParola: 'Nessuna parola da allenare: chiedi al caregiver di aggiungerne.',
  },
  caregiver: {
    titolo: 'Area caregiver',
    esci: 'Esci',
    schede: {
      parole: 'Parole',
      temi: 'Temi',
      frasi: 'Frasi',
      dialoghi: 'Dialoghi',
      sequenze: 'Sequenze',
      agenda: 'Agenda',
      report: 'Report',
      impostazioni: 'Impostazioni',
      backup: 'Backup',
    },
    pin: {
      indietro: 'Indietro',
      inserisci: 'Inserisci il PIN',
      scegli: 'Scegli un PIN di 4 cifre',
      conferma: 'Scrivi di nuovo il PIN',
      diversi: 'I due PIN non coincidono. Riprova.',
      sbagliato: 'PIN non corretto. Riprova.',
      cancellaCifra: 'Cancella l’ultima cifra',
      cifreInserite: '{n} cifre su 4',
      dimenticato: 'PIN dimenticato?',
      reimpostaTitolo: 'Reimposta il PIN',
      reimpostaSpiega: 'Per scegliere un PIN nuovo scrivi «{frase}». I dati restano tutti.',
      reimpostaConferma: 'Reimposta',
      annulla: 'Annulla',
      nota: 'Il PIN evita gli ingressi per sbaglio ma non protegge i dati: chi ha il tablet in mano può leggerli.',
    },
    temi: {
      titolo: 'Temi',
      nomeNuovo: 'Nome del nuovo tema',
      aggiungi: 'Aggiungi',
      rinomina: 'Rinomina',
      salva: 'Salva',
      annulla: 'Annulla',
      elimina: 'Elimina',
      su: 'Sposta su',
      giu: 'Sposta giù',
      foto: 'Foto del tema',
      nonVuoto: 'Il tema «{tema}» contiene parole: spostale o eliminale prima.',
      numeroParole: '{n} parole',
      nessuno: 'Nessun tema. Creane uno per iniziare.',
      /** Decisione C4: temi creati al primo accesso, modificabili. */
      iniziali: ['Famiglia', 'Casa', 'Cibo e bevande', 'Fuori casa'],
    },
    parole: {
      titolo: 'Parole',
      nuova: 'Nuova parola',
      nessuna: 'Nessuna parola. Aggiungi la prima!',
      tuttiITemi: 'Tutti i temi',
      filtroTema: 'Mostra',
      attiva: 'Attiva',
      disattivata: 'Disattivata',
      cambiaStato: 'Attiva o disattiva «{parola}»',
      gradino: 'Gradino {n} · {nome}',
      gradini: {
        1: 'Ascolta e scegli',
        2: 'Leggi e abbina',
        3: 'Dillo con aiuto',
        4: 'Dillo da sola',
        5: 'Scrivila',
        6: 'Usala',
      },
      demo: {
        titolo: 'Parole di prova',
        spiega:
          '158 parole d’uso quotidiano, soprattutto oggetti di casa e cibi, tra cui 8 persone e 17 azioni, con immagini e voce sintetica, per provare l’app. Con le parole arrivano anche 14 sequenze di «Metti in ordine», 43 frasi di «Chi fa cosa» e 16 dialoghi di prova. Le foto e le voci di casa funzionano meglio: quando hai le parole vere, togli queste.',
        carica: 'Carica parole di prova',
        togli: 'Togli parole di prova',
        caricando: 'Sto preparando le parole…',
        caricate: 'Parole di prova caricate: {n}.',
        tolte: 'Parole di prova tolte: {n}.',
        conferma:
          'Togliere le parole di prova? Vanno via anche i loro progressi, le sequenze, le frasi e i dialoghi di prova, e le frasi fatte con le parole di prova. Le parole che hai aggiunto tu restano.',
        errore: 'Non sono riuscito a caricare le parole di prova. Riprova.',
        crediti: 'Immagini: OpenMoji, licenza CC BY-SA 4.0. Voce: Piper, voce Paola.',
      },
    },
    editor: {
      nuova: 'Nuova parola',
      modifica: 'Modifica parola',
      foto: 'Foto',
      scattaFoto: 'Scatta foto',
      galleria: 'Dalla galleria',
      zoom: 'Ingrandimento',
      spostaFoto: 'Trascina la foto per centrarla',
      fotoErrore: 'Non riesco ad aprire questa foto. Prova con un’altra.',
      parola: 'Parola',
      tema: 'Tema',
      tipo: 'Tipo',
      tipi: { noun: 'Oggetto', verb: 'Azione', name: 'Persona' },
      sillabe: 'Sillabe',
      sillabeNota: '(proposte in automatico, tocca per correggere)',
      sillabeCampo: 'Separa le sillabe con un trattino',
      sillabeErrate: 'Le sillabe devono ricomporre la parola.',
      applica: 'Applica',
      annulla: 'Annulla',
      audio: 'Audio con la tua voce',
      parolaIntera: 'Parola intera',
      sillabaIniziale: 'Sillaba iniziale «{sillaba}»',
      attiva: 'Usa negli esercizi',
      salva: 'Salva parola',
      elimina: 'Elimina parola',
      confermaElimina: 'Eliminare «{parola}»? La foto e gli audio verranno cancellati.',
      mancaFoto: 'Aggiungi una foto.',
      mancaParola: 'Scrivi la parola.',
      mancaTema: 'Scegli un tema.',
      consiglioVerbo: 'Per un’azione scrivi il verbo all’infinito, per esempio «bere».',
      video: 'Video dell’azione',
      videoNota:
        'Al massimo 8 secondi, senza audio. Riprendi una persona di famiglia mentre fa l’azione.',
    },
    video: {
      registra: 'Registra video',
      inizia: 'Inizia a registrare',
      ferma: 'Ferma',
      annulla: 'Annulla',
      galleria: 'Video dalla galleria',
      registraDiNuovo: 'Registra di nuovo',
      nessuno: 'Nessun video: per questa azione si usa la foto.',
      secondi: '{secondi} s',
      inRegistrazione: 'Registrazione in corso',
      elaborazione: 'Preparo il video…',
      dimensione: '{mb} MB',
      anteprima: 'Anteprima del video',
      fotocameraNegata: 'Non riesco ad aprire la fotocamera. Controlla i permessi del browser.',
      illeggibile: 'Non riesco a usare questo video. Prova con un altro.',
      nonSupportato: 'Questo browser non sa registrare video.',
    },
    frasi: {
      titolo: 'Frasi',
      spiega:
        'Frasi per l’esercizio «Chi fa cosa»: un’azione, chi la fa e su che cosa, con la tua voce che legge la frase intera. Per ogni frase scegli anche le foto sbagliate, che con l’azione non c’entrano: così la scelta non ha dubbi.',
      nuova: 'Nuova frase',
      nessuna: 'Nessuna frase. Crea la prima, o carica le parole di prova.',
      servono:
        'Per creare una frase servono almeno un’azione, una persona e un oggetto tra le parole, e altre parole con la foto da usare come foto sbagliate.',
      nuovaTitolo: 'Nuova frase',
      modificaTitolo: 'Modifica frase',
      azione: 'Azione',
      chi: 'Chi la fa',
      cosa: 'Su che cosa',
      scegli: 'Scegli…',
      testo: 'La frase',
      testoNota: 'Scrivila come la diresti, per esempio «La mamma cucina la pasta».',
      voce: 'Frase intera',
      salva: 'Salva frase',
      annulla: 'Annulla',
      elimina: 'Elimina frase',
      confermaElimina: 'Eliminare «{frase}»? L’audio verrà cancellato.',
      mancaAzione: 'Scegli l’azione.',
      mancaChi: 'Scegli chi fa l’azione.',
      mancaCosa: 'Scegli su che cosa.',
      mancaTesto: 'Scrivi la frase.',
      nonLoFa: 'Non lo fa',
      nonLoFaNota:
        'Foto sbagliate per «Chi la fa»: qualcuno o qualcosa che non può fare questa azione (per «lavare la maglietta»: il cane, la sedia). Non un’altra persona di famiglia: potrebbe farla anche lei.',
      nonCentra: 'Non c’entra',
      nonCentraNota:
        'Foto sbagliate per «Su che cosa»: qualcosa su cui l’azione non ha senso (per «lavare»: il sole, la radio).',
      nessuna2: 'Nessuna',
      mancaNonLoFa: 'Scegli almeno una foto sbagliata in «Non lo fa».',
      mancaNonCentra: 'Scegli almeno una foto sbagliata in «Non c’entra».',
      senzaSbagliate: 'Scegli le foto sbagliate',
      senzaAlternative:
        'Questa frase non comparirà ancora negli esercizi: una delle sue parole o tutte le foto sbagliate di una parte sono spente.',
    },
    dialoghi: {
      titolo: 'Dialoghi',
      spiega:
        'Brevi dialoghi della vita di tutti i giorni, da 2 a 4 battute: le battute dell’altra persona e quelle che lei ripete. Prima li ascolta e li legge insieme, poi ripete le sue battute.',
      nuovo: 'Nuovo dialogo',
      nessuno: 'Nessun dialogo. Crea il primo, o carica le parole di prova.',
      battute: '{n} battute',
      nuovoTitolo: 'Nuovo dialogo',
      modificaTitolo: 'Modifica dialogo',
      nome: 'Titolo (es. «Al bar»)',
      foto: 'Foto della scena (facoltativa)',
      scegliFoto: 'Scegli la foto',
      cambiaFoto: 'Cambia foto',
      togliFoto: 'Togli la foto',
      fotoNota: 'La foto si ritaglia al centro, quadrata. Al livello più alto è l’unico aiuto.',
      fotoErrore: 'Non riesco ad aprire questa foto. Prova con un’altra.',
      battuta: 'Battuta {n}',
      chi: 'Chi la dice',
      chiAltro: 'L’altra persona',
      chiLei: 'Lei (la ripete)',
      testo: 'Testo',
      voce: 'La tua voce',
      su: 'Sposta su',
      giu: 'Sposta giù',
      togli: 'Togli la battuta',
      aggiungi: 'Aggiungi una battuta',
      salva: 'Salva dialogo',
      annulla: 'Annulla',
      elimina: 'Elimina dialogo',
      confermaElimina: 'Eliminare «{nome}»? La foto e gli audio verranno cancellati.',
      mancaNome: 'Scrivi il titolo.',
      battutePoche: 'Servono da 2 a 4 battute.',
      mancaTesto: 'La battuta {n} non ha il testo.',
      nessunaSua: 'Serve almeno una battuta che lei ripete.',
    },
    agenda: {
      titolo: 'Agenda',
      spiega:
        'Gli impegni della giornata, con l’ora, una foto e la tua voce: per un giorno solo o ogni settimana. Sulla home lei vede il prossimo impegno di oggi; all’ora giusta compare l’invito con la foto e la tua voce.',
      nuovo: 'Nuovo impegno',
      nessuno: 'Nessun impegno.',
      nuovoTitolo: 'Nuovo impegno',
      modificaTitolo: 'Modifica impegno',
      etichetta: 'Che cosa (1–3 parole, es. «Pastiglia»)',
      ora: 'Ora',
      foto: 'Foto (facoltativa)',
      scegliFoto: 'Scegli la foto',
      cambiaFoto: 'Cambia foto',
      togliFoto: 'Togli la foto',
      fotoErrore: 'Non riesco ad aprire questa foto. Prova con un’altra.',
      voce: 'La tua voce',
      quando: 'Quando',
      unGiorno: 'Un giorno',
      ogniSettimana: 'Ogni settimana',
      giorno: 'Giorno',
      giorni: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'],
      salva: 'Salva impegno',
      annulla: 'Annulla',
      elimina: 'Elimina impegno',
      confermaElimina: 'Eliminare «{nome}»? La foto e l’audio verranno cancellati.',
      mancaEtichetta: 'Scrivi che cosa c’è da fare.',
      mancaOra: 'Scegli l’ora.',
      mancaGiorno: 'Scegli il giorno.',
      mancaGiorni: 'Scegli almeno un giorno della settimana.',
    },
    sequenze: {
      titolo: 'Sequenze',
      spiega:
        'Attività quotidiane in 3–5 passi per l’esercizio «Metti in ordine»: una foto per passo, nell’ordine giusto, con una o due parole e la tua voce.',
      nonApprovati:
        'Gli esercizi cognitivi sono spenti: si attivano in Impostazioni dopo il parere del logopedista o del neuropsicologo.',
      nuova: 'Nuova sequenza',
      nessuna: 'Nessuna sequenza. Crea la prima, o carica le parole di prova.',
      passi: '{n} passi',
      nuovaTitolo: 'Nuova sequenza',
      modificaTitolo: 'Modifica sequenza',
      nome: 'Nome dell’attività',
      passo: 'Passo {n}',
      etichetta: 'Una o due parole',
      foto: 'Scegli la foto',
      cambiaFoto: 'Cambia foto',
      fotoNota: 'La foto si ritaglia al centro, quadrata.',
      fotoErrore: 'Non riesco ad aprire questa foto. Prova con un’altra.',
      voce: 'La tua voce',
      su: 'Sposta su',
      giu: 'Sposta giù',
      togli: 'Togli il passo',
      aggiungi: 'Aggiungi un passo',
      salva: 'Salva sequenza',
      annulla: 'Annulla',
      elimina: 'Elimina sequenza',
      confermaElimina: 'Eliminare «{nome}»? Le foto e gli audio verranno cancellati.',
      mancaNome: 'Scrivi il nome dell’attività.',
      passiPochi: 'Servono da 3 a 5 passi.',
      mancaFotoPasso: 'Il passo {n} non ha la foto.',
      mancaEtichettaPasso: 'Il passo {n} non ha le parole.',
      etichettaLunga: 'Il passo {n} ha più di due parole.',
    },
    audio: {
      registra: 'Registra',
      ferma: 'Ferma',
      ascolta: 'Ascolta',
      registraDiNuovo: 'Registra di nuovo',
      nonRegistrato: 'Non ancora registrato',
      inRegistrazione: 'Sto registrando…',
      microfonoNegato: 'Il microfono non è disponibile. Controlla i permessi di Chrome.',
      durata: '{secondi} s',
    },
    impostazioni: {
      titolo: 'Impostazioni',
      fase: 'Fase del programma',
      faseAttuale: 'Fase {n} · {nome}',
      faseSoglia:
        '{n} parole conquistate: la fase {fase} si propone a {soglia}. Puoi aprirla anche prima, se lo decide il logopedista.',
      faseConLogopedista: 'La prossima fase si apre con il via libera del logopedista.',
      faseNonAncora: 'Le fasi successive arriveranno con i prossimi aggiornamenti dell’app.',
      apriFase: 'Apri la fase {n} · {nome}',
      faseConferma:
        'Le parole conquistate non sono ancora abbastanza. Aprire comunque la fase {n}, come deciso dal logopedista?',
      asr: {
        titolo: 'Riconoscimento vocale',
        nota: 'Facoltativo. Se è acceso, in «Dillo tu» e «Azioni» il tablet ascolta la paziente: quando riconosce la parola vale come «Detta!». Se non è sicuro non dice mai che è sbagliata: restano «Detta!» e «Ancora». Funziona senza internet e niente esce dal tablet.',
        scarica: 'Scarica il riconoscimento (circa 50 MB)',
        scaricaNota: 'Serve internet una volta sola. Sul tablet occupa circa 90 MB.',
        inPreparazione:
          'Sto scaricando e preparando il riconoscimento: può volerci qualche minuto. Tieni aperta questa pagina.',
        pronto: 'Il riconoscimento è nel tablet e funziona anche senza internet.',
        errore: 'Non sono riuscito a scaricarlo. Controlla la connessione e riprova.',
        togli: 'Togli dal tablet',
        togliConferma:
          'Togliere il riconoscimento dal tablet? Per usarlo di nuovo andrà scaricato un’altra volta.',
        attivo: 'Ascolta la paziente in «Dillo tu» e «Azioni»',
        microfonoNegato:
          'Il tablet non ha dato il permesso di usare il microfono. Consentilo nelle impostazioni del browser e riprova.',
        soglia: 'Sicurezza richiesta',
        sogliaNota:
          'Più è alta, più il tablet deve essere sicuro prima di contare la parola. Si parte da 0,80.',
        taratura: 'Taratura',
        taraturaNota:
          'Per 20 parole la paziente prova a dirle e tu confermi se l’ha detta. Alla fine il tablet ti suggerisce la sicurezza più adatta alla sua voce.',
        taraturaInizia: 'Inizia la taratura',
      },
      taratura: {
        titolo: 'Taratura del riconoscimento',
        parola: 'Parola {n} di {totale}',
        caricamento: 'Preparo il riconoscimento…',
        nonParte:
          'Il riconoscimento non è partito: controlla il permesso del microfono. Puoi confermare lo stesso, ma l’accordo non sarà utile.',
        sentito: 'Ho sentito «{testo}», sicurezza {p}%.',
        sentitoAltro: 'Ho sentito qualcosa, ma non la parola.',
        niente: 'Non ho ancora sentito niente.',
        detta: 'L’ha detta',
        nonDetta: 'Non l’ha detta',
        ferma: 'Ferma la taratura',
        fine: 'Taratura finita',
        accordo:
          'Con la sicurezza attuale, {soglia}, il tablet era d’accordo con te {p}% delle volte.',
        suggerita: 'Ti suggerisco {soglia}: d’accordo con te {p}% delle volte.',
        usa: 'Usa {soglia}',
        chiudi: 'Chiudi',
        poche: 'Per la taratura servono almeno 2 parole con la foto.',
      },
      paziente: 'La paziente',
      nome: 'Nome',
      genere: 'Le diciamo',
      generi: { f: '«Brava!»', m: '«Bravo!»' },
      saluto: 'Saluto in apertura (es. «Ciao mamma, iniziamo?»)',
      salutoBreve: 'Saluto',
      allenamento: 'Allenamento',
      traguardo: 'Traguardo giornaliero, in minuti',
      parolePerSessione: 'Parole per sessione',
      esercizi: 'Esercizi attivi',
      nomiEsercizi: {
        ASC: 'Ascolta e scegli',
        NOM: 'Dillo tu',
        AZI: 'Azioni',
        FRA: 'Chi fa cosa',
        DIA: 'Dialoghi',
        LEG: 'Leggi e abbina',
        SIL: 'Componi',
        SCR: 'Scrivi',
        'COG-SEQ': 'Ricorda la sequenza',
        'COG-ORD': 'Metti in ordine',
        'COG-ASF': 'Ascolta e fermati',
        'COG-NBK': 'Era questa?',
        RIT: 'Ritmo e melodia',
      },
      ritmoNota:
        'Solo su indicazione del logopedista. Per le parole più difficili le sillabe si cantano piano, a ritmo, toccando un tamburo.',
      cognitivi: 'Esercizi cognitivi',
      cogApprovati: 'Il logopedista o il neuropsicologo ha dato il suo parere favorevole',
      cogNota:
        'Gli esercizi cognitivi si attivano solo dopo il parere di un professionista (COG-5). Non sono un test: nel report compaiono solo i minuti e il livello.',
      modoAiuto: 'Aiuti',
      modi: {
        prova: 'Prova tu: prima il tentativo, poi gli aiuti',
        facile: 'Facile: prima il modello',
      },
      aiutiAttivi: 'Pulsante «Aiuto» disponibile',
      suoni: 'Suoni',
      complimenti: 'Frasi di complimento',
      complimentiNota: 'Registra da 5 a 10 frasi con una voce di famiglia (es. «Bravissima!»).',
      complimentiConteggio: '{n} frasi registrate',
      complimentiPochi:
        'Finché non ne registri almeno 5, l’app usa anche la voce sintetica «{brava}».',
      nuovoComplimento: 'Nuova frase',
      elimina: 'Elimina',
      promemoria: 'Promemoria',
      promemoriaOra: 'Ora del promemoria',
      promemoriaTogli: 'Togli il promemoria',
      promemoriaNota:
        'Se l’app è aperta a quest’ora e oggi non si è ancora allenata, compare un invito con il saluto registrato. Un solo invito al giorno, mai dopo un allenamento.',
      promemoriaSveglia:
        'Con l’app chiusa il tablet non può avvisare. Per un promemoria sempre puntuale:',
      promemoriaPassi: [
        'apri l’app Orologio di Android e scegli Sveglia;',
        'aggiungi una sveglia all’ora scelta e attiva i giorni della settimana;',
        'come nome della sveglia scrivi «Parole Mie» e, se vuoi, scegli una suoneria dolce;',
        'quando suona, basta aprire Parole Mie dalla schermata Home.',
      ],
      temaScelta: 'Prima di iniziare, la paziente sceglie un tema oppure «Tutte»',
      temaNota:
        'Di solito le parole le sceglie l’app, ripassando quelle in scadenza. Con questa scelta il nucleo prende prima le parole del tema scelto.',
      esercizioScelta:
        'Prima di iniziare, la paziente sceglie che cosa fare: «Tutto», Parole, Leggi e scrivi, Frasi, Dialoghi o Memoria',
      esercizioNota:
        'Consigliato «Tutto»: solo «Dillo tu» fa conquistare le parole, quindi con gli altri gruppi l’album e il cammino non vanno avanti. Compaiono solo i gruppi con esercizi accesi e contenuti pronti.',
      umore: 'Umore',
      umoreAttivo: 'Chiedi «Come ti senti?» a fine sessione, con tre faccine',
      umoreNota: 'Serve solo a notare come va. Non è uno strumento diagnostico.',
      umoreBasso:
        'Negli ultimi 7 giorni ha scelto la faccina più triste in 3 giorni diversi. Può essere utile parlarne con il medico o il logopedista.',
      umoreAndamento: 'Gli ultimi giorni con una faccina',
      umoreNessuno: 'Nessuna faccina scelta finora.',
      sorprese: 'Sorprese',
      sorpreseNota:
        'Una foto di famiglia, una canzone o un messaggio registrato. Ne arriva una a fine sessione, quando raggiunge per la prima volta i 4 giorni di pratica della settimana, nell’ordine qui sotto.',
      sorpreseNessuna: 'Non ci sono ancora sorprese.',
      aggiungiFoto: 'Aggiungi una foto',
      aggiungiAudio: 'Aggiungi un file audio',
      registraSorpresa: 'Messaggio',
      sorpresaFoto: 'Foto',
      sorpresaAudio: 'Audio',
      sorpresaInAttesa: 'Deve ancora arrivare',
      sorpresaArrivata: 'Arrivata il {data}',
      spostaSu: 'Sposta su ({n})',
      spostaGiu: 'Sposta giù ({n})',
      sorpresaErrore: 'Questo file non si riesce ad aprire.',
      sicurezza: 'PIN',
      cambiaPin: 'Cambia PIN',
      pinCambiato: 'PIN cambiato.',
      salvato: 'Salvato',
    },
    /** Report per il logopedista (CARE-6, COG-2). */
    report: {
      titolo: 'Report per il logopedista',
      nota: 'Percentuali e tentativi senza successo stanno solo qui: la paziente non li vede mai.',
      creato: 'Dati al {data}',
      stampa: 'Stampa',
      scarica: 'Scarica CSV',
      vuoto: 'Non ci sono ancora sessioni.',
      settimane: 'Settimane',
      parole: 'Parole',
      cognitivi: 'Esercizi cognitivi',
      cognitiviNota:
        'Per gli esercizi cognitivi solo i minuti svolti e il livello raggiunto: non sono un test e non misurano le capacità (COG-2).',
      nessunCognitivo: 'Nessun esercizio cognitivo svolto finora.',
      nessunaParola: 'Nessun tentativo sulle parole finora.',
      dialoghi: 'Dialoghi',
      dialoghiNota:
        'Ogni battuta che lei ripete conta come un tentativo; gli aiuti sono quelli chiesti con «Aiuto» o «Ancora».',
      nessunDialogo: 'Nessun dialogo svolto finora.',
      colonne: {
        settimana: 'Settimana dal',
        minuti: 'Minuti',
        giorni: 'Giorni di pratica',
        tentativiNom: 'Dillo tu e Azioni: tentativi',
        accuratezzaNom: 'Dillo tu e Azioni: senza aiuti',
        aiutoNom: 'Dillo tu e Azioni: aiuto medio',
        umore: 'Umore medio (1–3)',
        parola: 'Parola',
        tema: 'Tema',
        gradino: 'Gradino',
        conquistata: 'Conquistata',
        esercizio: 'Esercizio',
        tentativi: 'Tentativi',
        senzaAiuti: 'Senza aiuti',
        accuratezza: 'Accuratezza senza aiuti',
        aiutoMedio: 'Aiuto medio (0–3)',
        andamento: 'Andamento dell’aiuto',
        livello: 'Livello',
        battute: 'Battute ripetute',
      },
      si: 'sì',
      no: 'no',
      andamenti: {
        cala: 'in calo',
        sale: 'in aumento',
        stabile: 'stabile',
        'pochi-dati': 'pochi dati',
      },
      file: {
        settimane: 'parole-mie-settimane-{data}.csv',
        parole: 'parole-mie-parole-{data}.csv',
        dialoghi: 'parole-mie-dialoghi-{data}.csv',
        cognitivi: 'parole-mie-cognitivi-{data}.csv',
      },
    },
    backup: {
      titolo: 'Backup',
      esporta: 'Esporta backup',
      esportaNota:
        'Crea un file .zip con parole, foto, audio e progressi. Copialo fuori dal tablet.',
      importa: 'Importa backup',
      importaNota: 'Sostituisce tutti i dati di questo tablet con quelli del file.',
      confermaImporta:
        'Tutti i dati di questo tablet saranno sostituiti da quelli del backup. Continuare?',
      esportato: 'Backup creato: {nome}',
      importato: 'Backup importato: {parole} parole.',
      errore: 'Questo file non è un backup valido di Parole Mie.',
      troppoNuovo: 'Il backup viene da una versione più nuova dell’app: aggiorna l’app e riprova.',
      ultimo: 'Ultimo backup: {data}',
      mai: 'Non hai ancora fatto un backup.',
      promemoria: 'È passata più di una settimana dall’ultimo backup: conviene farne uno.',
      promemoriaMai: 'Non hai ancora fatto un backup: conviene farne uno.',
      spazio: 'Spazio usato sul tablet: {mb} MB',
    },
  },
} as const;

/**
 * Frasi dette dalla voce sintetica (A11Y-1): solo frasi di feedback, nessun pulsante parla.
 * I file audio si generano in fase di sviluppo con `npm run audio:genera` (Piper, voce Paola
 * lenta) e finiscono in `public/audio/ui/<chiave>.opus`. Un test verifica che siano aggiornati.
 */
export const etichetteParlate = {
  cheBella: testi.fine.titolo,
  traguardo: testi.fine.traguardo,
  riproviamo: testi.esercizi.riproviamo,
  brava: testi.paziente.brava.f,
  bravo: testi.paziente.brava.m,
} as const;

export type EtichettaParlata = keyof typeof etichetteParlate;

/** Testo nella forma giusta per la paziente (C2). */
export function perGenere(
  forme: { readonly f: string; readonly m: string },
  genere: 'f' | 'm',
): string {
  return forme[genere];
}

type Stringhe<T> = { readonly [K in keyof T]: T[K] extends string ? string : Stringhe<T[K]> };

/** Forma che ogni file di lingua deve avere. */
export type Testi = Stringhe<typeof testi>;

/**
 * Sostituisce i segnaposto `{nome}` con i valori dati.
 * Un segnaposto senza valore resta com'è, così l'errore si vede subito.
 */
export function fmt(modello: string, valori: Readonly<Record<string, string | number>>): string {
  return modello.replace(/\{(\w+)\}/g, (intero, chiave: string) => {
    const valore = valori[chiave];
    return valore === undefined ? intero : String(valore);
  });
}
