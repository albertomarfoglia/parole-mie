<!--
  Video di «Azioni» (EX-AZI, decisione I2): muto, parte da solo e si ripete due volte, poi
  resta fermo sull'ultimo fotogramma con «Rivedi». Nessun controllo del lettore, nessun timer.
-->
<script lang="ts">
  import Play from '@lucide/svelte/icons/play';
  import { getDb } from '../../data/db';
  import { leggiMedia } from '../../data/repository/media';
  import { testi } from '../../i18n/it';

  interface Props {
    /** Id del media video. */
    sorgente: string;
    /** Quante volte si vede di seguito, all'inizio e a ogni «Rivedi». */
    ripetizioni?: number;
  }

  let { sorgente, ripetizioni = 2 }: Props = $props();
  const t = testi.esercizi;

  let url = $state<string | undefined>(undefined);
  let elemento = $state<HTMLVideoElement | undefined>(undefined);
  let visti = $state(0);
  const fermo = $derived(visti >= ripetizioni);

  $effect(() => {
    let annullato = false;
    let creato: string | undefined;
    const id = sorgente;
    void (async () => {
      const blob = (await leggiMedia(getDb(), id))?.blob;
      if (annullato || !blob) return;
      creato = URL.createObjectURL(blob);
      url = creato;
    })();
    return () => {
      annullato = true;
      if (creato) URL.revokeObjectURL(creato);
      url = undefined;
    };
  });

  function finito(): void {
    visti++;
    if (!fermo) void elemento?.play().catch(() => {});
  }

  function rivedi(): void {
    visti = 0;
    if (!elemento) return;
    elemento.currentTime = 0;
    void elemento.play().catch(() => {});
  }
</script>

<div class="video-azione" data-testid="video-azione" data-visti={visti}>
  {#if url}
    <video
      bind:this={elemento}
      src={url}
      muted
      autoplay
      playsinline
      disablepictureinpicture
      aria-label={t.videoAzione}
      onended={finito}
    ></video>
  {:else}
    <span class="vuoto" role="img" aria-label={t.videoAzione}></span>
  {/if}
  <!-- Lo spazio di «Rivedi» resta riservato: quando compare, il video non si sposta. -->
  <div class="posto-rivedi">
    {#if fermo}
      <button type="button" class="rivedi" onclick={rivedi}>
        <Play size={40} strokeWidth={2.5} aria-hidden="true" />
        <span>{t.rivedi}</span>
      </button>
    {/if}
  </div>
</div>

<style>
  .video-azione {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  video,
  .vuoto {
    display: block;
    flex: 1;
    width: 100%;
    min-height: 0;
    border-radius: var(--misura-raggio-piccolo);
    object-fit: contain;
  }

  .vuoto {
    background: var(--colore-traccia);
  }

  .posto-rivedi {
    flex: none;
    height: 88px;
  }

  .rivedi {
    height: 88px;
    padding: 0 32px;
    border: none;
    border-radius: 44px;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    font: inherit;
    font-size: 32px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 16px;
    cursor: pointer;
  }
</style>
