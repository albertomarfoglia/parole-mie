<!--
  Sessione di allenamento (PATH-2, §7.2): riscaldamento con «Ascolta e scegli» o, a giorni
  alterni, con un esercizio cognitivo (H9), nucleo di
  «Dillo tu» sulle parole in scadenza, secondo canale con «Leggi e abbina», «Scrivi» o «Componi»
  (decisione H4), chiusura con una parola facile (FB-5, decisione F1),
  poi la fine sessione (FB-4). Registra sessione, tempo attivo (§11) e tentativi (NAME-4).
-->
<script lang="ts">
  import House from '@lucide/svelte/icons/house';
  import Pause from '@lucide/svelte/icons/pause';
  import Play from '@lucide/svelte/icons/play';
  import { onMount } from 'svelte';
  import { modelloPronto } from '../../asr/modello';
  import type { Riconoscitore } from '../../asr/riconoscitore';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni, salvaImpostazioni } from '../../data/repository/impostazioni';
  import { paroleAttive } from '../../data/repository/parole';
  import {
    aggiornaTempoAttivo,
    chiudiSessione,
    iniziaSessione,
    salvaUmore,
    sessioniDal,
    tutteLeSessioni,
  } from '../../data/repository/sessioni';
  import { livelloEsercizio, registraTentativo } from '../../data/repository/tentativi';
  import { eDenominazione } from '../../domain/conquista';
  import { dialogoValido } from '../../domain/esercizi/dialogo';
  import type { EsitoDilloTu } from '../../domain/esercizi/dilloTu';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import { livelloFeedback, passaAFacile, type LivelloFeedback } from '../../domain/feedback';
  import type { Livello } from '../../domain/livelli';
  import { riepilogoSessione, type Riepilogo } from '../../domain/riepilogo';
  import {
    eLegatoAParola,
    generaSessione,
    passiPrevisti,
    piuFacili,
    risolviChiusura,
    risolviSecondoCanale,
    troppiAiutiDiFila,
    type DatiSessione,
    type PassoSessione,
    type PianoSessione,
  } from '../../domain/sessione';
  import { segnaMostrata, sorpresaDiFineSessione } from '../../domain/sorprese';
  import { inizioSettimana } from '../../domain/tempo';
  import type { Umore } from '../../domain/umore';
  import {
    accumulaTempo,
    msOggi,
    STATO_TEMPO_INIZIALE,
    type TipoEvento,
  } from '../../domain/tempoAttivo';
  import type {
    Attempt,
    Dialogue,
    ExerciseCode,
    HintMode,
    Sentence,
    Sequence,
    Settings,
    Surprise,
    Theme,
    Word,
    WordProgress,
  } from '../../domain/types';
  import AscoltaEScegli from '../../exercises/asc/AscoltaEScegli.svelte';
  import DilloTu from '../../exercises/nom/DilloTu.svelte';
  import RispostaGiusta from '../../exercises/nom/RispostaGiusta.svelte';
  import Scrivi from '../../exercises/scr/Scrivi.svelte';
  import Componi from '../../exercises/sil/Componi.svelte';
  import RitmoMelodia from '../../exercises/rit/RitmoMelodia.svelte';
  import ChiFaCosa from '../../exercises/fra/ChiFaCosa.svelte';
  import Dialogo from '../../exercises/dia/Dialogo.svelte';
  import AscoltaFermati from '../../exercises/cog/AscoltaFermati.svelte';
  import EraQuesta from '../../exercises/cog/EraQuesta.svelte';
  import MettiInOrdine from '../../exercises/cog/MettiInOrdine.svelte';
  import RicordaSequenza from '../../exercises/cog/RicordaSequenza.svelte';
  import { testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import PuntiniAvanzamento from '../components/PuntiniAvanzamento.svelte';
  import { vai } from '../router.svelte';
  import FineSessione from './FineSessione.svelte';
  import Pausa from './Pausa.svelte';
  import { salutaDiNuovo } from './saluto';

  interface Props {
    /** Tema scelto prima di iniziare (HOME-4); assente = «Tutte». */
    tema?: string | undefined;
  }

  let { tema = undefined }: Props = $props();
  const t = testi.esercizi;
  const db = getDb();
  /** Esercizi che hanno già la loro schermata; quelli delle fasi 3 e 4 si saltano. */
  const CON_SCHERMATA: ReadonlySet<ExerciseCode> = new Set([
    'ASC',
    'NOM',
    'AZI',
    'FRA',
    'DIA',
    'LEG',
    'SCR',
    'SIL',
    'RIT',
    'COG-SEQ',
    'COG-ORD',
    'COG-ASF',
    'COG-NBK',
  ]);
  const conSchermata = (p: PassoSessione<Word>): boolean => CON_SCHERMATA.has(p.esercizio);
  /**
   * Breve attesa silenziosa dopo «Allenati», prima che la prima parola parta da sola: il tempo
   * di guardare lo schermo. Senza numeri né conto alla rovescia (niente timer, §8).
   */
  const ATTESA_INIZIO_MS = 1500;
  /** Finestra dei tentativi per «meno aiuti della settimana scorsa» (F6). */
  const DUE_SETTIMANE_MS = 15 * 24 * 60 * 60 * 1000;

  let impostazioni = $state<Settings | undefined>(undefined);
  /** Riconoscimento vocale pronto (ASR-1, decisione J6); finché manca si va come sempre. */
  let riconoscitore = $state<Riconoscitore | undefined>(undefined);
  let chiudiAscolto: (() => void) | undefined;

  /** J6: il modello si carica quando parte la sessione, nel Worker, senza fermare nulla. */
  async function preparaRiconoscimento(s: Settings): Promise<void> {
    if (!s.asrEnabled || !(await modelloPronto())) return;
    try {
      const vosk = await import('../../asr/vosk');
      chiudiAscolto = vosk.chiudiMicrofono;
      await vosk.caricaModello();
      riconoscitore = vosk.riconoscitoreVosk;
    } catch {
      // ASR-3: senza riconoscimento resta l'autovalutazione.
    }
  }
  let passi = $state<PassoSessione<Word>[]>([]);
  let totale = $state(0);
  let indice = $state(0);
  let modalita = $state<HintMode>('prova');
  let livelli = $state.raw<Partial<Record<ExerciseCode, Livello>>>({});
  let piano: PianoSessione<Word> = { passi: [], secondoCanale: 0, chiusura: undefined };
  let dati: DatiSessione<Word> | undefined;
  let secondoRisolto = false;
  let dialogoRisolto = false;
  let chiusuraRisolta = false;
  // Non serve all'interfaccia: solo al generatore e alla chiusura, quindi niente SvelteMap.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  let progressi = new Map<string, WordProgress>();
  // Si legge una volta all'inizio e non cambia: niente SvelteMap.
  let sequenze = $state.raw(new Map<string, Sequence>());
  let frasi = $state.raw(new Map<string, Sentence>());
  /** Parole della sessione: le alternative di «Chi fa cosa» vengono da qui. */
  let paroleSessione = $state.raw<Word[]>([]);
  let temi = $state.raw<Theme[]>([]);
  let dialoghi = $state.raw(new Map<string, Dialogue>());
  let sessionId: string | undefined;
  let tentativi: Attempt[] = [];
  const conquiste: string[] = [];
  let msOggiPrima = 0;
  let tempo = STATO_TEMPO_INIZIALE;
  let inizioPasso = Date.now();

  let risposta = $state<
    { esito: EsitoDilloTu; livello: LivelloFeedback; giorni: number } | undefined
  >(undefined);
  let riepilogo = $state<Riepilogo | undefined>(undefined);
  let sorpresa = $state<Surprise | undefined>(undefined);
  let inPausa = $state(false);
  let caricata = $state(false);
  let pronta = $state(false);
  let attesaInizio: ReturnType<typeof setTimeout> | undefined;
  const passo = $derived(passi[indice]);
  const fraseAttuale = $derived(passo?.esercizio === 'FRA' ? frasi.get(passo.frase) : undefined);
  const dialogoAttuale = $derived(
    passo?.esercizio === 'DIA' ? dialoghi.get(passo.dialogo) : undefined,
  );
  const sequenzaAttuale = $derived(
    passo?.esercizio === 'COG-ORD' ? sequenze.get(passo.sequenza) : undefined,
  );
  /** La chiusura in «Facile» vale solo per il suo passo (F1). */
  const modalitaPasso = $derived<HintMode>(
    (passo?.esercizio === 'NOM' || passo?.esercizio === 'AZI') && passo.modalita
      ? passo.modalita
      : modalita,
  );

  function evento(tipo: TipoEvento): void {
    tempo = accumulaTempo(tempo, { at: Date.now(), tipo });
  }

  async function salvaTempo(): Promise<void> {
    if (sessionId && !riepilogo) await aggiornaTempoAttivo(db, sessionId, tempo.activeMs);
  }

  async function prepara(): Promise<void> {
    const now = Date.now();
    const s = await leggiImpostazioni(db);
    impostazioni = s;
    void preparaRiconoscimento(s);
    modalita = s.defaultHintMode;
    livelli = {};
    for (const e of s.enabledExercises) livelli[e] = await livelloEsercizio(db, e);
    const parole = (await paroleAttive(db)).filter((w) => w.imageId);
    const lista = await db.wordProgress.bulkGet(parole.map((w) => w.id));
    progressi = new Map(lista.flatMap((p) => (p ? [[p.wordId, p] as const] : [])));
    const riconosciute = new Set(
      (await db.attempts.where('exercise').equals('ASC').toArray()).flatMap((a) =>
        a.result === 'said' && a.wordId ? [a.wordId] : [],
      ),
    );
    msOggiPrima = msOggi(await tutteLeSessioni(db), now);
    sequenze = new Map((await db.sequences.toArray()).map((q) => [q.id, q]));
    frasi = new Map((await db.sentences.toArray()).map((f) => [f.id, f]));
    paroleSessione = parole;
    temi = await db.themes.toArray();
    dialoghi = new Map((await db.dialogues.toArray()).filter(dialogoValido).map((d) => [d.id, d]));

    dati = {
      parole,
      progressi,
      livelli,
      eserciziAttivi: s.enabledExercises,
      parolePerSessione: s.sessionSize,
      riconosciute,
      now,
      fotoCognitive: parole.map((w) => w.imageId),
      sequenze: [...sequenze.values()].map((q) => ({ id: q.id, passi: q.steps.length })),
      frasi: [...frasi.values()],
      dialoghi: [...dialoghi.values()],
      ...(tema === undefined ? {} : { tema }),
    };
    piano = generaSessione(dati);
    passi = piano.passi.filter(conSchermata);
    totale = passiPrevisti(piano) - (piano.passi.length - passi.length);
    if (totale > 0) {
      const esercizi = [
        ...new Set([
          ...passi.map((p) => p.esercizio),
          piano.dialogo?.esercizio,
          piano.chiusura?.esercizio,
        ]),
      ];
      sessionId = (
        await iniziaSessione(
          db,
          esercizi.filter((e) => e !== undefined),
        )
      ).id;
    }
    evento('interazione');
    caricata = true;
    attesaInizio = setTimeout(() => {
      pronta = true;
      inizioPasso = Date.now();
    }, ATTESA_INIZIO_MS);
  }

  async function registra(
    p: PassoSessione<Word>,
    esito: Pick<Attempt, 'result' | 'hintsUsed'> &
      Partial<Pick<Attempt, 'asrConfidence'>> & {
        source?: Attempt['source'];
      },
  ): Promise<{ nuovaConquista: boolean; giorni: number }> {
    if (!sessionId) return { nuovaConquista: false, giorni: 0 };
    const parola = eLegatoAParola(p) ? p.parola : undefined;
    const r = await registraTentativo(db, {
      ...(parola ? { wordId: parola.id } : {}),
      sessionId,
      exercise: p.esercizio,
      level: livelli[p.esercizio] ?? 1,
      hintMode: p.esercizio === 'NOM' || p.esercizio === 'AZI' ? modalitaPasso : modalita,
      at: Date.now(),
      hintsUsed: esito.hintsUsed,
      result: esito.result,
      source: esito.source ?? 'self',
      ...(esito.asrConfidence === undefined ? {} : { asrConfidence: esito.asrConfidence }),
      durationMs: Date.now() - inizioPasso,
    });
    tentativi.push(r.tentativo);
    if (r.progresso) progressi.set(r.progresso.wordId, r.progresso);
    if (parola && r.nuovaConquista && !conquiste.includes(parola.text)) conquiste.push(parola.text);
    await salvaTempo();
    return { nuovaConquista: r.nuovaConquista, giorni: r.progresso?.daysSaidUnaided.length ?? 0 };
  }

  async function esitoNom(esito: EsitoDilloTu): Promise<void> {
    const p = passo;
    if (p?.esercizio !== 'NOM' && p?.esercizio !== 'AZI') return;
    const { nuovaConquista, giorni } = await registra(p, esito);
    risposta = { esito, livello: livelloFeedback(esito, nuovaConquista), giorni };
    // FB-2, decisione E6: sotto il 60% la sessione continua in «Facile».
    if (modalita === 'prova' && passaAFacile(tentativi)) modalita = 'facile';
    // NAME-7: 3 parole di fila con l'aiuto 3: «Facile» e poi le parole più corte.
    if (modalita === 'prova' && troppiAiutiDiFila(tentativi)) {
      modalita = 'facile';
      passi = piuFacili(passi, indice + 1);
    }
  }

  /** «Ascolta e scegli» e «Leggi e abbina»: l'esito è la scelta (H10). */
  function esitoScelta(giusta: boolean): void {
    const p = passo;
    if (p?.esercizio !== 'ASC' && p?.esercizio !== 'LEG') return;
    void registra(p, { result: giusta ? 'said' : 'again', hintsUsed: 0 });
  }

  /** «Componi», «Scrivi» e i cognitivi: gli aiuti sono le scelte illuminate (H3). */
  function esitoConAiuti(esito: EsitoEsercizio): void {
    const p = passo;
    if (
      !p ||
      p.esercizio === 'ASC' ||
      p.esercizio === 'LEG' ||
      p.esercizio === 'NOM' ||
      p.esercizio === 'AZI'
    )
      return;
    void registra(p, esito);
  }

  async function concludi(): Promise<void> {
    const now = Date.now();
    if (sessionId) {
      await chiudiSessione(db, sessionId, { endedAt: now, activeMs: tempo.activeMs });
      sorpresa = await sorpresaDaMostrare(sessionId, now);
    }
    const recenti = (
      await db.attempts
        .where('at')
        .above(now - DUE_SETTIMANE_MS)
        .toArray()
    ).filter((a) => eDenominazione(a.exercise));
    riepilogo = riepilogoSessione({
      tentativiSessione: tentativi,
      msOggiPrima,
      msSessione: tempo.activeMs,
      traguardoMinuti: impostazioni?.dailyGoalMin ?? 15,
      conquistate: conquiste,
      tentativiRecenti: recenti,
      now,
    });
  }

  /** FB-7, H7: la sorpresa arriva con il quarto giorno della settimana e si segna subito. */
  async function sorpresaDaMostrare(id: string, now: number): Promise<Surprise | undefined> {
    try {
      const attuali = await leggiImpostazioni(db);
      const settimana = await sessioniDal(db, inizioSettimana(now));
      const scelta = sorpresaDiFineSessione(attuali.surprises, settimana, id, now);
      if (scelta) {
        await salvaImpostazioni(db, {
          surprises: segnaMostrata(attuali.surprises, scelta.id, now),
        });
      }
      return scelta;
    } catch {
      // Una sorpresa mancata non deve mai fermare la fine della sessione.
      return undefined;
    }
  }

  function umoreScelto(u: Umore): void {
    if (sessionId) void salvaUmore(db, sessionId, u);
  }

  /** Mentre si passa alla parola dopo i tocchi si ignorano: un doppio tocco non salta parole. */
  let inPassaggio = $state(false);

  async function avanti(): Promise<void> {
    if (inPassaggio) return;
    inPassaggio = true;
    if (indice + 1 >= passi.length && !secondoRisolto && dati) {
      // Fine del nucleo: il secondo canale si sceglie sugli esiti di questa sessione (H4).
      secondoRisolto = true;
      const secondo = risolviSecondoCanale(piano, dati, tentativi).filter(conSchermata);
      passi = [...passi, ...secondo];
      totale -= piano.secondoCanale - secondo.length;
    }
    if (indice + 1 >= passi.length && !dialogoRisolto) {
      // Dalla fase 4: il dialogo dopo il secondo canale, prima della chiusura (I7).
      dialogoRisolto = true;
      if (piano.dialogo) passi = [...passi, piano.dialogo];
    }
    if (indice + 1 >= passi.length && !chiusuraRisolta && piano.chiusura) {
      // Ultimo passo: la chiusura si sceglie adesso, sugli esiti di questa sessione (F1).
      chiusuraRisolta = true;
      const chiusura = risolviChiusura(piano, tentativi, progressi, passi.at(-1));
      if (chiusura) passi = [...passi, chiusura];
      else totale--;
    }
    risposta = undefined;
    indice++;
    inizioPasso = Date.now();
    if (indice >= passi.length) await concludi();
    inPassaggio = false;
  }

  function pausa(): void {
    evento('pausa');
    inPausa = true;
    void salvaTempo();
  }

  function riprendi(): void {
    evento('ripresa');
    inPausa = false;
  }

  async function casa(): Promise<void> {
    if (sessionId && !riepilogo) {
      await chiudiSessione(db, sessionId, { endedAt: Date.now(), activeMs: tempo.activeMs });
    }
    tornaACasa();
  }

  function tornaACasa(): void {
    salutaDiNuovo();
    vai({ nome: 'home' });
  }

  onMount(() => {
    void prepara();
    return () => {
      clearTimeout(attesaInizio);
      chiudiAscolto?.();
      void salvaTempo();
    };
  });
</script>

<main
  class={['sessione', { 'in-passaggio': inPassaggio }]}
  onpointerdown={() => !inPausa && !riepilogo && evento('interazione')}
>
  {#if !caricata || !impostazioni}
    <!-- caricamento: niente da mostrare -->
  {:else if riepilogo}
    <FineSessione
      {riepilogo}
      contesto={impostazioni}
      onfine={tornaACasa}
      chiediUmore={impostazioni.moodEnabled}
      onumore={umoreScelto}
      {sorpresa}
    />
  {:else if totale === 0}
    <div class="vuota">
      <p class="messaggio">{t.nessunaParola}</p>
      <BigButton etichetta={t.casa} icona={House} onclick={casa} />
    </div>
  {:else if !pronta}
    <div class="inizio" data-testid="inizio">
      <span class="icona-inizio" aria-hidden="true"><Play size={120} strokeWidth={1.5} /></span>
      <p class="iniziamo">{t.iniziamo}</p>
    </div>
  {:else if passo}
    <header>
      <BigButton etichetta={t.pausa} icona={Pause} variante="secondario" onclick={pausa} />
      <PuntiniAvanzamento
        {totale}
        attuale={indice}
        colore={passo.esercizio === 'ASC'
          ? 'ascolto'
          : passo.esercizio.startsWith('COG')
            ? 'cognitivo'
            : 'primario'}
      />
      <span class="spazio"></span>
    </header>

    {#key indice}
      {#if passo.esercizio === 'ASC' || passo.esercizio === 'LEG'}
        <AscoltaEScegli
          target={passo.parola}
          scelte={passo.scelte}
          contesto={impostazioni}
          modo={passo.esercizio === 'LEG' ? 'leggi' : 'ascolta'}
          onesito={esitoScelta}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'SIL'}
        <Componi
          parola={passo.parola}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'RIT'}
        <RitmoMelodia
          parola={passo.parola}
          livello={livelli.RIT ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'COG-SEQ'}
        <RicordaSequenza
          foto={passo.foto}
          livello={livelli['COG-SEQ'] ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'DIA' && dialogoAttuale}
        <Dialogo
          dialogo={dialogoAttuale}
          livello={livelli.DIA ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'COG-ASF'}
        <AscoltaFermati
          parole={paroleSessione}
          {temi}
          livello={livelli['COG-ASF'] ?? 1}
          contesto={impostazioni}
          {inPausa}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'COG-NBK'}
        <EraQuesta
          foto={passo.foto}
          livello={livelli['COG-NBK'] ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'COG-ORD' && sequenzaAttuale}
        <MettiInOrdine
          sequenza={sequenzaAttuale}
          livello={livelli['COG-ORD'] ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'FRA' && fraseAttuale}
        <ChiFaCosa
          frase={fraseAttuale}
          parole={paroleSessione}
          livello={livelli.FRA ?? 1}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'SCR'}
        <Scrivi
          parola={passo.parola}
          contesto={impostazioni}
          onesito={esitoConAiuti}
          onavanti={avanti}
        />
      {:else if (passo.esercizio === 'NOM' || passo.esercizio === 'AZI') && risposta}
        <RispostaGiusta
          parola={passo.parola}
          esito={risposta.esito}
          livello={risposta.livello}
          giorniSenzaAiuto={risposta.giorni}
          contesto={impostazioni}
          onavanti={avanti}
        />
      {:else if passo.esercizio === 'NOM' || passo.esercizio === 'AZI'}
        <DilloTu
          parola={passo.parola}
          video={passo.esercizio === 'AZI' ? passo.parola.videoId : undefined}
          modalita={modalitaPasso}
          aiutiAttivi={impostazioni.hintsEnabled}
          suoni={impostazioni.soundsOn}
          onesito={esitoNom}
          {riconoscitore}
          soglia={impostazioni.asrThreshold}
        />
      {/if}
    {/key}
  {/if}

  {#if inPausa}
    <Pausa onriprendi={riprendi} oncasa={casa} />
  {/if}
</main>

<style>
  .sessione {
    /* Altezza fissa: gli esercizi si adattano allo schermo, senza scorrere. */
    height: 100dvh;
    padding: 32px 48px 40px;
    display: flex;
    flex-direction: column;
    gap: 28px;
    box-sizing: border-box;
  }

  .in-passaggio {
    pointer-events: none;
  }

  header {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 24px;
  }

  .spazio {
    width: 0;
  }

  .vuota {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
    text-align: center;
  }

  .inizio {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    animation: compare 600ms ease-out both;
  }

  .icona-inizio {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .iniziamo {
    margin: 0;
    font-size: 56px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  @keyframes compare {
    from {
      opacity: 0;
      transform: scale(0.92);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .inizio {
      animation: none;
    }
  }

  .messaggio {
    margin: 0;
    max-width: 640px;
    font-size: var(--misura-testo-etichetta);
  }

  @media (orientation: portrait) {
    .sessione {
      padding: 24px;
    }
  }
</style>
