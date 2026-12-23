<!--
  Fine sessione (FB-4, FB-5, mockup 08): sempre positiva. Minuti di oggi, parole dette da sola,
  parole conquistate, «meno aiuti» solo quando è vero. Festa grande se il traguardo di oggi è
  raggiunto proprio adesso (FB-3). Figurina, umore e messaggio della famiglia arrivano in M2.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Clock from '@lucide/svelte/icons/clock';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Star from '@lucide/svelte/icons/star';
  import TrendingDown from '@lucide/svelte/icons/trending-down';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import type { Riepilogo } from '../../domain/riepilogo';
  import type { Settings } from '../../domain/types';
  import { perGenere, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import { avviaFesta, diciComplimento } from './festa';

  interface Props {
    riepilogo: Riepilogo;
    contesto: Pick<Settings, 'soundsOn' | 'praiseAudioIds' | 'patientGender' | 'speakLabels'>;
    onfine: () => void;
  }

  let { riepilogo, contesto, onfine }: Props = $props();
  const t = testi.fine;
  let chiuso = false;
  let inUscita = $state(false);

  onMount(() => {
    avviaFesta(riepilogo.traguardoRaggiunto ? 'grande' : 'medio', contesto);
    void (async () => {
      if (!(await diciEtichetta('cheBella')) || chiuso) return;
      if (riepilogo.traguardoRaggiunto && (!(await diciEtichetta('traguardo')) || chiuso)) return;
      await diciComplimento(contesto);
    })();
    return () => {
      chiuso = true;
    };
  });

  async function fine(): Promise<void> {
    if (inUscita) return;
    inUscita = true;
    chiuso = true;
    fermaRiproduzione();
    if (contesto.speakLabels) await diciEtichetta('fine');
    onfine();
  }
</script>

<div class="fine-sessione">
  <span class="stella" aria-hidden="true">
    <Star size={120} fill="currentColor" strokeWidth={0} />
  </span>
  <h1>{t.titolo}</h1>
  {#if riepilogo.traguardoRaggiunto}
    <p class="traguardo" data-testid="traguardo">{t.traguardo}</p>
  {/if}

  <ul class="schede">
    <li class="scheda" data-testid="minuti">
      <span class="icona" aria-hidden="true"><Clock size={44} /></span>
      <span class="numero">{riepilogo.minutiOggi}</span>
      <span class="testo">{riepilogo.minutiOggi === 1 ? t.minuto : t.minuti}</span>
    </li>
    {#if riepilogo.paroleDetteDaSola > 0}
      <li class="scheda" data-testid="dette">
        <span class="icona" aria-hidden="true"><MessageCircle size={44} /></span>
        <span class="numero">{riepilogo.paroleDetteDaSola}</span>
        <span class="testo">
          {perGenere(riepilogo.paroleDetteDaSola === 1 ? t.detta : t.dette, contesto.patientGender)}
        </span>
      </li>
    {/if}
    {#if riepilogo.conquistate.length > 0}
      <li class="scheda conquiste" data-testid="conquistate">
        <span class="icona" aria-hidden="true"><Star size={44} fill="currentColor" /></span>
        <span class="numero">{riepilogo.conquistate.length}</span>
        <span class="testo">
          {riepilogo.conquistate.length === 1 ? t.conquistata : t.conquistate}
        </span>
        <span class="nomi">{riepilogo.conquistate.join(', ')}</span>
      </li>
    {/if}
    {#if riepilogo.menoAiuti}
      <li class="scheda" data-testid="meno-aiuti">
        <span class="icona" aria-hidden="true"><TrendingDown size={44} /></span>
        <span class="testo">{t.menoAiuti}</span>
      </li>
    {/if}
  </ul>

  <BigButton etichetta={t.fine} icona={Check} onclick={fine} disabilitato={inUscita} />
</div>

<style>
  .fine-sessione {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
    text-align: center;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  h1 {
    margin: 0;
    font-size: 56px;
    color: var(--colore-primario-inchiostro);
  }

  .traguardo {
    margin: 0;
    font-size: 32px;
    font-weight: 700;
    color: var(--colore-aiuto-inchiostro);
    background: var(--colore-aiuto-tinta);
    padding: 12px 28px;
    border-radius: var(--misura-raggio);
  }

  .schede {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 24px 32px;
    min-width: 220px;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .conquiste {
    background: var(--colore-aiuto-tinta);
  }

  .icona {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .conquiste .icona {
    color: var(--colore-aiuto-icona);
  }

  .numero {
    font-size: 64px;
    font-weight: 700;
    line-height: 1;
  }

  .testo,
  .nomi {
    font-size: var(--misura-testo-etichetta);
  }

  .nomi {
    font-weight: 700;
  }
</style>
