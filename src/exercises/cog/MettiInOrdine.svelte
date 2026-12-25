<!--
  «Metti in ordine» (COG-ORD, mockup 11): i passi di un'attività quotidiana vanno messi in
  sequenza toccando ogni volta la foto che viene dopo (niente trascinamento). Il primo passo è
  già al suo posto. Ogni passo messo si fa sentire; alla fine l'app racconta tutta la sequenza.
  Senza errori (decisione H3): una foto sbagliata non si sposta e quella giusta si illumina in
  arancio; conta come aiuto. Colore del modulo cognitivo (COG-6).
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    esitoOrdine,
    inizioOrdine,
    passoOrdine,
    type StatoOrdine,
  } from '../../domain/esercizi/ordine';
  import type { Livello } from '../../domain/livelli';
  import type { Sequence } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    sequenza: Sequence;
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { sequenza, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  // La sessione rimonta il componente a ogni passo: la sequenza non cambia durante l'esercizio.
  // svelte-ignore state_referenced_locally
  let stato = $state<StatoOrdine>(inizioOrdine(sequenza.steps.length, livello));
  let chiuso = false;
  const scelte = $derived(
    stato.scelte.flatMap((i) => {
      const passo = sequenza.steps[i];
      return passo ? [[i, passo] as const] : [];
    }),
  );
  /** Ogni nuovo racconto interrompe quello di prima. */
  let racconto = 0;

  /** Racconta a voce i passi già messi, in ordine. */
  async function racconta(fino = stato.messi): Promise<boolean> {
    const mio = ++racconto;
    for (const p of sequenza.steps.slice(0, fino)) {
      if (chiuso || mio !== racconto) return false;
      if (!(await riproduciMedia(p.audioId))) return false;
    }
    return !chiuso && mio === racconto;
  }

  function tocca(indice: number): void {
    const prima = stato.messi;
    stato = passoOrdine(stato, indice);
    if (stato.messi === prima) return;
    if (!stato.finito) {
      racconto++;
      void riproduciMedia(sequenza.steps[indice]?.audioId);
      return;
    }
    const esito = esitoOrdine(stato);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    void (async () => {
      if ((await racconta(sequenza.steps.length)) && esito.hintsUsed === 0) {
        await diciComplimento(contesto);
      }
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    void riproduciMedia(sequenza.steps[0]?.audioId);
    return () => {
      chiuso = true;
    };
  });
</script>

<div class="ordine" data-testid="ordine" data-fase={stato.finito ? 'fine' : 'scegli'}>
  <div class="intestazione">
    <h2 class="titolo">{sequenza.title}</h2>
    <button
      type="button"
      class="ascolto"
      aria-label={t.ascolta}
      onclick={() => void racconta(stato.finito ? sequenza.steps.length : stato.messi)}
    >
      <Volume2 size={40} strokeWidth={2.5} aria-hidden="true" />
    </button>
  </div>

  <ol class="caselle" aria-label={t.sequenzaInOrdine}>
    {#each sequenza.steps as passo, i (i)}
      <li
        class={[
          'casella',
          { messa: i < stato.messi, prossima: !stato.finito && i === stato.messi },
        ]}
      >
        <span class="numero">{i + 1}</span>
        {#if i < stato.messi}
          <ImmagineMedia sorgente={passo.imageId} alt="" />
          <span class="etichetta" lang="it">{passo.label}</span>
        {:else if i === stato.messi}
          <span class="domanda" aria-hidden="true">?</span>
        {/if}
      </li>
    {/each}
  </ol>

  {#if stato.finito}
    <div class="avanti">
      <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
    </div>
  {:else}
    <div class="scelte">
      {#each scelte as [indice, passo] (indice)}
        <button
          type="button"
          class={['scelta', { suggerita: stato.suggerito === indice }]}
          lang="it"
          onclick={() => tocca(indice)}
        >
          <ImmagineMedia sorgente={passo.imageId} alt="" />
          <span class="etichetta">{passo.label}</span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<p class="nascosto" aria-live="polite">
  {stato.finito ? '' : fmt(t.passoDi, { n: stato.messi + 1, totale: sequenza.steps.length })}
</p>

<style>
  .ordine {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-height: 0;
  }

  .intestazione {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
  }

  .titolo {
    margin: 0;
    font-size: 40px;
    color: var(--colore-cognitivo-inchiostro);
  }

  .ascolto {
    flex: none;
    width: var(--misura-bersaglio-min);
    height: var(--misura-bersaglio-min);
    border: none;
    border-radius: 50%;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .caselle {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 16px;
    list-style: none;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .casella {
    position: relative;
    border: 3px dashed var(--colore-bordo);
    border-radius: var(--misura-raggio-piccolo);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 40px 8px 12px;
    min-height: 0;
    overflow: hidden;
  }

  .casella.messa {
    border: 3px solid var(--colore-cognitivo);
    background: var(--colore-cognitivo-tinta);
  }

  .casella.prossima {
    border-color: var(--colore-cognitivo);
  }

  .casella :global(img),
  .scelta :global(img) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .numero {
    position: absolute;
    top: 8px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-cognitivo-inchiostro);
  }

  .domanda {
    font-size: 64px;
    font-weight: 700;
    color: var(--colore-cognitivo);
  }

  .etichetta {
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    text-align: center;
    color: var(--colore-testo);
  }

  .scelte {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: var(--misura-spazio-min);
  }

  .scelta {
    border: 4px solid var(--colore-bordo);
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-height: var(--misura-bersaglio-min);
    font-family: inherit;
    cursor: pointer;
    overflow: hidden;
  }

  /* La foto giusta si illumina in arancio, il colore degli aiuti (H3). */
  .scelta.suggerita {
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
    .scelta.suggerita {
      animation: none;
    }
  }

  .avanti {
    display: flex;
    justify-content: center;
  }

  .avanti :global(.big-button) {
    min-width: 280px;
    min-height: 112px;
  }

  .nascosto {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  @media (orientation: portrait) {
    /* In verticale le caselle sono strette: basta un terzo dell'altezza. */
    .caselle {
      flex: 0 0 34%;
    }

    .scelte {
      grid-auto-flow: row;
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: minmax(0, 1fr);
    }
  }
</style>
