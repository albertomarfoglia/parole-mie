<!--
  Scelta dell'esercizio (HOME-5, decisione K1): «Tutto», in evidenza e sempre prima, e i gruppi
  che oggi hanno esercizi accesi e contenuti pronti. Compare solo se il caregiver l'ha accesa;
  senza gruppi disponibili si va dritti alla sessione. Dopo, il tema si chiede solo per i gruppi
  fatti di parole.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import BookOpenText from '@lucide/svelte/icons/book-open-text';
  import Brain from '@lucide/svelte/icons/brain';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import MessagesSquare from '@lucide/svelte/icons/messages-square';
  import Users from '@lucide/svelte/icons/users';
  import { onMount, type Component } from 'svelte';
  import { getDb } from '../../data/db';
  import type { GruppoEsercizi } from '../../domain/gruppi';
  import { gruppiDisponibili } from '../../domain/sessione';
  import type { Settings } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import { percorsoDopoIlGruppo } from '../percorso';
  import { sostituisci, vai } from '../router.svelte';
  import { caricaDatiSessione } from './datiSessione';

  const t = testi.esercizio;
  const ICONE: Readonly<Record<GruppoEsercizi, Component<{ size?: number }>>> = {
    parole: MessageCircle,
    leggere: BookOpenText,
    frasi: Users,
    dialoghi: MessagesSquare,
    memoria: Brain,
  };

  let impostazioni: Settings | undefined;
  let gruppi = $state<GruppoEsercizi[] | undefined>(undefined);
  const schede = $derived((gruppi ?? []).map((g) => ({ g, Icona: ICONE[g] })));
  let scelto = false;

  onMount(() => {
    void (async () => {
      const c = await caricaDatiSessione(getDb(), Date.now());
      impostazioni = c.impostazioni;
      const disponibili = gruppiDisponibili(c.dati);
      if (disponibili.length === 0) {
        sostituisci(percorsoDopoIlGruppo(impostazioni, undefined));
        return;
      }
      gruppi = disponibili;
    })();
  });

  function scegli(g: GruppoEsercizi | undefined): void {
    if (scelto) return;
    scelto = true;
    sostituisci(percorsoDopoIlGruppo(impostazioni, g));
  }
</script>

<main class="scegli-esercizio">
  <header>
    <BigButton
      etichetta={t.indietro}
      icona={ArrowLeft}
      variante="secondario"
      onclick={() => vai({ nome: 'home' })}
    />
    <h1>{t.titolo}</h1>
  </header>

  {#if gruppi}
    <ul class="schede" data-testid="gruppi">
      <li>
        <button
          type="button"
          class="scheda tutto"
          data-gruppo="tutto"
          onclick={() => scegli(undefined)}
        >
          <span class="icona" aria-hidden="true"><LayoutGrid size={88} /></span>
          <span class="nome">{t.tutto}</span>
        </button>
      </li>
      {#each schede as { g, Icona } (g)}
        <li>
          <button
            type="button"
            class={['scheda', { memoria: g === 'memoria' }]}
            data-gruppo={g}
            onclick={() => scegli(g)}
          >
            <span class="icona" aria-hidden="true"><Icona size={88} /></span>
            <span class="nome">{t.gruppi[g]}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  .scegli-esercizio {
    height: 100dvh;
    box-sizing: border-box;
    padding: 32px 48px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  header {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  h1 {
    margin: 0;
    font-size: 44px;
  }

  .schede {
    flex: 1;
    min-height: 0;
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: minmax(0, 1fr);
    gap: 24px;
  }

  .scheda {
    width: 100%;
    height: 100%;
    min-height: var(--misura-bersaglio-min);
    box-sizing: border-box;
    border: 3px solid var(--colore-bordo);
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    font: inherit;
    color: var(--colore-testo);
    cursor: pointer;
  }

  .icona {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .tutto {
    background: var(--colore-primario-tinta);
    border-color: var(--colore-primario);
  }

  /* COG-6: il modulo cognitivo ha il suo colore. */
  .memoria {
    background: var(--colore-cognitivo-tinta);
    border-color: var(--colore-cognitivo);
  }

  .memoria .icona {
    color: var(--colore-cognitivo);
  }

  .nome {
    font-size: 32px;
    font-weight: 700;
    text-align: center;
  }

  @media (orientation: portrait) {
    .scegli-esercizio {
      padding: 32px 24px;
    }

    .schede {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  /* Smartphone (A11Y-9, decisione L1): titolo sotto «Indietro», due schede per riga. */
  @media (max-width: 599px) {
    .scegli-esercizio {
      padding: 16px 24px 24px;
      gap: 16px;
    }

    header {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }

    h1 {
      font-size: 36px;
    }

    .schede {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .scheda {
      padding: 8px;
      gap: 8px;
    }

    .icona :global(svg) {
      width: 48px;
      height: 48px;
    }

    .nome {
      font-size: 28px;
      line-height: 1.15;
    }
  }
</style>
