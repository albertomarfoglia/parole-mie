<!--
  Il mio cammino (PATH-3, mockup 09): le quattro fasi del programma come tappe. Le tappe fatte
  hanno la spunta, quella attuale è «Sei qui» con le parole conquistate verso la prossima, le
  altre aspettano in grigio. Si racconta solo quanto manca, mai cosa non va.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import Flag from '@lucide/svelte/icons/flag';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Play from '@lucide/svelte/icons/play';
  import Star from '@lucide/svelte/icons/star';
  import { onMount } from 'svelte';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { eConquistata } from '../../domain/conquista';
  import { FASI, prossimaTappa, type Fase, type ProssimaTappa } from '../../domain/fasi';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import { percorsoAllenati } from '../percorso';
  import { vai } from '../router.svelte';

  const t = testi.cammino;
  let fase = $state<Fase>(1);
  let conquistate = $state(0);
  let tappa = $state<ProssimaTappa | undefined>(undefined);
  let caricato = $state(false);
  let themeChoice = $state(false);

  const frase = $derived.by(() => {
    if (!tappa) return t.ultima;
    if (tappa.pronta) return t.pronta;
    if (tappa.mancano === undefined) return t.conLogopedista;
    return tappa.mancano === 1 ? t.ancoraUna : fmt(t.ancora, { n: tappa.mancano });
  });

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [s, progressi, parole] = await Promise.all([
        leggiImpostazioni(db),
        db.wordProgress.toArray(),
        db.words.toArray(),
      ]);
      const esistenti = new Set(parole.map((w) => w.id));
      fase = s.phase;
      themeChoice = s.themeChoice;
      conquistate = progressi.filter(
        (p) => esistenti.has(p.wordId) && eConquistata(p.daysSaidUnaided),
      ).length;
      tappa = prossimaTappa(fase, conquistate);
      caricato = true;
    })();
  });
</script>

