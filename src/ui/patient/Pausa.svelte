<!-- Pausa (NAME-5): si può fermare in ogni momento. «Riprendi» è l'azione principale. -->
<script lang="ts">
  import House from '@lucide/svelte/icons/house';
  import Play from '@lucide/svelte/icons/play';
  import { testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';

  interface Props {
    onriprendi: () => void;
    oncasa: () => void;
  }

  let { onriprendi, oncasa }: Props = $props();
</script>

<div class="pausa" role="dialog" aria-modal="true" aria-label={testi.esercizi.inPausa}>
  <div class="riquadro">
    <BigButton etichetta={testi.esercizi.riprendi} icona={Play} onclick={onriprendi} />
    <BigButton
      etichetta={testi.esercizi.casa}
      icona={House}
      variante="secondario"
      onclick={oncasa}
    />
  </div>
</div>

<style>
  .pausa {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(27 36 48 / 55%);
  }

  .riquadro {
    display: flex;
    flex-direction: column;
    gap: 32px;
    padding: 56px 72px;
    border-radius: var(--misura-raggio);
    background: var(--colore-sfondo);
    min-width: 360px;
  }

  .riquadro :global(.big-button) {
    min-height: 120px;
  }
</style>
