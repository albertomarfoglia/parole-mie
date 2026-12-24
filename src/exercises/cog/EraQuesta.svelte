<!--
  «Era questa?» (COG-NBK, decisione I6): una foto alla volta; la paziente dice se è uguale a
  quella di prima (al livello 3, a quella di due foto fa). Va al suo ritmo, con «Uguale» e
  «Diversa»: nessun tempo da rispettare. Senza errori (H3): la risposta sbagliata non viene
  accettata, quella giusta si illumina in arancio e conta come aiuto. Colore del modulo
  cognitivo (COG-6).
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Equal from '@lucide/svelte/icons/equal';
  import EqualNot from '@lucide/svelte/icons/equal-not';
  import Eye from '@lucide/svelte/icons/eye';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { suonoMorbido } from '../../audio/suoni';
  import {
    esitoConfronto,
    inizioConfronto,
    preparaConfronto,
    rispondi,
    type StatoConfronto,
  } from '../../domain/esercizi/eraQuesta';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import type { Livello } from '../../domain/livelli';
  import { perGenere, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    /** Foto tra cui scegliere (id dei media). */
    foto: string[];
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { foto, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  /** Un attimo di vuoto tra una foto e l'altra: anche una foto uguale «cambia» (I6). */
  const CAMBIO_MS = 300;

  // La sessione rimonta il componente a ogni giro: le props non cambiano durante l'esercizio.
  // svelte-ignore state_referenced_locally
  const serie = preparaConfronto(foto, livello);
  let stato = $state<StatoConfronto>(inizioConfronto(serie));
  /** Indice della foto mostrata: le prime `distanza` foto si guardano soltanto. */
  let mostrata = $state(0);
  let cambio = $state(false);
  let attesa: ReturnType<typeof setTimeout> | undefined;

  const daGuardare = $derived(mostrata < serie.distanza);
  const domanda = serie.distanza === 2 ? t.eraDueFa : t.eraQuesta;

  function mostra(i: number): void {
    cambio = true;
    attesa = setTimeout(() => {
      mostrata = i;
      cambio = false;
    }, CAMBIO_MS);
  }

  function guardata(): void {
    mostra(mostrata + 1);
  }

  function risposta(r: 'uguale' | 'diversa'): void {
    if (cambio || stato.finito) return;
    const prima = stato.indice;
    stato = rispondi(stato, serie, r);
    if (stato.indice === prima) return;
    if (contesto.soundsOn && !stato.suggerita) suonoMorbido();
    if (!stato.finito) {
      mostra(stato.indice);
      return;
    }
    const esito = esitoConfronto(stato);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    if (esito.hintsUsed === 0) void diciComplimento(contesto);
  }

  function avanti(): void {
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => () => clearTimeout(attesa));
</script>

<div
  class="era-questa"
  data-testid="era-questa"
  data-fase={stato.finito ? 'fine' : daGuardare ? 'guarda' : 'domanda'}
>
  <div class="foto" data-foto={cambio ? '' : serie.foto[mostrata]}>
    {#if !cambio && !stato.finito}
      <ImmagineMedia sorgente={serie.foto[mostrata]} alt={t.fotoAttuale} />
    {/if}
  </div>

  <div class="lato">
    {#if stato.finito}
      <p class="titolo">{perGenere(testi.paziente.brava, contesto.patientGender)}</p>
      <div class="grande">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {:else if daGuardare}
      <p class="titolo"><Eye size={44} aria-hidden="true" />{t.guardaBene}</p>
      <div class="grande">
        <BigButton
          etichetta={t.avanti}
          icona={ArrowRight}
          variante="cognitivo"
          onclick={guardata}
        />
      </div>
    {:else}
      <p class="titolo">{domanda}</p>
      <div class="risposte">
        <div class={['risposta', { suggerita: stato.suggerita === 'uguale' }]}>
          <BigButton
            etichetta={t.uguale}
            icona={Equal}
            variante="secondario"
            verticale
            onclick={() => risposta('uguale')}
          />
        </div>
        <div class={['risposta', { suggerita: stato.suggerita === 'diversa' }]}>
          <BigButton
            etichetta={t.diversa}
            icona={EqualNot}
            variante="secondario"
            verticale
            onclick={() => risposta('diversa')}
          />
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .era-questa {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 32px;
    min-height: 0;
  }

  .foto {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    border: 4px solid var(--colore-cognitivo);
    padding: 24px;
    display: flex;
    min-height: 0;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .lato {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
    min-height: 0;
  }

  .titolo {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 40px;
    font-weight: 700;
    color: var(--colore-cognitivo-inchiostro);
    text-align: center;
  }

  .grande :global(.big-button) {
    min-width: 280px;
    min-height: 112px;
  }

  .risposte {
    width: 100%;
    flex: 1;
    max-height: 320px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--misura-spazio-min);
  }

  .risposta :global(.big-button) {
    width: 100%;
    height: 100%;
  }

  /* La risposta giusta si illumina in arancio, il colore degli aiuti (H3). */
  .risposta.suggerita :global(.big-button) {
    border-color: var(--colore-aiuto);
    background: var(--colore-aiuto-tinta);
    animation: richiamo 900ms ease-in-out 2;
  }

  @keyframes richiamo {
    50% {
      transform: scale(1.04);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .risposta.suggerita :global(.big-button) {
      animation: none;
    }
  }

  @media (orientation: portrait) {
    .era-questa {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
    }

    .risposte {
      height: 220px;
      flex: none;
    }
  }
</style>
