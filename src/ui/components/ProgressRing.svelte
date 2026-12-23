<!--
  Anello che si riempie verso un traguardo (HOME-3, mockup 01).
  Non scende mai sotto 0 né va oltre il 100%. Nessun timer: mostra solo quanto è stato fatto.
-->
<script lang="ts">
  interface Props {
    valore: number;
    massimo: number;
    /** Testo grande al centro, es. "9". */
    centro?: string;
    /** Testo piccolo sotto, es. "di 15 min". */
    sotto?: string;
    /** Descrizione completa per gli screen reader. */
    descrizione: string;
    /** Diametro in px. */
    dimensione?: number;
    colore?: 'primario' | 'aiuto' | 'ascolto' | 'cognitivo';
  }

  let {
    valore,
    massimo,
    centro,
    sotto,
    descrizione,
    dimensione = 240,
    colore = 'primario',
  }: Props = $props();

  const SPESSORE = 24;
  const raggio = $derived((dimensione - SPESSORE) / 2);
  const circonferenza = $derived(2 * Math.PI * raggio);
  const frazione = $derived(massimo > 0 ? Math.min(Math.max(valore / massimo, 0), 1) : 0);
  const ora = $derived(Math.min(Math.max(valore, 0), Math.max(massimo, 0)));
</script>

<div
  class="anello"
  role="progressbar"
  aria-label={descrizione}
  aria-valuemin={0}
  aria-valuemax={massimo}
  aria-valuenow={ora}
  style:width="{dimensione}px"
  style:height="{dimensione}px"
>
  <svg viewBox="0 0 {dimensione} {dimensione}" aria-hidden="true">
    <circle
      class="traccia"
      cx={dimensione / 2}
      cy={dimensione / 2}
      r={raggio}
      stroke-width={SPESSORE}
    />
    {#if frazione > 0}
      <circle
        class="pieno"
        style:stroke="var(--colore-{colore})"
        cx={dimensione / 2}
        cy={dimensione / 2}
        r={raggio}
        stroke-width={SPESSORE}
        stroke-dasharray={circonferenza}
        stroke-dashoffset={circonferenza * (1 - frazione)}
        transform="rotate(-90 {dimensione / 2} {dimensione / 2})"
      />
    {/if}
  </svg>
  {#if centro || sotto}
    <div class="testi" aria-hidden="true">
      {#if centro}<span class="centro">{centro}</span>{/if}
      {#if sotto}<span class="sotto">{sotto}</span>{/if}
    </div>
  {/if}
</div>

<style>
  .anello {
    position: relative;
    display: inline-block;
    flex: none;
  }

  svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  circle {
    fill: none;
  }

  .traccia {
    stroke: var(--colore-traccia);
  }

  .pieno {
    stroke-linecap: round;
    transition: stroke-dashoffset 600ms ease-out;
  }

  .testi {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .centro {
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    line-height: 1;
  }

  .sotto {
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-testo-secondario);
  }
</style>
