<!--
  «Dillo tu» (EX-NOM, mockup 02): foto a tutto schermo, aiuti graduati (NAME-2),
  autovalutazione «Detta!» / «Ancora» (NAME-3). Nessun timer (A11Y-6).
  «Detta!» è l'unica azione principale (A11Y-5, decisione E7); gli altri pulsanti hanno il bordo.
  Con `video` è «Azioni» (EX-AZI, decisione I2): al posto della foto un video muto, stessi aiuti.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { suonoMorbido } from '../../audio/suoni';
  import { riproduciMedia } from '../../audio/voci';
  import {
    aiutiVisibili,
    inizioDilloTu,
    passoDilloTu,
    puoiChiedereAiuto,
    sillabaIniziale,
    type AzioneDilloTu,
    type EsitoDilloTu,
  } from '../../domain/esercizi/dilloTu';
  import type { HintMode, Word } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import VideoAzione from '../azi/VideoAzione.svelte';

  interface Props {
    parola: Word;
    modalita: HintMode;
    aiutiAttivi: boolean;
    suoni: boolean;
    onesito: (esito: EsitoDilloTu) => void;
    /** Id del video dell'azione (EX-AZI): se c'è, si mostra al posto della foto. */
    video?: string | undefined;
  }

  let { parola, modalita, aiutiAttivi, suoni, onesito, video = undefined }: Props = $props();
  const t = testi.esercizi;

  // La parola e la modalità restano fisse per tutta la vita del componente ({#key} nel genitore).
  // svelte-ignore state_referenced_locally
  let stato = $state(inizioDilloTu(modalita));
  let scintilla = $state(0);
  const visibili = $derived(aiutiVisibili(stato.aiuti));

  function suonaAiuto(): void {
    if (visibili.modello) void riproduciMedia(parola.audioWordId);
    else if (visibili.sillaba) void riproduciMedia(parola.audioFirstSyllableId);
  }

  function azione(a: AzioneDilloTu): void {
    const prima = stato.aiuti;
    stato = passoDilloTu(stato, a, aiutiAttivi);
    if (stato.esito) {
      onesito(stato.esito);
      return;
    }
    if (a === 'detta') {
      // «Facile»: passo riuscito, si toglie un aiuto (FB-2). Feedback piccolo (FB-3).
      scintilla++;
      if (suoni) suonoMorbido();
    }
    // Il nuovo aiuto si fa sentire, tranne la sola parola scritta (aiuto 2).
    if (stato.aiuti !== prima && stato.aiuti !== 2) suonaAiuto();
  }

  onMount(() => {
    if (stato.aiuti > 0) suonaAiuto();
  });
</script>

<div class="dillo-tu">
  <div class="foto">
    {#if video}
      <VideoAzione sorgente={video} />
    {:else}
      <ImmagineMedia sorgente={parola.imageId} alt={t.fotoDaNominare} />
    {/if}
  </div>

  <div class="lato">
    {#if stato.aiuti > 0}
      <div class="carta-aiuto" data-testid="aiuto-visibile" data-aiuti={stato.aiuti}>
        <span class="tacche" aria-hidden="true">
          {#each [1, 2, 3] as n (n)}
            <span class={['tacca', { piena: n <= stato.aiuti }]}></span>
          {/each}
        </span>
        <div class="riga-aiuto">
          <span class="testo-aiuto" lang="it">
            {visibili.parolaScritta ? parola.text.toLocaleUpperCase('it') : sillabaIniziale(parola)}
          </span>
          {#if (visibili.modello && parola.audioWordId) || (!visibili.modello && parola.audioFirstSyllableId)}
            <button
              type="button"
              class="altoparlante"
              aria-label={visibili.modello ? t.ascoltaParola : t.ascoltaSillaba}
              onclick={suonaAiuto}
            >
              <Volume2 size={44} strokeWidth={2.5} aria-hidden="true" />
            </button>
          {/if}
        </div>
      </div>
    {/if}

    {#if puoiChiedereAiuto(stato, aiutiAttivi)}
      <div class="pulsante-aiuto">
        <BigButton
          etichetta={stato.aiuti === 0 ? t.aiuto : t.altroAiuto}
          icona={Lightbulb}
          variante="secondario"
          onclick={() => azione('aiuto')}
        />
      </div>
    {/if}

    <div class="esito">
      {#key scintilla}
        <div class={['detta', { scintilla: scintilla > 0 }]}>
          <BigButton etichetta={t.detta} icona={Check} verticale onclick={() => azione('detta')} />
        </div>
      {/key}
      <BigButton
        etichetta={t.ancora}
        icona={RotateCcw}
        variante="secondario"
        verticale
        onclick={() => azione('ancora')}
      />
    </div>
  </div>
</div>

<style>
  .dillo-tu {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 32px;
    min-height: 0;
  }

  .foto {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    max-height: 100%;
    width: auto;
    max-width: 100%;
    border-radius: var(--misura-raggio-piccolo);
  }

  .lato {
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  .carta-aiuto {
    background: var(--colore-aiuto-tinta);
    border: 3px solid var(--colore-aiuto);
    border-radius: var(--misura-raggio);
    padding: 20px 28px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tacche {
    display: flex;
    gap: 8px;
  }

  .tacca {
    width: 32px;
    height: 8px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--colore-aiuto) 35%, transparent);
  }

  .tacca.piena {
    background: var(--colore-aiuto);
  }

  .riga-aiuto {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }

  .testo-aiuto {
    font-size: 64px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--colore-testo);
    overflow-wrap: anywhere;
  }

  .altoparlante {
    flex: none;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    border: none;
    background: var(--colore-aiuto);
    color: var(--colore-testo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .pulsante-aiuto :global(.big-button) {
    width: 100%;
  }

  .pulsante-aiuto :global(.icona) {
    color: var(--colore-aiuto-icona);
  }

  .esito {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--misura-spazio-min);
    min-height: 200px;
  }

  .esito :global(.big-button),
  .detta {
    width: 100%;
    height: 100%;
  }

  .scintilla :global(.big-button) {
    animation: scintilla 600ms ease-out;
  }

  @keyframes scintilla {
    0% {
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--colore-aiuto) 80%, transparent);
    }

    100% {
      box-shadow: 0 0 0 28px transparent;
    }
  }

  @media (orientation: portrait) {
    .dillo-tu {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
    }

    .esito {
      min-height: 180px;
    }
  }
</style>
