<!--
  Sessione di allenamento (PATH-2, §7.2): riscaldamento con «Ascolta e scegli», nucleo di
  «Dillo tu» sulle parole in scadenza, chiusura con una parola facile (FB-5, decisione F1),
  poi la fine sessione (FB-4). Registra sessione, tempo attivo (§11) e tentativi (NAME-4).
-->
<script lang="ts">
  import House from '@lucide/svelte/icons/house';
  import Pause from '@lucide/svelte/icons/pause';
  import Play from '@lucide/svelte/icons/play';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import type { EtichettaParlata } from '../../i18n/it';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { paroleAttive } from '../../data/repository/parole';
  import {
    aggiornaTempoAttivo,
    chiudiSessione,
    iniziaSessione,
    tutteLeSessioni,
  } from '../../data/repository/sessioni';
  import { livelloEsercizio, registraTentativo } from '../../data/repository/tentativi';
  import type { EsitoDilloTu } from '../../domain/esercizi/dilloTu';
  import { livelloFeedback, passaAFacile, type LivelloFeedback } from '../../domain/feedback';
  import type { Livello } from '../../domain/livelli';
  import { riepilogoSessione, type Riepilogo } from '../../domain/riepilogo';
  import {
    generaSessione,
    passiPrevisti,
    risolviChiusura,
    type PassoSessione,
    type PianoSessione,
  } from '../../domain/sessione';
  import {
    accumulaTempo,
    msOggi,
    STATO_TEMPO_INIZIALE,
    type TipoEvento,
  } from '../../domain/tempoAttivo';
  import type { Attempt, HintMode, Settings, Word, WordProgress } from '../../domain/types';
  import AscoltaEScegli from '../../exercises/asc/AscoltaEScegli.svelte';
  import DilloTu from '../../exercises/nom/DilloTu.svelte';
  import RispostaGiusta from '../../exercises/nom/RispostaGiusta.svelte';
  import { testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import PuntiniAvanzamento from '../components/PuntiniAvanzamento.svelte';
  import { vai } from '../router.svelte';
  import FineSessione from './FineSessione.svelte';
  import Pausa from './Pausa.svelte';
  import { salutaDiNuovo } from './saluto';

  const t = testi.esercizi;
  const db = getDb();
  /**
   * Breve attesa silenziosa dopo «Allenati», prima che la prima parola parta da sola: il tempo
   * di guardare lo schermo. Senza numeri né conto alla rovescia (niente timer, §8).
   */
  const ATTESA_INIZIO_MS = 1500;
  /** Finestra dei tentativi per «meno aiuti della settimana scorsa» (F6). */
  const DUE_SETTIMANE_MS = 15 * 24 * 60 * 60 * 1000;

  let impostazioni = $state<Settings | undefined>(undefined);
  let passi = $state<PassoSessione<Word>[]>([]);
  let totale = $state(0);
  let indice = $state(0);
  let modalita = $state<HintMode>('prova');
  let livelli: Record<'ASC' | 'NOM', Livello> = { ASC: 1, NOM: 1 };
  let piano: PianoSessione<Word> = { passi: [], chiusura: undefined };
  // Non serve all'interfaccia: solo al generatore e alla chiusura, quindi niente SvelteMap.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  let progressi = new Map<string, WordProgress>();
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
  let inPausa = $state(false);
  let caricata = $state(false);
  let pronta = $state(false);
  let attesaInizio: ReturnType<typeof setTimeout> | undefined;
  const passo = $derived(passi[indice]);
  /** La chiusura in «Facile» vale solo per il suo passo (F1). */
  const modalitaPasso = $derived<HintMode>(
    passo?.esercizio === 'NOM' && passo.modalita ? passo.modalita : modalita,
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
    modalita = s.defaultHintMode;
    livelli = { ASC: await livelloEsercizio(db, 'ASC'), NOM: await livelloEsercizio(db, 'NOM') };
    const parole = (await paroleAttive(db)).filter((w) => w.imageId);
    const lista = await db.wordProgress.bulkGet(parole.map((w) => w.id));
    progressi = new Map(lista.flatMap((p) => (p ? [[p.wordId, p] as const] : [])));
    const riconosciute = new Set(
      (await db.attempts.where('exercise').equals('ASC').toArray()).flatMap((a) =>
        a.result === 'said' && a.wordId ? [a.wordId] : [],
      ),
    );
    msOggiPrima = msOggi(await tutteLeSessioni(db), now);

    piano = generaSessione({
      parole,
      progressi,
      livelli,
      eserciziAttivi: s.enabledExercises,
      parolePerSessione: s.sessionSize,
      riconosciute,
      now,
    });
    passi = piano.passi;
    totale = passiPrevisti(piano);
    if (totale > 0) {
      const esercizi = [...new Set([...passi.map((p) => p.esercizio), piano.chiusura?.esercizio])];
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
    esito: Pick<Attempt, 'result' | 'hintsUsed'>,
  ): Promise<{ nuovaConquista: boolean; giorni: number }> {
    if (!sessionId) return { nuovaConquista: false, giorni: 0 };
    const r = await registraTentativo(db, {
      wordId: p.parola.id,
      sessionId,
      exercise: p.esercizio,
      level: livelli[p.esercizio],
      hintMode: p.esercizio === 'NOM' ? modalitaPasso : modalita,
      at: Date.now(),
      hintsUsed: esito.hintsUsed,
      result: esito.result,
      source: 'self',
      durationMs: Date.now() - inizioPasso,
    });
    tentativi.push(r.tentativo);
    if (r.progresso) progressi.set(r.progresso.wordId, r.progresso);
    if (r.nuovaConquista && !conquiste.includes(p.parola.text)) conquiste.push(p.parola.text);
    await salvaTempo();
    return { nuovaConquista: r.nuovaConquista, giorni: r.progresso?.daysSaidUnaided.length ?? 0 };
  }

  async function esitoNom(esito: EsitoDilloTu): Promise<void> {
    const p = passo;
    if (p?.esercizio !== 'NOM') return;
    const { nuovaConquista, giorni } = await registra(p, esito);
    risposta = { esito, livello: livelloFeedback(esito, nuovaConquista), giorni };
    // FB-2, decisione E6: sotto il 60% la sessione continua in «Facile».
    if (modalita === 'prova' && passaAFacile(tentativi)) modalita = 'facile';
  }

  function esitoAsc(giusta: boolean): void {
    const p = passo;
    if (p?.esercizio !== 'ASC') return;
    void registra(p, { result: giusta ? 'said' : 'again', hintsUsed: 0 });
  }

  async function etichetta(chiave: EtichettaParlata): Promise<void> {
    if (impostazioni?.speakLabels) await diciEtichetta(chiave);
  }

  async function concludi(): Promise<void> {
    const now = Date.now();
    if (sessionId) {
      await chiudiSessione(db, sessionId, { endedAt: now, activeMs: tempo.activeMs });
    }
    const recenti = (
      await db.attempts
        .where('at')
        .above(now - DUE_SETTIMANE_MS)
        .toArray()
    ).filter((a) => a.exercise === 'NOM');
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

  /** Mentre si passa alla parola dopo i tocchi si ignorano: un doppio tocco non salta parole. */
  let inPassaggio = $state(false);

  async function avanti(): Promise<void> {
    if (inPassaggio) return;
    inPassaggio = true;
    if (indice + 1 >= passi.length && passi.length < totale) {
      // Fine del nucleo: la chiusura si sceglie adesso, sugli esiti di questa sessione (F1).
      const chiusura = risolviChiusura(piano, tentativi, progressi);
      if (chiusura) passi = [...passi, chiusura];
      else totale = passi.length;
    }
    risposta = undefined;
    indice++;
    inizioPasso = Date.now();
    if (indice >= passi.length) await concludi();
    inPassaggio = false;
  }

  function pausa(): void {
    void etichetta('pausa');
    evento('pausa');
    inPausa = true;
    void salvaTempo();
  }

  function riprendi(): void {
    void etichetta('riprendi');
    evento('ripresa');
    inPausa = false;
  }

  async function casa(): Promise<void> {
    await etichetta('casa');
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
    <FineSessione {riepilogo} contesto={impostazioni} onfine={tornaACasa} />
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
        colore={passo.esercizio === 'ASC' ? 'ascolto' : 'primario'}
      />
      <span class="spazio"></span>
    </header>

    {#key indice}
      {#if passo.esercizio === 'ASC'}
        <AscoltaEScegli
          target={passo.parola}
          scelte={passo.scelte}
          contesto={impostazioni}
          onesito={esitoAsc}
          onavanti={avanti}
        />
      {:else if risposta}
        <RispostaGiusta
          parola={passo.parola}
          esito={risposta.esito}
          livello={risposta.livello}
          giorniSenzaAiuto={risposta.giorni}
          contesto={impostazioni}
          onavanti={avanti}
        />
      {:else}
        <DilloTu
          parola={passo.parola}
          modalita={modalitaPasso}
          aiutiAttivi={impostazioni.hintsEnabled}
          suoni={impostazioni.soundsOn}
          onesito={esitoNom}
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
