<!--
  Pulsante grande per la paziente.
  A11Y-1: icona + al massimo 1–2 parole (+ audio).  A11Y-2: almeno 72 × 72 px.
  A11Y-5: risponde solo al tocco singolo; niente pressione prolungata, doppio tocco o trascinamento.
-->
<script lang="ts">
  import type { LucideIcon } from '@lucide/svelte';
  import { riproduci } from '../../audio/riproduttore';

  export type Variante = 'primario' | 'secondario' | 'aiuto' | 'ascolto' | 'cognitivo';

  interface Props {
    /** Testo visibile: 1–2 parole (A11Y-1). */
    etichetta: string;
    /** Nome letto dagli screen reader, se diverso dall'etichetta. */
    descrizione?: string;
    icona?: LucideIcon;
    variante?: Variante;
    /** Icona sopra il testo invece che a sinistra (come "Detta!" nel mockup 02). */
    verticale?: boolean;
    /**
     * URL dell'etichetta parlata, che suona al tocco. Decisione E3: si passa solo ai pulsanti
     * il cui risultato non ha già un suono proprio (Pausa, Riprendi, Casa, Avanti, Allenati).
     */
    audio?: string;
    disabilitato?: boolean;
    onclick?: () => void;
  }

  let {
    etichetta,
    descrizione,
    icona: Icona,
    variante = 'primario',
    verticale = false,
    audio,
    disabilitato = false,
    onclick,
  }: Props = $props();

  function tocco(): void {
    // Se l'audio non è disponibile l'azione parte comunque: testo e icona restano.
    if (audio) void riproduci(audio);
    onclick?.();
  }
</script>

<button
  type="button"
  class={['big-button', variante, { verticale }]}
  aria-label={descrizione ?? etichetta}
  disabled={disabilitato}
  onclick={tocco}
  oncontextmenu={(e) => e.preventDefault()}
>
  {#if Icona}
    <span class="icona" aria-hidden="true"><Icona size={48} strokeWidth={2.5} /></span>
  {/if}
  <span class="etichetta">{etichetta}</span>
</button>

<style>
  .big-button {
    min-width: var(--misura-bersaglio-min);
    min-height: var(--misura-bersaglio-min);
    padding: 16px 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    border-radius: var(--misura-raggio);
    border: 3px solid transparent;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    cursor: pointer;
    transition:
      transform 120ms ease-out,
      box-shadow 120ms ease-out;
  }

  .big-button:active:not(:disabled) {
    transform: scale(0.97);
  }

  .big-button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .verticale {
    flex-direction: column;
    gap: 12px;
  }

  .icona {
    display: inline-flex;
    flex: none;
  }

  .primario {
    background: var(--colore-primario);
    color: var(--colore-su-colore);
  }

  .secondario {
    background: var(--colore-superficie);
    border-color: var(--colore-bordo);
    color: var(--colore-testo);
  }

  /* Arancio solo con testo scuro (D1). */
  .aiuto {
    background: var(--colore-aiuto);
    color: var(--colore-testo);
  }

  .ascolto {
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
  }

  .cognitivo {
    background: var(--colore-cognitivo);
    color: var(--colore-su-colore);
  }
</style>