<main class="cammino">
  <header>
    <BigButton
      etichetta={t.indietro}
      icona={ArrowLeft}
      variante="secondario"
      onclick={() => vai({ nome: 'home' })}
    />
    <h1>{t.titolo}</h1>
  </header>

  {#if caricato}
    <ol class="tappe">
      {#each FASI as f (f)}
        {@render carta(f)}
      {/each}
    </ol>

    <div class="piede">
      <p class="frase" data-testid="frase">
        <span class="stella" aria-hidden="true">
          <Star size={40} fill="currentColor" strokeWidth={0} />
        </span>
        {frase}
      </p>
      <div class="allenati">
        <BigButton
          etichetta={t.allenati}
          icona={Play}
          onclick={() => vai(percorsoAllenati({ themeChoice }))}
        />
      </div>
    </div>
  {/if}
</main>

{#snippet carta(f: Fase)}
  <li
    class={['tappa', { fatta: f < fase, attuale: f === fase, futura: f > fase }]}
    data-fase={f}
    aria-current={f === fase ? 'step' : undefined}
  >
    {#if f < fase}
      <span class="segno fatto" role="img" aria-label={t.fatta}>
        <Check size={32} strokeWidth={3.5} />
      </span>
    {:else if f === fase}
      <span class="sei-qui">{t.seiQui}</span>
    {:else}
      <span class="segno futuro" aria-hidden="true">
        {#if f === 4}<MessageCircle size={32} />{:else}<Flag size={32} />{/if}
      </span>
    {/if}
    <strong class="nome">{t.fasi[f].nome}</strong>
    <span class="esercizi">{t.fasi[f].esercizi}</span>
    {#if f === fase && tappa?.soglia !== undefined}
      <span class="barra" aria-hidden="true">
        <span style:width="{Math.min(100, (conquistate / tappa.soglia) * 100)}%"></span>
      </span>
      <span class="conteggio">
        {fmt(t.paroleSu, { n: Math.min(conquistate, tappa.soglia), totale: tappa.soglia })}
      </span>
    {/if}
  </li>
{/snippet}

<style>
  .cammino {
    height: 100dvh;
    padding: 24px 48px 32px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    box-sizing: border-box;
  }

  header {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  h1 {
    margin: 0;
    font-size: 48px;
  }

  .tappe {
    position: relative;
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    align-items: center;
    gap: 24px;
  }

  /* Il sentiero che unisce le tappe. */
  .tappe::before {
    content: '';
    position: absolute;
    left: 6%;
    right: 6%;
    top: 50%;
    border-top: 8px dotted var(--colore-bordo);
    z-index: -1;
  }

  .tappa {
    background: var(--colore-superficie);
    border: 3px solid var(--colore-traccia);
    border-radius: var(--misura-raggio);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tappa.fatta {
    border-color: var(--colore-primario);
  }

  .tappa.attuale {
    border: 5px solid var(--colore-aiuto);
    box-shadow: 0 0 0 10px var(--colore-aiuto-tinta);
    padding: 24px 20px;
  }

  .tappa.futura {
    color: var(--colore-testo-secondario);
  }

  .segno {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .segno.fatto {
    background: var(--colore-primario);
    color: var(--colore-su-colore);
  }

  .segno.futuro {
    color: var(--colore-testo-secondario);
  }

  .sei-qui {
    font-size: 22px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--colore-aiuto-inchiostro);
  }

  .nome {
    font-size: var(--misura-testo-etichetta);
  }

  .esercizi {
    font-size: 20px;
    color: var(--colore-testo-secondario);
  }

  .barra {
    height: 20px;
    border-radius: 10px;
    background: var(--colore-aiuto-tinta);
    overflow: hidden;
  }

  .barra span {
    display: block;
    height: 100%;
    min-width: 20px;
    border-radius: 10px;
    background: var(--colore-aiuto);
  }

  .conteggio {
    font-size: 22px;
    font-weight: 700;
  }

  .piede {
    display: grid;
    grid-template-columns: 1fr minmax(280px, 0.35fr);
    gap: var(--misura-spazio-min);
  }

  .frase {
    margin: 0;
    padding: 20px 28px;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    display: flex;
    align-items: center;
    gap: 20px;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  .allenati :global(.big-button) {
    width: 100%;
    height: 100%;
    min-height: 96px;
  }

  @media (orientation: portrait) {
    .cammino {
      padding: 24px;
    }

    .tappe {
      grid-template-columns: 1fr;
      grid-auto-rows: auto;
      align-content: center;
      gap: 20px;
    }

    .tappe::before {
      left: 50%;
      right: auto;
      top: 4%;
      bottom: 4%;
      border-top: none;
      border-left: 8px dotted var(--colore-bordo);
    }

    .piede {
      grid-template-columns: 1fr;
    }
  }

  /*
   * Smartphone (A11Y-9, decisione L1): titolo sotto «Indietro», tappe compatte. Barra e conteggio
   * della tappa attuale si tolgono perché la frase in basso dice già quante parole mancano.
   */
  @media (max-width: 599px) {
    .cammino {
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

    .tappe {
      gap: 8px;
      align-content: start;
    }

    .tappa {
      flex-direction: row;
      align-items: center;
      gap: 16px;
      padding: 8px 16px;
    }

    .tappa.attuale {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      border-width: 4px;
      box-shadow: 0 0 0 4px var(--colore-aiuto-tinta);
      padding: 8px 16px;
    }

    .segno {
      width: 40px;
      height: 40px;
      flex: none;
    }

    .segno :global(svg) {
      width: 24px;
      height: 24px;
    }

    .esercizi,
    .attuale .barra,
    .attuale .conteggio {
      display: none;
    }

    .frase {
      padding: 12px 16px;
      gap: 12px;
    }

    .stella {
      display: none;
    }

    .allenati :global(.big-button) {
      min-height: var(--misura-bersaglio-min);
    }
  }
</style>
