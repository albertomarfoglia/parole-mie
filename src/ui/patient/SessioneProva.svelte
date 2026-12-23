<!--
  Sessione PROVVISORIA di M1.3, per provare gli esercizi: 2 parole di «Ascolta e scegli»
  per riscaldamento, poi «Dillo tu» sulle parole in scadenza (NAME-6). Registra sessione,
  tempo attivo (§11) e tentativi (NAME-4). In M1.4 la sostituiscono il generatore di
  sessione (PATH-2) e la schermata di fine sessione (FB-4, FB-5).
-->
<script lang="ts">
  import House from '@lucide/svelte/icons/house';
  import Pause from '@lucide/svelte/icons/pause';
  import Star from '@lucide/svelte/icons/star';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import type { EtichettaParlata } from '../../i18n/it';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { paroleAttive } from '../../data/repository/parole';
  import { paroleDaRipassare } from '../../data/repository/progressi';
  import {
    aggiornaTempoAttivo,
    chiudiSessione,
    iniziaSessione,
  } from '../../data/repository/sessioni';
  import { livelloEsercizio, registraTentativo } from '../../data/repository/tentativi';
  import { mescola } from '../../domain/casuale';
  import { eConquistata } from '../../domain/conquista';
  import { adatteAlLivello, type EsitoDilloTu } from '../../domain/esercizi/dilloTu';
  import { preparaScelte, puoiAscoltare } from '../../domain/esercizi/ascolta';
  import { livelloFeedback, passaAFacile, type LivelloFeedback } from '../../domain/feedback';
  import type { Livello } from '../../domain/livelli';
  import { accumulaTempo, STATO_TEMPO_INIZIALE, type TipoEvento } from '../../domain/tempoAttivo';
  import type { Attempt, HintMode, Settings, Word } from '../../domain/types';
  import AscoltaEScegli from '../../exercises/asc/AscoltaEScegli.svelte';
  import DilloTu from '../../exercises/nom/DilloTu.svelte';
  import RispostaGiusta from '../../exercises/nom/RispostaGiusta.svelte';
  import { perGenere, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import PuntiniAvanzamento from '../components/PuntiniAvanzamento.svelte';
  import { vai } from '../router.svelte';
  import Pausa from './Pausa.svelte';

  type Passo = { tipo: 'ASC'; target: Word; scelte: Word[] } | { tipo: 'NOM'; parola: Word };

  const RISCALDAMENTO = 2;
  const t = testi.esercizi;
  const db = getDb();

  let impostazioni = $state<Settings | undefined>(undefined);
  let passi = $state<Passo[]>([]);
  let indice = $state(0);
  let modalita = $state<HintMode>('prova');
  let livelli: { ASC: Livello; NOM: Livello } = { ASC: 1, NOM: 1 };
  let sessionId: string | undefined;
  let tentativi: Attempt[] = [];
  let tempo = STATO_TEMPO_INIZIALE;
  let inizioPasso = Date.now();

  let risposta = $state<
    { esito: EsitoDilloTu; livello: LivelloFeedback; giorni: number } | undefined
  >(undefined);
  let inPausa = $state(false);
  let caricata = $state(false);
  const finita = $derived(caricata && indice >= passi.length);
  const passo = $derived(passi[indice]);

  function evento(tipo: TipoEvento): void {
    tempo = accumulaTempo(tempo, { at: Date.now(), tipo });
  }

  async function salvaTempo(): Promise<void> {
    if (sessionId) await aggiornaTempoAttivo(db, sessionId, tempo.activeMs);
  }

  async function prepara(): Promise<void> {
    const s = await leggiImpostazioni(db);
    impostazioni = s;
    modalita = s.defaultHintMode;
    livelli = { ASC: await livelloEsercizio(db, 'ASC'), NOM: await livelloEsercizio(db, 'NOM') };
    const attive = (await paroleAttive(db)).filter((w) => w.imageId);
    const nuoviPassi: Passo[] = [];

    if (s.enabledExercises.includes('ASC')) {
      const progressi = await db.wordProgress.bulkGet(attive.map((w) => w.id));
      const giorni = new Map(progressi.map((p) => [p?.wordId, p?.daysSaidUnaided ?? []]));
      const conVoce = attive.filter((w) => w.audioWordId);
      // Riscaldamento sulle parole già conquistate (§7.2); se non ce ne sono, su tutte.
      const conquistate = conVoce.filter((w) => eConquistata(giorni.get(w.id) ?? []));
      const insieme = conquistate.length > 0 ? conquistate : conVoce;
      for (const target of mescola(insieme)
        .filter((w) => puoiAscoltare(w, attive))
        .slice(0, RISCALDAMENTO)) {
        nuoviPassi.push({
          tipo: 'ASC',
          target,
          scelte: preparaScelte(target, attive, livelli.ASC),
        });
      }
    }

    if (s.enabledExercises.includes('NOM')) {
      const dovute = (await paroleDaRipassare(db, Date.now())).filter((w) => w.imageId);
      const adatte = adatteAlLivello(dovute, livelli.NOM);
      const scelte = adatte.length > 0 ? adatte : dovute.length > 0 ? dovute : mescola(attive);
      for (const parola of scelte.slice(0, s.sessionSize)) nuoviPassi.push({ tipo: 'NOM', parola });
    }

    passi = nuoviPassi;
    if (passi.length > 0) {
      const esercizi = [...new Set(passi.map((p) => p.tipo))];
      sessionId = (await iniziaSessione(db, esercizi)).id;
    }
    evento('interazione');
    inizioPasso = Date.now();
    caricata = true;
  }

  async function registra(
    p: Passo,
    esito: Pick<Attempt, 'result' | 'hintsUsed'>,
  ): Promise<{ nuovaConquista: boolean; giorni: number }> {
    if (!sessionId) return { nuovaConquista: false, giorni: 0 };
    const tipo = p.tipo;
    const r = await registraTentativo(db, {
      wordId: tipo === 'ASC' ? p.target.id : p.parola.id,
      sessionId,
      exercise: tipo,
      level: livelli[tipo],
      hintMode: modalita,
      at: Date.now(),
      hintsUsed: esito.hintsUsed,
      result: esito.result,
      source: 'self',
      durationMs: Date.now() - inizioPasso,
    });
    tentativi.push(r.tentativo);
    await salvaTempo();
    return { nuovaConquista: r.nuovaConquista, giorni: r.progresso?.daysSaidUnaided.length ?? 0 };
  }

  async function esitoNom(esito: EsitoDilloTu): Promise<void> {
    const p = passo;
    if (p?.tipo !== 'NOM') return;
    const { nuovaConquista, giorni } = await registra(p, esito);
    risposta = { esito, livello: livelloFeedback(esito, nuovaConquista), giorni };
    // FB-2, decisione E6: sotto il 60% la sessione continua in «Facile».
    if (modalita === 'prova' && passaAFacile(tentativi)) modalita = 'facile';
  }

  function esitoAsc(giusta: boolean): void {
    const p = passo;
    if (p?.tipo !== 'ASC') return;
    void registra(p, { result: giusta ? 'said' : 'again', hintsUsed: 0 });
  }

  async function etichetta(chiave: EtichettaParlata): Promise<void> {
    if (impostazioni?.speakLabels) await diciEtichetta(chiave);
  }

  /** Mentre suona l'etichetta «Avanti» i tocchi si ignorano: un doppio tocco non salta parole. */
  let inPassaggio = $state(false);

  async function avanti(): Promise<void> {
    if (inPassaggio) return;
    inPassaggio = true;
    await etichetta('avanti');
    inPassaggio = false;
    risposta = undefined;
    indice++;
    inizioPasso = Date.now();
    if (indice >= passi.length && sessionId) {
      await chiudiSessione(db, sessionId, { endedAt: Date.now(), activeMs: tempo.activeMs });
    }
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
    if (sessionId && !finita) {
      await chiudiSessione(db, sessionId, { endedAt: Date.now(), activeMs: tempo.activeMs });
    }
    vai({ nome: 'home' });
  }

  onMount(() => {
    void prepara();
    return () => void salvaTempo();
  });
</script>

<main
  class={['sessione', { 'in-passaggio': inPassaggio }]}
  onpointerdown={() => !inPausa && evento('interazione')}
>
  {#if !caricata}
    <!-- caricamento: niente da mostrare -->
  {:else if passi.length === 0 || finita}
    <div class="fine">
      {#if passi.length === 0}
        <p class="messaggio">{t.nessunaParola}</p>
      {:else}
        <span class="stella" aria-hidden="true">
          <Star size={140} fill="currentColor" strokeWidth={0} />
        </span>
        <p class="titolo">
          {perGenere(testi.paziente.brava, impostazioni?.patientGender ?? 'f')}
        </p>
      {/if}
      <BigButton etichetta={t.casa} icona={House} onclick={casa} />
    </div>
  {:else if passo && impostazioni}
    <header>
      <BigButton etichetta={t.pausa} icona={Pause} variante="secondario" onclick={pausa} />
      <PuntiniAvanzamento
        totale={passi.length}
        attuale={indice}
        colore={passo.tipo === 'ASC' ? 'ascolto' : 'primario'}
      />
      <span class="spazio"></span>
    </header>

    {#key indice}
      {#if passo.tipo === 'ASC'}
        <AscoltaEScegli
          target={passo.target}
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
          {modalita}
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

  .fine {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
    text-align: center;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  .titolo {
    margin: 0;
    font-size: 64px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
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
