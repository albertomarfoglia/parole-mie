<!--
  Home della paziente (HOME-1…3, mockup 01): saluto con nome e voce di casa, anello del
  traguardo di oggi, giorni di pratica della settimana, «Allenati», «I miei progressi» e
  «Il mio cammino» (PATH-3).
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
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import {
    inMinuti,
    msOggi,
    settimanaDiPratica,
    type GiornoPratica,
  } from '../../domain/tempoAttivo';
  import type { Settings } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ProgressRing from '../components/ProgressRing.svelte';
  import PuntiniSettimana from '../components/PuntiniSettimana.svelte';
  import { percorsoAllenati, type Percorso } from '../percorso';
  import { vai } from '../router.svelte';
  import { salutoDaFare } from './saluto';

  const t = testi.home;
  let impostazioni = $state<Settings | undefined>(undefined);
  let minutiOggi = $state(0);
  let settimana = $state<GiornoPratica[]>([]);
  let inPartenza = $state(false);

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

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [s, sessioni] = await Promise.all([leggiImpostazioni(db), tutteLeSessioni(db)]);
      impostazioni = s;
      const now = Date.now();
      minutiOggi = inMinuti(msOggi(sessioni, now));
      settimana = settimanaDiPratica(sessioni, now);
      if (s.greetingAudioId && salutoDaFare()) ascoltaSaluto();
    })();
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
    <section class="scheda">
      <ProgressRing
        valore={minutiOggi}
        massimo={traguardo}
        centro={String(minutiOggi)}
        sotto={fmt(testi.traguardo.diMinuti, { totale: traguardo })}
        descrizione={fmt(testi.traguardo.descrizione, { fatti: minutiOggi, totale: traguardo })}
      />
      {#if settimana.length > 0}<PuntiniSettimana giorni={settimana} />{/if}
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
</style>
