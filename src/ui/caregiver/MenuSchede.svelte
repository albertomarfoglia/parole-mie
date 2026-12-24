<!--
  Menu a tendina della barra del caregiver (CARE-9): raccoglie schede usate di rado, come
  «Contenuti» (Frasi, Dialoghi, Sequenze) e «Altro» (Agenda, Report, Impostazioni, Backup).
  È un pulsante che apre un elenco di pulsanti (disclosure): si chiude scegliendo una voce,
  toccando fuori o con Esc. Quando una sua scheda è aperta il pulsante appare selezionato e,
  sotto il nome del menu, mostra quella scheda. È nell'area caregiver: le regole della paziente
  sul tocco singolo non valgono qui.
-->
<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { testi } from '../../i18n/it';
  import type { Scheda } from '../percorso';

  interface Props {
    etichetta: string;
    schede: readonly Scheda[];
    attiva: Scheda;
    onscegli: (s: Scheda) => void;
  }

  let { etichetta, schede, attiva, onscegli }: Props = $props();
  let aperto = $state(false);
  let radice: HTMLDivElement | undefined = $state();
  const id = $props.id();
  const dentro = $derived(schede.includes(attiva));

  function scegli(s: Scheda): void {
    aperto = false;
    onscegli(s);
  }

  $effect(() => {
    if (!aperto) return;
    const fuori = (e: PointerEvent): void => {
      if (radice && !radice.contains(e.target as Node)) aperto = false;
    };
    const tasto = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') aperto = false;
    };
    window.addEventListener('pointerdown', fuori);
    window.addEventListener('keydown', tasto);
    return () => {
      window.removeEventListener('pointerdown', fuori);
      window.removeEventListener('keydown', tasto);
    };
  });
</script>

<div class="menu" bind:this={radice}>
  <button
    type="button"
    class={['scheda-nav', 'apri-menu', { dentro }]}
    aria-expanded={aperto}
    aria-controls={`${id}-voci`}
    onclick={() => (aperto = !aperto)}
  >
    <span class="testo">
      {etichetta}
      {#if dentro}<span class="attiva" aria-hidden="true">
          {testi.caregiver.schede[attiva]}
        </span>{/if}
    </span>
    <ChevronDown size={22} aria-hidden="true" class={aperto ? 'girata' : ''} />
  </button>
  {#if aperto}
    <ul class="voci" id={`${id}-voci`} aria-label={etichetta}>
      {#each schede as s (s)}
        <li>
          <button
            type="button"
            class="voce"
            aria-current={attiva === s ? 'page' : undefined}
            onclick={() => scegli(s)}
          >
            {testi.caregiver.schede[s]}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .menu {
    position: relative;
  }

  /* Come le altre voci della barra (AreaCaregiver). */
  .scheda-nav {
    min-height: 52px;
    padding: 0 16px 0 20px;
    font: inherit;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--colore-traccia);
    cursor: pointer;
  }

  .scheda-nav.dentro {
    background: var(--colore-superficie);
    color: var(--colore-testo);
    font-weight: 700;
  }

  .apri-menu {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .testo {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    line-height: 1.1;
  }

  .attiva {
    font-size: 16px;
    font-weight: 400;
  }

  .apri-menu :global(.girata) {
    transform: rotate(180deg);
  }

  .voci {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 2;
    min-width: 240px;
    margin: 0;
    padding: 8px;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: var(--colore-superficie);
    border-radius: 14px;
    box-shadow: 0 8px 24px rgb(27 36 48 / 25%);
  }

  .voce {
    width: 100%;
    min-height: 56px;
    padding: 0 18px;
    font: inherit;
    text-align: left;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--colore-testo);
    cursor: pointer;
  }

  @media (orientation: portrait) {
    .scheda-nav {
      padding: 0 10px 0 14px;
    }
  }

  .voce:hover {
    background: var(--colore-traccia);
  }

  .voce[aria-current='page'] {
    background: var(--colore-primario-tinta);
    color: var(--colore-primario-inchiostro);
    font-weight: 700;
  }
</style>
