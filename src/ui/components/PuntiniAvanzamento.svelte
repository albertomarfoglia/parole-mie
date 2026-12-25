<!--
  Avanzamento della sessione (mockup 02 e 06): pallini pieni per le parole fatte, un anello
  per quella attuale. Mostra solo quanto si è fatto: nessun conteggio di errori.
-->
<script lang="ts">
  import { fmt, testi } from '../../i18n/it';

  interface Props {
    totale: number;
    /** Indice della parola attuale, da 0. */
    attuale: number;
    colore?: 'primario' | 'ascolto' | 'cognitivo';
  }

  let { totale, attuale, colore = 'primario' }: Props = $props();
</script>

<div
  class={['puntini', colore]}
  role="img"
  aria-label={fmt(testi.esercizi.avanzamento, { n: Math.min(attuale + 1, totale), totale })}
>
  {#each Array.from({ length: totale }, (_, i) => i) as i (i)}
    <span class={['puntino', { fatto: i < attuale, attuale: i === attuale }]}></span>
  {/each}
</div>

<style>
  .puntini {
    display: flex;
    gap: 10px;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
  }

  .puntino {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--colore-traccia);
    box-sizing: border-box;
  }

  .primario .fatto {
    background: var(--colore-primario);
  }

  .primario .attuale {
    border: 4px solid var(--colore-primario);
    background: var(--colore-superficie);
  }

  .ascolto .fatto {
    background: var(--colore-ascolto);
  }

  .ascolto .attuale {
    border: 4px solid var(--colore-ascolto);
    background: var(--colore-superficie);
  }

  .cognitivo .fatto {
    background: var(--colore-cognitivo);
  }

  .cognitivo .attuale {
    border: 4px solid var(--colore-cognitivo);
    background: var(--colore-superficie);
  }

  /* Smartphone (A11Y-9, decisione L1): una sola riga, pallini più piccoli. */
  @media (max-width: 599px) {
    .puntini {
      flex-wrap: nowrap;
      gap: 6px;
    }

    .puntino {
      flex: none;
      width: 14px;
      height: 14px;
    }

    .puntini .attuale {
      border-width: 3px;
    }
  }
</style>
