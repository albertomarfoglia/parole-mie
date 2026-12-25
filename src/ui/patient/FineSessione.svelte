<!--
  Fine sessione (FB-4, FB-5, mockup 08): sempre positiva. Minuti di oggi, parole dette da sola,
  parole conquistate, «meno aiuti» solo quando è vero. Festa grande se il traguardo di oggi è
  raggiunto proprio adesso (FB-3). Ogni parola conquistata è una figurina nuova (PROG-4); la
  sorpresa del caregiver arriva con il quarto giorno della settimana (FB-7, H7); il termometro
  dell'umore è facoltativo, con faccine verde, grigia e blu, mai rosse (FB-8).
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Clock from '@lucide/svelte/icons/clock';
  import Frown from '@lucide/svelte/icons/frown';
  import Gift from '@lucide/svelte/icons/gift';
  import Meh from '@lucide/svelte/icons/meh';
  import Play from '@lucide/svelte/icons/play';
  import Smile from '@lucide/svelte/icons/smile';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Star from '@lucide/svelte/icons/star';
  import TrendingDown from '@lucide/svelte/icons/trending-down';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { Riepilogo } from '../../domain/riepilogo';
  import type { Settings, Surprise } from '../../domain/types';
  import type { Umore } from '../../domain/umore';
  import { perGenere, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento } from './festa';

  interface Props {
    riepilogo: Riepilogo;
    contesto: Pick<Settings, 'soundsOn' | 'praiseAudioIds' | 'patientGender'>;
    onfine: () => void;
    /** FB-8: mostra le tre faccine. */
    chiediUmore?: boolean;
    onumore?: (umore: Umore) => void;
    /** FB-7: la sorpresa da mostrare, già segnata come arrivata. */
    sorpresa?: Surprise | undefined;
  }

  let {
    riepilogo,
    contesto,
    onfine,
    chiediUmore = false,
    onumore,
    sorpresa = undefined,
  }: Props = $props();
  /** Faccine nell'ordine del mockup 08: bene, così così, giù. */
  const FACCINE = [
    { umore: 3, icona: Smile, classe: 'bene' },
    { umore: 2, icona: Meh, classe: 'cosi' },
    { umore: 1, icona: Frown, classe: 'giu' },
  ] as const;
  let umore = $state<Umore | undefined>(undefined);
  /** Figurine mostrate per intero; le altre si contano soltanto. */
  const FIGURINE_VISIBILI = 3;
  const t = testi.fine;
  let chiuso = false;
  let inUscita = $state(false);

  onMount(() => {
    avviaFesta(riepilogo.traguardoRaggiunto || sorpresa ? 'grande' : 'medio', contesto);
    void (async () => {
      if (!(await diciEtichetta('cheBella')) || chiuso) return;
      if (riepilogo.traguardoRaggiunto && (!(await diciEtichetta('traguardo')) || chiuso)) return;
      await diciComplimento(contesto);
    })();
    return () => {
      chiuso = true;
    };
  });

  function scegliUmore(u: Umore): void {
    umore = u;
    onumore?.(u);
  }

  function fine(): void {
    if (inUscita) return;
    inUscita = true;
    chiuso = true;
    fermaRiproduzione();
    onfine();
  }
</script>

