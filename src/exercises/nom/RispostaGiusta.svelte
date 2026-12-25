<!--
  Risposta giusta dopo ogni tentativo (FB-1, mockup 03): foto, parola grande, sillabe,
  e la parola si fa sentire. Con «Detta!» c'è la festa (FB-3); con «Ancora»
  «Ci riproviamo insieme» (E5). Nessun segno di errore.
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Heart from '@lucide/svelte/icons/heart';
  import Star from '@lucide/svelte/icons/star';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoDilloTu } from '../../domain/esercizi/dilloTu';
  import type { LivelloFeedback } from '../../domain/feedback';
  import { formattaSillabe } from '../../domain/sillabe';
  import type { Word } from '../../domain/types';
  import { fmt, perGenere, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    parola: Word;
    esito: EsitoDilloTu;
    livello: LivelloFeedback;
    /** Giorni diversi in cui l'ha detta senza aiuto (PROG-2). */
    giorniSenzaAiuto: number;
    contesto: ContestoFesta;
    onavanti: () => void;
  }

  let { parola, esito, livello, giorniSenzaAiuto, contesto, onavanti }: Props = $props();
  const t = testi.esercizi;
  const detta = $derived(esito.result === 'said');
  let chiuso = false;

  onMount(() => {
    if (detta) avviaFesta(livello, contesto);
    else avviaFesta('piccolo', contesto);
    void (async () => {
      // Se la paziente tocca «Ascolta» mentre la parola suona, la sequenza si ferma.
      if (!(await riproduciMedia(parola.audioWordId)) || chiuso) return;
      if (!detta) await diciEtichetta('riproviamo');
      else if (livello !== 'piccolo') await diciComplimento(contesto);
    })();
    return () => {
      chiuso = true;
    };
  });

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }
</script>

<div class="risposta" data-testid="risposta-giusta" data-esito={esito.result}>
  <div class="carta">
    <div class="foto">
      <ImmagineMedia sorgente={parola.imageId} alt={parola.text} />
      {#if parola.kind === 'verb'}<SegnoAzione />{/if}
    </div>
    <p class="parola" lang="it">{parola.text.toLocaleUpperCase('it')}</p>
    {#if parola.syllables.length > 1}
      <p class="sillabe" lang="it">{formattaSillabe(parola.syllables)}</p>
    {/if}
  </div>

  <div class="lato">
    <div class="pannello">
      {#if detta}
        <span class={['stella', { grande: livello === 'grande' }]} aria-hidden="true">
          <Star size={livello === 'grande' ? 120 : 88} fill="currentColor" strokeWidth={0} />
        </span>
        <p class="titolo">
          {livello === 'grande'
            ? t.conquistata
            : perGenere(testi.paziente.brava, contesto.patientGender)}
        </p>
        {#if esito.hintsUsed === 0 && livello !== 'grande'}
          <p class="nota">{fmt(t.senzaAiuti, { n: Math.min(giorniSenzaAiuto, 3) })}</p>
        {/if}
      {:else}
        <span class="cuore" aria-hidden="true"><Heart size={80} strokeWidth={2.5} /></span>
        <p class="titolo">{t.riproviamo}</p>
      {/if}
      {#if parola.audioWordId}
        <button
          type="button"
          class="ascolta"
          onclick={() => void riproduciMedia(parola.audioWordId)}
        >
          <Volume2 size={36} aria-hidden="true" />
          {t.ascolta}
        </button>
      {/if}
    </div>
    <div class="avanti">
      <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
    </div>
  </div>
</div>

<style>
  .risposta {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 40px;
    min-height: 0;
  }

  .carta {
    background: var(--colore-superficie);
    border: 4px solid var(--colore-primario);
    border-radius: var(--misura-raggio);
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 0;
  }

  .foto {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    justify-content: center;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    height: 100%;
    width: auto;
    max-width: 100%;
    border-radius: var(--misura-raggio-piccolo);
  }

  .parola {
    margin: 0;
    font-size: 72px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.1;
    text-align: center;
    overflow-wrap: anywhere;
  }

  .sillabe {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-testo-secondario);
  }

  .lato {
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
  }

  .pannello {
    flex: 1;
    background: var(--colore-primario-tinta);
    border-radius: var(--misura-raggio);
    padding: 32px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    text-align: center;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  .stella.grande {
    animation: pulsa 900ms ease-in-out 2;
  }

  @keyframes pulsa {
    50% {
      transform: scale(1.15);
    }
  }

  .cuore {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .titolo {
    margin: 0;
    font-size: 56px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
    line-height: 1.15;
  }

  .nota {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-primario-inchiostro);
  }

  .ascolta {
    min-height: var(--misura-bersaglio-min);
    padding: 12px 32px;
    display: inline-flex;
    align-items: center;
    gap: 16px;
    border-radius: 999px;
    border: 3px solid var(--colore-primario);
    background: var(--colore-superficie);
    color: var(--colore-primario-inchiostro);
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    cursor: pointer;
  }

  .avanti :global(.big-button) {
    width: 100%;
    min-height: 120px;
  }

  @media (orientation: portrait) {
    .risposta {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
    }
  }

  /* Smartphone (A11Y-9, decisione L1): la parola resta di almeno 48 px e sta nella carta. */
  @media (max-width: 599px) {
    .risposta {
      gap: 16px;
    }

    .carta {
      padding: 12px 16px;
      border-width: 3px;
    }

    .parola {
      font-size: 48px;
      letter-spacing: 0.04em;
    }

    .lato {
      gap: 16px;
    }

    .pannello {
      flex: none;
      padding: 12px 16px;
      gap: 8px;
    }

    .stella :global(svg),
    .cuore :global(svg) {
      width: 48px;
      height: 48px;
    }

    .titolo {
      font-size: 40px;
    }

    .ascolta {
      padding: 8px 24px;
    }

    .avanti :global(.big-button) {
      min-height: 88px;
    }
  }
</style>
