<!-- Anteprima quadrata della foto: si trascina per centrarla e si ingrandisce col cursore. -->
<script lang="ts">
  import { testi } from '../../../i18n/it';
  import {
    ZOOM_MASSIMO,
    conZoom,
    trascinato,
    zoomDi,
    type Ritaglio,
  } from '../../../domain/ritaglio';
  import { disegna } from './immagine';

  interface Props {
    immagine: ImageBitmap;
    ritaglio: Ritaglio;
    oncambia: (r: Ritaglio) => void;
  }

  let { immagine, ritaglio, oncambia }: Props = $props();
  let canvas = $state<HTMLCanvasElement | undefined>(undefined);
  let ultimo: { x: number; y: number } | undefined;

  const L = $derived(immagine.width);
  const A = $derived(immagine.height);
  const zoom = $derived(zoomDi(ritaglio, L, A));

  $effect(() => {
    if (canvas) disegna(canvas, immagine, ritaglio, 600);
  });

  function giu(e: PointerEvent): void {
    canvas?.setPointerCapture(e.pointerId);
    ultimo = { x: e.clientX, y: e.clientY };
  }

  function muovi(e: PointerEvent): void {
    if (!ultimo || !canvas) return;
    const latoAnteprima = canvas.getBoundingClientRect().width;
    oncambia(trascinato(ritaglio, L, A, e.clientX - ultimo.x, e.clientY - ultimo.y, latoAnteprima));
    ultimo = { x: e.clientX, y: e.clientY };
  }

  function su(): void {
    ultimo = undefined;
  }
</script>

<div class="ritaglio">
  <canvas
    bind:this={canvas}
    aria-label={testi.caregiver.editor.spostaFoto}
    onpointerdown={giu}
    onpointermove={muovi}
    onpointerup={su}
    onpointercancel={su}
  ></canvas>
  <label class="zoom">
    <span class="nota">{testi.caregiver.editor.zoom}</span>
    <input
      type="range"
      min="1"
      max={ZOOM_MASSIMO}
      step="0.05"
      value={zoom}
      oninput={(e) => oncambia(conZoom(ritaglio, L, A, Number(e.currentTarget.value)))}
    />
  </label>
  <p class="nota">{testi.caregiver.editor.spostaFoto}</p>
</div>

<style>
  .ritaglio {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  canvas {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 16px;
    touch-action: none;
    cursor: grab;
    background: var(--colore-traccia);
  }

  .zoom {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .zoom input {
    flex: 1;
    min-height: 48px;
  }

  p {
    margin: 0;
    font-size: 16px;
  }
</style>
