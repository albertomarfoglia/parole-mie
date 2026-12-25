<!--
  Scelta del tema (HOME-4, decisione H6): schede con foto dei temi che hanno parole, più
  «Tutte». Compare solo se il caregiver l'ha accesa; con meno di due temi si va dritti alla
  sessione. Più di 6 schede si sfogliano a pagine con «Avanti» e «Indietro», senza scorrimento.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import { onMount } from 'svelte';
  import { getDb } from '../../data/db';
  import { paroleAttive } from '../../data/repository/parole';
  import { elencoTemi } from '../../data/repository/temi';
  import { pagine } from '../../domain/album';
  import type { GruppoEsercizi } from '../../domain/gruppi';
  import { testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { sostituisci, vai } from '../router.svelte';

  interface Props {
    /** Gruppo scelto prima del tema (HOME-5); assente = «Tutto». */
    gruppo?: GruppoEsercizi | undefined;
  }

  let { gruppo = undefined }: Props = $props();
  const t = testi.tema;
  /** Schede per pagina, «Tutte» compresa sulla prima. */
  const PER_PAGINA = 6;

  interface Scheda {
    id: string | undefined;
    nome: string;
    foto: string | undefined;
  }

  let schede = $state<Scheda[][]>([]);
  let pagina = $state(0);
  let scelto = false;

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [temi, parole] = await Promise.all([elencoTemi(db), paroleAttive(db)]);
      const conFoto = parole.filter((w) => w.imageId);
      const usati = temi.flatMap((tema) => {
        const prima = conFoto.find((w) => w.themeId === tema.id);
        return prima ? [{ id: tema.id, nome: tema.name, foto: tema.imageId ?? prima.imageId }] : [];
      });
      // Con un solo tema la scelta non serve: si comincia subito.
      if (usati.length < 2) {
        sostituisci(gruppo === undefined ? { nome: 'sessione' } : { nome: 'sessione', gruppo });
        return;
      }
      schede = pagine([{ id: undefined, nome: t.tutte, foto: undefined }, ...usati], PER_PAGINA);
    })();
  });

  function scegli(id: string | undefined): void {
    if (scelto) return;
    scelto = true;
    const conGruppo = gruppo === undefined ? {} : { gruppo };
    sostituisci(
      id === undefined
        ? { nome: 'sessione', ...conGruppo }
        : { nome: 'sessione', tema: id, ...conGruppo },
    );
  }
</script>

<main class="scegli-tema">
  <header>
    <BigButton
      etichetta={t.indietro}
      icona={ArrowLeft}
      variante="secondario"
      onclick={() => vai({ nome: 'home' })}
    />
    <h1>{t.titolo}</h1>
  </header>

  {#if schede.length > 0}
    <ul class="schede" data-testid="temi">
      {#each schede[pagina] ?? [] as s (s.id ?? '')}
        <li>
          <button
            type="button"
            class={['scheda', { tutte: s.id === undefined }]}
            onclick={() => scegli(s.id)}
          >
            {#if s.id === undefined}
              <span class="icona" aria-hidden="true"><LayoutGrid size={88} /></span>
            {:else}
              <ImmagineMedia sorgente={s.foto} alt="" classe="foto" />
            {/if}
            <span class="nome">{s.nome}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if schede.length > 1}
      <div class="pagine">
        <BigButton
          etichetta={t.indietro}
          descrizione={t.paginaPrima}
          icona={ArrowLeft}
          variante="secondario"
          disabilitato={pagina === 0}
          onclick={() => (pagina = Math.max(0, pagina - 1))}
        />
        <BigButton
          etichetta={t.avanti}
          descrizione={t.paginaDopo}
          icona={ArrowRight}
          variante="secondario"
          disabilitato={pagina >= schede.length - 1}
          onclick={() => (pagina = Math.min(schede.length - 1, pagina + 1))}
        />
      </div>
    {/if}
  {/if}
</main>

<style>
  .scegli-tema {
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
    gap: 12px;
    font: inherit;
    color: var(--colore-testo);
    cursor: pointer;
  }

  .tutte {
    background: var(--colore-primario-tinta);
    border-color: var(--colore-primario);
  }

  .icona {
    color: var(--colore-primario);
    display: inline-flex;
  }

  .scheda :global(.foto) {
    flex: 1;
    min-height: 0;
    width: 100%;
    object-fit: contain;
    border-radius: var(--misura-raggio-piccolo);
  }

  .nome {
    font-size: 32px;
    font-weight: 700;
    text-align: center;
  }

  .pagine {
    display: flex;
    justify-content: center;
    gap: 24px;
  }

  @media (orientation: portrait) {
    .scegli-tema {
      padding: 32px 24px;
    }

    .schede {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  /* Smartphone (A11Y-9, decisione L1): titolo sotto «Indietro», due schede per riga. */
  @media (max-width: 599px) {
    .scegli-tema {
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
