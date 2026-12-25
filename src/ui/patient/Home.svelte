<!--
  Home della paziente (HOME-1…3, mockup 01): saluto con nome e voce di casa, anello del
  traguardo di oggi, giorni di pratica della settimana, «Allenati», «I miei progressi» e
  «Il mio cammino» (PATH-3). Con l'agenda (COG-4) una piccola scheda «Oggi» mostra il prossimo
  impegno, senza pulsanti, e all'ora dell'impegno compare il suo invito: un invito alla volta.
-->
<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock';
  import Play from '@lucide/svelte/icons/play';
  import Route from '@lucide/svelte/icons/route';
  import Star from '@lucide/svelte/icons/star';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { riproduciMedia } from '../../audio/voci';
  import { getDb } from '../../data/db';
  import { elencoImpegni } from '../../data/repository/agenda';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import {
    inMinuti,
    msOggi,
    settimanaDiPratica,
    type GiornoPratica,
  } from '../../domain/tempoAttivo';
  import { chiaveAnnuncio, impegnoDaAnnunciare, prossimoImpegno } from '../../domain/agenda';
  import type { AgendaItem, Settings } from '../../domain/types';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ProgressRing from '../components/ProgressRing.svelte';
  import PuntiniSettimana from '../components/PuntiniSettimana.svelte';
  import { percorsoAllenati, type Percorso } from '../percorso';
  import { vai } from '../router.svelte';
  import { promemoriaDovuto } from '../../domain/promemoria';
  import { giornoLocale } from '../../domain/tempo';
  import Promemoria from './Promemoria.svelte';
  import { salutoDaFare } from './saluto';

  const t = testi.home;
  let impostazioni = $state<Settings | undefined>(undefined);
  let minutiOggi = $state(0);
  let settimana = $state<GiornoPratica[]>([]);
  let inPartenza = $state(false);
  let invito = $state(false);
  let impegnoInvito = $state<AgendaItem | undefined>(undefined);
  let prossimo = $state<AgendaItem | undefined>(undefined);
  /** FB-9: giorno dell'ultimo invito, per non ripeterlo. Non è un dato da salvare nel backup. */
  const CHIAVE_PROMEMORIA = 'parole-mie:promemoria';
  /** COG-4: impegni già annunciati oggi (`giorno:id`). */
  const CHIAVE_AGENDA = 'parole-mie:agenda';
  const CONTROLLO_PROMEMORIA_MS = 30_000;
  let timerPromemoria: ReturnType<typeof setInterval> | undefined;

  const traguardo = $derived(impostazioni?.dailyGoalMin ?? 15);
  const saluto = $derived(
    impostazioni?.patientName.trim()
      ? fmt(t.salutoNome, { nome: impostazioni.patientName.trim() })
      : t.saluto,
  );

  function ascoltaSaluto(): void {
    void riproduciMedia(impostazioni?.greetingAudioId);
  }

  /** I pulsanti non parlano: si cambia schermata subito (A11Y-1). */
  function apri(percorso: Percorso): void {
    if (inPartenza) return;
    inPartenza = true;
    vai(percorso);
  }

  function annunciati(oggi: string): Set<string> {
    try {
      const chiavi: unknown = JSON.parse(localStorage.getItem(CHIAVE_AGENDA) ?? '[]');
      if (!Array.isArray(chiavi)) return new Set();
      return new Set(
        chiavi.filter((k): k is string => typeof k === 'string' && k.startsWith(oggi)),
      );
    } catch {
      return new Set();
    }
  }

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [s, sessioni, impegni] = await Promise.all([
        leggiImpostazioni(db),
        tutteLeSessioni(db),
        elencoImpegni(db),
      ]);
      impostazioni = s;
      const now = Date.now();
      minutiOggi = inMinuti(msOggi(sessioni, now));
      settimana = settimanaDiPratica(sessioni, now);
      const msPrima = msOggi(sessioni, now);
      const controlla = (): void => {
        const adesso = Date.now();
        prossimo = prossimoImpegno(impegni, adesso);
        // Un invito alla volta: gli altri aspettano il controllo successivo.
        if (invito || impegnoInvito) return;
        const giaDetti = annunciati(giornoLocale(adesso));
        const daAnnunciare = impegnoDaAnnunciare(impegni, adesso, giaDetti);
        if (daAnnunciare) {
          giaDetti.add(chiaveAnnuncio(daAnnunciare, adesso));
          localStorage.setItem(CHIAVE_AGENDA, JSON.stringify([...giaDetti]));
          impegnoInvito = daAnnunciare;
          return;
        }
        const mostratoIl = localStorage.getItem(CHIAVE_PROMEMORIA) ?? undefined;
        if (
          !promemoriaDovuto({ orario: s.reminderTime, now: adesso, msOggi: msPrima, mostratoIl })
        ) {
          return;
        }
        localStorage.setItem(CHIAVE_PROMEMORIA, giornoLocale(adesso));
        invito = true;
      };
      controlla();
      if (!invito && !impegnoInvito && s.greetingAudioId && salutoDaFare()) ascoltaSaluto();
      if (s.reminderTime || impegni.length > 0)
        timerPromemoria = setInterval(controlla, CONTROLLO_PROMEMORIA_MS);
    })();
    return () => clearInterval(timerPromemoria);
  });
</script>

