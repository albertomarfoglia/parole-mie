<!--
  Segno delle azioni (EX-5, decisione K3): un tondo arancio con una persona che cammina,
  nell'angolo in alto a sinistra della foto di una parola di tipo «Azione», così non si confonde
  con un oggetto. Non è un pulsante: il contenitore della foto deve avere `position: relative`.
-->
<script lang="ts">
  import PersonWalking from '@lucide/svelte/icons/person-walking';
  import { testi } from '../../i18n/it';

  interface Props {
    /** Nelle foto piccole (album, scelte, caselle) il segno è più piccolo. */
    piccolo?: boolean;
  }

  let { piccolo = false }: Props = $props();
</script>

<span
  class={['segno-azione', { piccolo }]}
  role="img"
  aria-label={testi.esercizi.azione}
  data-testid="segno-azione"
>
  <PersonWalking size={piccolo ? 24 : 34} strokeWidth={2.5} aria-hidden="true" />
</span>

<style>
  .segno-azione {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 1;
    width: 56px;
    height: 56px;
    box-sizing: border-box;
    border-radius: 50%;
    border: 3px solid var(--colore-superficie);
    background: var(--colore-aiuto-icona);
    color: var(--colore-su-colore);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    box-shadow: 0 1px 4px rgb(27 36 48 / 25%);
  }

  .piccolo {
    top: 8px;
    left: 8px;
    width: 40px;
    height: 40px;
  }
</style>