<div class="fine-sessione">
  <header class="testata">
    <span class="stella" aria-hidden="true">
      <Star size={96} fill="currentColor" strokeWidth={0} />
    </span>
    <div>
      <h1>{t.titolo}</h1>
      {#if riepilogo.traguardoRaggiunto}
        <p class="traguardo" data-testid="traguardo">{t.traguardo}</p>
      {/if}
    </div>
  </header>

  <ul class="schede">
    <li class="scheda" data-testid="minuti">
      <span class="icona" aria-hidden="true"><Clock size={40} /></span>
      <span class="numero">{riepilogo.minutiOggi}</span>
      <span class="testo">{riepilogo.minutiOggi === 1 ? t.minuto : t.minuti}</span>
    </li>
    {#if riepilogo.paroleDetteDaSola > 0}
      <li class="scheda" data-testid="dette">
        <span class="icona" aria-hidden="true"><MessageCircle size={40} /></span>
        <span class="numero">{riepilogo.paroleDetteDaSola}</span>
        <span class="testo">
          {perGenere(riepilogo.paroleDetteDaSola === 1 ? t.detta : t.dette, contesto.patientGender)}
        </span>
      </li>
    {/if}
    {#if riepilogo.conquistate.length > 0}
      <li class="scheda conquiste" data-testid="conquistate">
        <span class="figurine" aria-hidden="true">
          {#each riepilogo.conquistate.slice(0, FIGURINE_VISIBILI) as parola (parola)}
            <span class="figurina">
              <span class="iniziale">{parola.charAt(0).toLocaleUpperCase('it')}</span>
              <span class="nome">{parola.toLocaleUpperCase('it')}</span>
            </span>
          {/each}
        </span>
        <span class="testo forte">
          {riepilogo.conquistate.length}
          {riepilogo.conquistate.length === 1 ? t.figurina : t.figurine}
        </span>
        <span class="nomi">{riepilogo.conquistate.join(', ')}</span>
      </li>
    {/if}
  </ul>

  <div class="corpo">
    {#if riepilogo.menoAiuti || sorpresa}
      <div class="colonna">
        {#if riepilogo.menoAiuti}
          <p class="meno-aiuti" data-testid="meno-aiuti">
            <span aria-hidden="true"><TrendingDown size={40} /></span>
            {t.menoAiuti}
          </p>
        {/if}
        {#if sorpresa}
          <div class="sorpresa" data-testid="sorpresa" data-tipo={sorpresa.kind}>
            <p class="titolo-sorpresa">
              <span aria-hidden="true"><Gift size={40} /></span>
              {t.sorpresa}
            </p>
            {#if sorpresa.kind === 'image'}
              <ImmagineMedia sorgente={sorpresa.mediaId} alt="" classe="foto-sorpresa" />
            {:else}
              <button
                type="button"
                class="ascolta-sorpresa"
                onclick={() => void riproduciMedia(sorpresa.mediaId)}
              >
                <span class="tondo" aria-hidden="true">
                  <Play size={48} fill="currentColor" strokeWidth={0} />
                </span>
                {t.ascoltaSorpresa}
              </button>
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    <div class="colonna azioni">
      {#if chiediUmore}
        <div class="umore" role="group" aria-labelledby="come-ti-senti">
          <p id="come-ti-senti" class="domanda">{t.comeTiSenti}</p>
          <div class="faccine">
            {#each FACCINE as f (f.umore)}
              <button
                type="button"
                class={['faccina', f.classe, { scelta: umore === f.umore }]}
                aria-label={t.umori[f.umore]}
                aria-pressed={umore === f.umore}
                onclick={() => scegliUmore(f.umore)}
              >
                <f.icona size={56} aria-hidden="true" />
              </button>
            {/each}
          </div>
        </div>
      {/if}
      <BigButton etichetta={t.fine} icona={Check} onclick={fine} disabilitato={inUscita} />
    </div>
  </div>
</div>

<style>
  .fine-sessione {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 24px;
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
  }

  .testata {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  h1 {
    margin: 0;
    font-size: 52px;
    color: var(--colore-primario-inchiostro);
  }

  .traguardo {
    margin: 4px 0 0;
    font-size: 30px;
    font-weight: 700;
    color: var(--colore-aiuto-inchiostro);
  }

  .schede {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 24px;
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 20px 28px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
  }

  .conquiste {
    background: var(--colore-aiuto-tinta);
  }

  .icona {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .numero {
    font-size: 60px;
    font-weight: 700;
    line-height: 1;
  }

  .testo,
  .nomi {
    font-size: var(--misura-testo-etichetta);
  }

  .forte,
  .nomi {
    font-weight: 700;
  }

  .figurine {
    display: flex;
    gap: 12px;
  }

  .figurina {
    width: 84px;
    height: 104px;
    border: 3px solid var(--colore-primario);
    border-radius: var(--misura-raggio-piccolo);
    background: var(--colore-primario-tinta);
    color: var(--colore-primario-inchiostro);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .iniziale {
    font-size: 40px;
    font-weight: 700;
    line-height: 1;
  }

  .figurina .nome {
    font-size: 14px;
    font-weight: 700;
    max-width: 76px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .corpo {
    display: flex;
    gap: 24px;
    justify-content: center;
    min-height: 0;
  }

  .colonna {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .azioni {
    flex: 0 1 440px;
  }

  .meno-aiuti,
  .titolo-sorpresa {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  .meno-aiuti {
    background: var(--colore-ascolto-tinta);
    color: var(--colore-ascolto-inchiostro);
    border-radius: var(--misura-raggio);
    padding: 20px 28px;
  }

  .sorpresa {
    flex: 1;
    min-height: 0;
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 20px 28px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .titolo-sorpresa {
    color: var(--colore-aiuto-inchiostro);
  }

  .sorpresa :global(.foto-sorpresa) {
    flex: 1;
    min-height: 0;
    width: 100%;
    max-height: 320px;
    object-fit: contain;
    border-radius: var(--misura-raggio-piccolo);
  }

  .ascolta-sorpresa {
    display: flex;
    align-items: center;
    gap: 24px;
    min-height: var(--misura-bersaglio-min);
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-testo);
    cursor: pointer;
  }

  .tondo {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: var(--colore-aiuto);
    color: var(--colore-testo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .umore {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 16px 24px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .domanda {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  .faccine {
    display: flex;
    gap: 24px;
  }

  .faccina {
    width: 104px;
    height: 88px;
    border-radius: var(--misura-raggio-piccolo);
    border: 3px solid var(--colore-bordo);
    background: var(--colore-sfondo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0;
  }

  .bene {
    color: var(--colore-primario);
  }

  .cosi {
    color: var(--colore-testo-secondario);
  }

  .giu {
    color: var(--colore-ascolto);
  }

  .faccina.scelta {
    border-color: currentColor;
    background: var(--colore-superficie);
    box-shadow: 0 0 0 3px currentColor;
  }

  @media (orientation: portrait) {
    .corpo {
      flex-direction: column;
    }

    .azioni {
      flex: none;
    }

    .schede {
      grid-template-columns: 1fr 1fr;
    }

    .conquiste {
      grid-column: 1 / -1;
    }
  }

  /* Smartphone (A11Y-9, decisione L1): tutto più compatto, per stare in una schermata. */
  @media (max-width: 599px) {
    .fine-sessione {
      gap: 12px;
      justify-content: flex-start;
    }

    /* La stella è decorativa: senza, il titolo sta su una riga. */
    .stella {
      display: none;
    }

    h1 {
      font-size: 28px;
    }

    .traguardo {
      font-size: 28px;
    }

    /* Una scheda per riga: icona, numero e testo affiancati. */
    .schede {
      flex: none;
      grid-template-columns: 1fr;
      gap: 12px;
    }

    .scheda {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      padding: 8px 16px;
      gap: 4px 12px;
    }

    .testo {
      flex: 1;
      min-width: 0;
    }

    .corpo {
      flex: 1;
    }

    .colonna {
      min-height: 0;
    }

    .azioni {
      flex: none;
    }

    .icona :global(svg) {
      width: 32px;
      height: 32px;
    }

    .numero {
      font-size: 44px;
    }

    .figurine {
      gap: 8px;
    }

    .figurina {
      width: 56px;
      height: 64px;
    }

    .figurina .nome,
    .nomi {
      display: none;
    }

    .corpo,
    .colonna {
      gap: 12px;
    }

    .meno-aiuti,
    .sorpresa {
      padding: 12px 16px;
    }

    .sorpresa :global(.foto-sorpresa) {
      max-height: 140px;
    }

    .tondo {
      width: 72px;
      height: 72px;
    }

    .umore {
      padding: 12px;
    }

    .faccine {
      gap: 24px;
    }

    .faccina {
      width: 80px;
      height: var(--misura-bersaglio-min);
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .faccina {
      transition: box-shadow 0.2s ease;
    }
  }
</style>