<main class="home">
  <header>
    <h1>{saluto}</h1>
    {#if impostazioni?.greetingAudioId}
      <button
        type="button"
        class="altoparlante"
        aria-label={t.ascoltaSaluto}
        onclick={ascoltaSaluto}
      >
        <Volume2 size={36} strokeWidth={2.5} aria-hidden="true" />
      </button>
    {/if}
    <span class="spazio"></span>
    <!-- Ingresso del caregiver: icona piccola e neutra, ma bersaglio di 72 px (A11Y-2). -->
    <button
      type="button"
      class="lucchetto"
      aria-label={t.areaCaregiver}
      onclick={() => vai({ nome: 'caregiver', scheda: 'parole' })}
    >
      <Lock size={28} aria-hidden="true" />
    </button>
  </header>

  <div class="griglia">
    <section class={['scheda', { 'con-impegno': prossimo }]}>
      <ProgressRing
        valore={minutiOggi}
        massimo={traguardo}
        centro={String(minutiOggi)}
        sotto={fmt(testi.traguardo.diMinuti, { totale: traguardo })}
        descrizione={fmt(testi.traguardo.descrizione, { fatti: minutiOggi, totale: traguardo })}
      />
      {#if settimana.length > 0}<PuntiniSettimana giorni={settimana} />{/if}
      {#if prossimo}
        <div
          class="oggi"
          data-testid="prossimo-impegno"
          aria-label={fmt(t.prossimoImpegno, { ora: prossimo.time, nome: prossimo.label })}
        >
          {#if prossimo.imageId}
            <ImmagineMedia sorgente={prossimo.imageId} alt="" classe="foto-oggi" />
          {/if}
          <span class="testi-oggi" aria-hidden="true">
            <span class="quando">{t.oggi} · {prossimo.time}</span>
            <span class="cosa">{prossimo.label}</span>
          </span>
        </div>
      {/if}
    </section>

    <div class="azioni">
      <BigButton
        etichetta={t.allenati}
        icona={Play}
        onclick={() => apri(percorsoAllenati(impostazioni))}
      />
      <div class="progressi">
        <BigButton
          etichetta={t.progressi}
          icona={Star}
          variante="secondario"
          onclick={() => apri({ nome: 'progressi' })}
        />
      </div>
      <div class="cammino">
        <BigButton
          etichetta={t.cammino}
          icona={Route}
          variante="secondario"
          onclick={() => apri({ nome: 'cammino' })}
        />
      </div>
    </div>
  </div>
  {#if invito}
    <Promemoria
      audioId={impostazioni?.greetingAudioId}
      onallenati={() => {
        invito = false;
        apri(percorsoAllenati(impostazioni));
      }}
      onchiudi={() => (invito = false)}
    />
  {:else if impegnoInvito}
    <Promemoria impegno={impegnoInvito} onchiudi={() => (impegnoInvito = undefined)} />
  {/if}
</main>

<style>
  .home {
    min-height: 100dvh;
    padding: 40px 56px;
    display: flex;
    flex-direction: column;
    gap: 32px;
    box-sizing: border-box;
  }

  header {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  h1 {
    margin: 0;
    font-size: 56px;
    line-height: 1.1;
  }

  .spazio {
    flex: 1;
  }

  .altoparlante {
    width: var(--misura-bersaglio-min);
    height: var(--misura-bersaglio-min);
    border-radius: 50%;
    border: 3px solid var(--colore-bordo);
    background: var(--colore-superficie);
    color: var(--colore-testo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .lucchetto {
    width: var(--misura-bersaglio-min);
    height: var(--misura-bersaglio-min);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    color: var(--colore-testo-secondario);
    border-radius: 50%;
    cursor: pointer;
  }

  .griglia {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 36px;
    padding: 32px;
  }

  .oggi {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 12px 20px;
    border-radius: 16px;
    background: var(--colore-sfondo);
    max-width: 100%;
  }

  .oggi :global(.foto-oggi) {
    width: 80px;
    flex: none;
    border-radius: 12px;
  }

  .testi-oggi {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .quando {
    font-size: 28px;
    color: var(--colore-testo-secondario);
  }

  .cosa {
    font-size: 32px;
    font-weight: 700;
  }

  .azioni {
    display: grid;
    grid-template-rows: 2fr 1fr 1fr;
    gap: 28px;
  }

  .azioni :global(.big-button) {
    width: 100%;
    height: 100%;
  }

  .azioni > :global(.big-button) {
    font-size: 44px;
  }

  .progressi :global(.icona) {
    color: var(--colore-aiuto-icona);
  }

  .cammino :global(.icona) {
    color: var(--colore-primario);
  }

  /* A11Y-7: orizzontale prioritario, verticale supportato. */
  @media (orientation: portrait) {
    .home {
      padding: 32px;
    }

    .griglia {
      grid-template-columns: 1fr;
      grid-template-rows: auto 1fr;
    }
  }

  /* Smartphone (A11Y-9, decisione L1): tutto in colonna, anello più piccolo, niente scorrimento. */
  @media (max-width: 599px) {
    .home {
      height: 100dvh;
      min-height: 0;
      padding: 16px 24px 24px;
      gap: 16px;
    }

    h1 {
      font-size: 44px;
    }

    .griglia {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
      min-height: 0;
    }

    .scheda {
      padding: 16px;
      gap: 16px;
      min-width: 0;
    }

    .scheda :global(.anello) {
      width: 170px !important;
      height: 170px !important;
    }

    /* Con un impegno di oggi l'altezza non basta: la settimana lascia il posto all'impegno. */
    .con-impegno :global(.anello) {
      width: 150px !important;
      height: 150px !important;
    }

    .con-impegno :global(.settimana) {
      display: none;
    }

    .oggi {
      gap: 12px;
      padding: 8px 12px;
    }

    .oggi :global(.foto-oggi) {
      width: 56px;
    }

    .cosa {
      font-size: 28px;
    }

    .azioni {
      gap: 24px;
      min-height: 0;
    }

    .azioni > :global(.big-button) {
      font-size: 36px;
    }
  }
</style>
