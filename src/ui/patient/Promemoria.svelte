<!--
  Invito del giorno (FB-9, decisione H1): compare sulla home all'ora scelta, se oggi non ha
  ancora praticato. Fa sentire il saluto registrato dalla famiglia; «Allenati» è l'azione
  principale, «Più tardi» chiude senza conseguenze.
  Con un impegno dell'agenda (COG-4, decisione I8) mostra la sua foto, l'ora e l'etichetta, fa
  sentire la voce registrata e ha una sola azione, «Va bene».
-->
<script lang="ts">
  import CalendarClock from '@lucide/svelte/icons/calendar-clock';
  import Check from '@lucide/svelte/icons/check';
  import Clock from '@lucide/svelte/icons/clock';
  import Play from '@lucide/svelte/icons/play';
  import X from '@lucide/svelte/icons/x';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import { testi } from '../../i18n/it';
  import type { AgendaItem } from '../../domain/types';
  import BigButton from '../components/BigButton.svelte';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';

  interface Props {
    audioId?: string | undefined;
    impegno?: Pick<AgendaItem, 'label' | 'time' | 'imageId' | 'audioId'>;
    onallenati?: () => void;
    onchiudi: () => void;
  }

  let { audioId, impegno, onallenati, onchiudi }: Props = $props();
  const t = testi.home;

  onMount(() => {
    void riproduciMedia(impegno ? impegno.audioId : audioId);
    return () => fermaRiproduzione();
  });
</script>

<div class="promemoria" role="dialog" aria-modal="true" aria-labelledby="titolo-promemoria">
  <div class="riquadro">
    {#if impegno}
      {#if impegno.imageId}
        <ImmagineMedia sorgente={impegno.imageId} alt="" classe="foto-impegno" />
      {:else}
        <span class="icona" aria-hidden="true"><CalendarClock size={88} /></span>
      {/if}
      <p class="ora">{impegno.time}</p>
      <p id="titolo-promemoria" class="titolo">{impegno.label}</p>
      <BigButton etichetta={t.vaBene} icona={Check} onclick={onchiudi} />
    {:else}
      <span class="icona" aria-hidden="true"><Clock size={88} /></span>
      <p id="titolo-promemoria" class="titolo">{t.promemoria}</p>
      <BigButton etichetta={t.allenati} icona={Play} onclick={() => onallenati?.()} />
      <BigButton etichetta={t.piuTardi} icona={X} variante="secondario" onclick={onchiudi} />
    {/if}
  </div>
</div>

<style>
  .promemoria {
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
    align-items: stretch;
    gap: 32px;
    padding: 48px 72px;
    border-radius: var(--misura-raggio);
    background: var(--colore-sfondo);
    min-width: 360px;
    text-align: center;
  }

  .icona {
    color: var(--colore-aiuto-icona);
    display: inline-flex;
    justify-content: center;
  }

  .titolo {
    margin: 0;
    font-size: 40px;
    font-weight: 700;
  }

  .riquadro :global(.foto-impegno) {
    width: 240px;
    align-self: center;
    border-radius: 16px;
  }

  .ora {
    margin: 0;
    font-size: 36px;
    font-weight: 700;
    color: var(--colore-testo-secondario);
  }

  .riquadro :global(.big-button) {
    min-height: 120px;
  }
</style>
