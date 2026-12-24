<!--
  «Chi fa cosa» (EX-FRA, VNeST, decisione I3): al centro l'azione; la paziente sceglie chi la
  fa e su che cosa tra 2 o 3 foto, poi ascolta la frase intera e prova a dirla.
  Senza errori (H3): una foto sbagliata non viene accettata, quella giusta si illumina in
  arancio e conta come aiuto. Dopo «Detta!» o «Ancora» la frase giusta si vede e si sente (FB-1).
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    diciFrase,
    INIZIO_FRASE,
    preparaFrase,
    scegliInFrase,
    type StatoFrase,
  } from '../../domain/esercizi/frase';
  import type { Livello } from '../../domain/livelli';
  import type { Sentence, Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    frase: Sentence;
    /** Parole attive con foto: da qui vengono le alternative. */
    parole: readonly Word[];
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { frase, parole, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  // La sessione rimonta il componente a ogni passo: le props non cambiano durante l'esercizio.
  // svelte-ignore state_referenced_locally
  const scelte = preparaFrase(frase, parole, livello);
  // svelte-ignore state_referenced_locally
  const perId = new Map(parole.map((w) => [w.id, w]));
  // svelte-ignore state_referenced_locally
  const verbo = perId.get(frase.verbId);
  let stato = $state<StatoFrase>(INIZIO_FRASE);
  let chiuso = false;

  const chi = $derived(stato.fase === 'chi' ? undefined : perId.get(frase.agentId));
  const cosa = $derived(
    stato.fase === 'chi' || stato.fase === 'cosa' ? undefined : perId.get(frase.objectId),
  );
  const opzioni = $derived(stato.fase === 'chi' ? scelte.chi : scelte.cosa);

  function senti(id: string | undefined): void {
    void riproduciMedia(id);
  }

  function tocca(w: Word): void {
    const prima = stato.fase;
    stato = scegliInFrase(stato, frase, w.id);
    if (stato.fase === prima) return;
    if (stato.fase === 'dilla') senti(frase.audioId);
    else senti(w.audioWordId);
  }

  function dici(detta: boolean): void {
    stato = diciFrase(stato, detta);
    const esito = stato.esito;
    if (!esito) return;
    onesito(esito);
    if (!detta) {
      senti(frase.audioId);
      return;
    }
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    void (async () => {
      const finita = await riproduciMedia(frase.audioId);
      if (finita && !chiuso && esito.hintsUsed === 0) await diciComplimento(contesto);
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    senti(verbo?.audioWordId);
    return () => {
      chiuso = true;
    };
  });
</script>

{#snippet casella(parola: Word | undefined, attiva: boolean, centro = false)}
  <li class={['casella', { attiva, piena: parola !== undefined, centro }]}>
    {#if parola}
      <ImmagineMedia sorgente={parola.imageId} alt="" />
      {#if parola.kind === 'verb'}<SegnoAzione />{/if}
      <span class="etichetta" lang="it">{parola.text}</span>
    {:else}
      <span class="domanda" aria-hidden="true">?</span>
    {/if}
  </li>
{/snippet}

<div class="chi-fa-cosa">
  <ol class="striscia" aria-label={t.fraseDaComporre}>
    {@render casella(chi, stato.fase === 'chi')}
    {@render casella(verbo, false, true)}
    {@render casella(cosa, stato.fase === 'cosa')}
  </ol>

  {#if stato.fase === 'chi' || stato.fase === 'cosa'}
    <div class="scelte">
      {#each opzioni as w, i (w.id)}
        <button
          type="button"
          class={['scelta', { suggerita: stato.suggerita === w.id }]}
          aria-label={fmt(t.foto, { n: i + 1 })}
          data-parola={w.id}
          onclick={() => tocca(w)}
        >
          <ImmagineMedia sorgente={w.imageId} alt="" />
        </button>
      {/each}
    </div>
  {:else}
    <div class="frase">
      <p class="testo" lang="it" data-testid="frase-giusta">{frase.text}</p>
      {#if frase.audioId}
        <button
          type="button"
          class="altoparlante"
          aria-label={t.ascoltaFrase}
          onclick={() => senti(frase.audioId)}
        >
          <Volume2 size={48} strokeWidth={2.5} aria-hidden="true" />
        </button>
      {/if}
    </div>
    {#if stato.fase === 'dilla'}
      <div class="esito">
        <BigButton etichetta={t.detta} icona={Check} onclick={() => dici(true)} />
        <BigButton
          etichetta={t.ancora}
          icona={RotateCcw}
          variante="secondario"
          onclick={() => dici(false)}
        />
      </div>
    {:else}
      <div class="avanti">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {/if}
  {/if}
</div>

<style>
  .chi-fa-cosa {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  .striscia {
    flex: 1.1;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--misura-spazio-min);
  }

  .casella {
    position: relative;
    border: 4px dashed var(--colore-bordo);
    border-radius: var(--misura-raggio);
    background: transparent;
    padding: 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 0;
    overflow: hidden;
  }

  .casella.piena {
    border-style: solid;
    border-color: var(--colore-primario);
    background: var(--colore-superficie);
  }

  .casella.centro {
    border-color: var(--colore-testo);
  }

  .casella.attiva {
    border-color: var(--colore-primario);
    background: var(--colore-primario-tinta);
  }

  .casella :global(img),
  .scelta :global(img),
  .casella :global(.vuota),
  .scelta :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .domanda {
    font-size: 96px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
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
    min-height: var(--misura-bersaglio-min);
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

  .frase {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
  }

  .testo {
    margin: 0;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
    text-align: center;
  }

  .altoparlante {
    flex: none;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    border: none;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .esito {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--misura-spazio-min);
  }

  .esito :global(.big-button),
  .avanti :global(.big-button) {
    min-height: 112px;
  }

  .avanti {
    display: flex;
    justify-content: center;
  }

  .avanti :global(.big-button) {
    min-width: 280px;
  }
</style>
