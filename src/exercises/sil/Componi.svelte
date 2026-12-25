<!--
  «Componi» (EX-SIL, SYL-2): la paziente tocca le sillabe nell'ordine giusto, sentendole.
  Senza errori (decisione H3): una tessera sbagliata non si muove e quella giusta si illumina,
  e conta come aiuto. A parola composta si sente la parola intera e si va avanti (FB-1).
  Ogni tessera posata fa sentire la sua sillaba, se il caregiver l'ha registrata (la prima è
  quella dell'aiuto di «Dillo tu», decisione J7); senza registrazione si posa in silenzio.
  L'ultima fa sentire la parola intera.
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    esitoComponi,
    inizioComponi,
    passoComponi,
    type StatoComponi,
  } from '../../domain/esercizi/componi';
  import { audioDellaSillaba } from '../../domain/sillabeAudio';
  import type { Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    parola: Word;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { parola, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  // Le props non cambiano durante l'esercizio: la sessione rimonta il componente a ogni passo.
  // svelte-ignore state_referenced_locally
  let stato = $state<StatoComponi>(inizioComponi(parola.syllables));
  let chiuso = false;

  function ascolta(): void {
    void riproduciMedia(parola.audioWordId);
  }

  function tocca(i: number): void {
    if (stato.finito) return;
    const prima = stato.messe;
    stato = passoComponi(stato, parola.syllables, i);
    if (stato.messe === prima) return;
    if (!stato.finito) {
      void riproduciMedia(audioDellaSillaba(parola, prima));
      return;
    }
    const esito = esitoComponi(stato);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    void (async () => {
      const finita = await riproduciMedia(parola.audioWordId);
      if (finita && !chiuso && esito.hintsUsed === 0) await diciComplimento(contesto);
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    ascolta();
    return () => {
      chiuso = true;
    };
  });
</script>

<div class="componi">
  <div class="lato">
    <div class="foto">
      <ImmagineMedia sorgente={parola.imageId} alt="" />
      {#if parola.kind === 'verb'}<SegnoAzione />{/if}
    </div>
    <button type="button" class="ascolto" onclick={ascolta}>
      <span class="cerchio" aria-hidden="true"><Volume2 size={56} strokeWidth={2.5} /></span>
      <span class="etichetta">{t.ascolta}</span>
    </button>
  </div>

  <div class="lavoro">
    <ol class="caselle" aria-label={t.parolaDaComporre}>
      {#each parola.syllables as sillaba, i (i)}
        <li class={['casella', { piena: i < stato.messe }]} lang="it">
          {i < stato.messe ? sillaba : ''}
        </li>
      {/each}
    </ol>

    {#if stato.finito}
      <p class="parola" lang="it">{`${t.si} ${parola.text}`}</p>
      <div class="avanti">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {:else}
      <div class="tessere">
        {#each stato.tessere as tessera, i (i)}
          <button
            type="button"
            class={['tessera', { suggerita: stato.suggerita === i }]}
            lang="it"
            aria-label={fmt(t.sillaba, { s: tessera.sillaba })}
            disabled={tessera.usata}
            onclick={() => tocca(i)}
          >
            {tessera.usata ? '' : tessera.sillaba}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .componi {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(240px, 0.6fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .lato {
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  .foto {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 20px;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .ascolto {
    min-height: var(--misura-bersaglio-min);
    border: none;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20px;
    padding: 12px;
    cursor: pointer;
    color: var(--colore-testo);
  }

  .cerchio {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .etichetta {
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  .lavoro {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 48px;
    min-height: 0;
  }

  .caselle,
  .tessere {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--misura-spazio-min);
  }

  .casella,
  .tessera {
    min-width: 140px;
    min-height: 112px;
    padding: 0 20px;
    box-sizing: border-box;
    border-radius: var(--misura-raggio-piccolo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: inherit;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
  }

  .casella {
    border: 4px dashed var(--colore-bordo);
    color: var(--colore-primario-inchiostro);
  }

  .casella.piena {
    border: 4px solid var(--colore-primario);
    background: var(--colore-primario-tinta);
  }

  .tessera {
    border: 4px solid var(--colore-bordo);
    background: var(--colore-superficie);
    color: var(--colore-testo);
    cursor: pointer;
  }

  .tessera:disabled {
    border-style: dashed;
    background: transparent;
    cursor: default;
  }

  /* La tessera giusta si illumina in arancio, il colore degli aiuti. */
  .tessera.suggerita {
    border-color: var(--colore-aiuto);
    background: var(--colore-aiuto-tinta);
    animation: richiamo 900ms ease-in-out 2;
  }

  @keyframes richiamo {
    50% {
      transform: scale(1.08);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tessera.suggerita {
      animation: none;
    }
  }

  .parola {
    margin: 0;
    text-align: center;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  .avanti {
    display: flex;
    justify-content: center;
  }

  .avanti :global(.big-button) {
    min-width: 280px;
    min-height: 112px;
  }

  @media (orientation: portrait) {
    .componi {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
    }
  }
</style>
