<!--
  I miei progressi (PROG-1, PROG-2, FB-4, mockup 04): ore verso le 50, giorni di questa
  settimana con l'obiettivo clemente di 4 su 7 (FB-6, PROG-3), parole conquistate e l'album
  delle figurine (PROG-4, decisione H5), sfogliato a pagine di 8 con «Avanti» e «Indietro».
  Sullo smartphone l'album si apre a parte con «Album», a pagine di 4 (A11Y-9, decisione L1).
  Solo sforzo e conquiste, mai errori.
-->
<script lang="ts">
  import SegnoAzione from '../components/SegnoAzione.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import BookImage from '@lucide/svelte/icons/book-image';
  import Star from '@lucide/svelte/icons/star';
  import { onMount } from 'svelte';
  import { getDb } from '../../data/db';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import {
    FIGURINE_PER_PAGINA,
    FIGURINE_PER_PAGINA_TELEFONO,
    figurine,
    pagine,
    type Figurina,
  } from '../../domain/album';
  import { eTelefono } from '../schermo';
  import { eConquistata } from '../../domain/conquista';
  import { statoSerie, type StatoSerie } from '../../domain/serie';
  import type { Word } from '../../domain/types';
  import {
    inMinuti,
    msSettimana,
    OBIETTIVO_ORE,
    oreTotali,
    settimanaDiPratica,
    type GiornoPratica,
  } from '../../domain/tempoAttivo';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import PuntiniSettimana from '../components/PuntiniSettimana.svelte';
  import { vai } from '../router.svelte';

  const t = testi.progressi;
  let ore = $state(0);
  let minutiSettimana = $state(0);
  let settimana = $state<GiornoPratica[]>([]);
  let conquistate = $state(0);
  let serie = $state<StatoSerie | undefined>(undefined);
  let album = $state<Figurina<Word>[][]>([]);
  let pagina = $state(0);
  let caricato = $state(false);
  /** Sullo smartphone l'album ha una schermata sua: non c'è altezza per tutto insieme. */
  const telefono = eTelefono();
  let vediAlbum = $state(false);

  /** I colori delle figurine si alternano, come nel mockup 04: mai il rosso. */
  const COLORI = ['primario', 'aiuto', 'ascolto'] as const;
  /** Un decimale, per difetto: anche le prime sessioni si vedono («0,3 su 50»). */
  const oreMostrate = $derived(
    (Math.floor(ore * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 }),
  );

  function indietro(): void {
    if (vediAlbum) {
      vediAlbum = false;
      return;
    }
    vai({ nome: 'home' });
  }

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [sessioni, progressi, parole] = await Promise.all([
        tutteLeSessioni(db),
        db.wordProgress.toArray(),
        db.words.toArray(),
      ]);
      const attive = parole.filter((w) => w.active && w.imageId);
      const now = Date.now();
      ore = oreTotali(sessioni);
      minutiSettimana = inMinuti(msSettimana(sessioni, now));
      settimana = settimanaDiPratica(sessioni, now);
      serie = statoSerie(sessioni, now);
      album = pagine(
        figurine(attive, new Map(progressi.map((p) => [p.wordId, p]))),
        telefono ? FIGURINE_PER_PAGINA_TELEFONO : FIGURINE_PER_PAGINA,
      );
      const esistenti = new Set(parole.map((w) => w.id));
      conquistate = progressi.filter(
        (p) => esistenti.has(p.wordId) && eConquistata(p.daysSaidUnaided),
      ).length;
      caricato = true;
    })();
  });
</script>

<main class="progressi">
  <header>
    <BigButton etichetta={t.indietro} icona={ArrowLeft} variante="secondario" onclick={indietro} />
    <h1>{vediAlbum ? t.album : t.titolo}</h1>
  </header>

  {#if caricato}
    <div class={['schede', { 'solo-album': vediAlbum }]}>
      {#if !vediAlbum}<div class="colonna">
          <section class="scheda" data-testid="ore">
            <h2>{t.ore}</h2>
            <p class="numero">
              {oreMostrate} <span class="su">{fmt(t.suObiettivo, { totale: OBIETTIVO_ORE })}</span>
            </p>
            <div class="barra" aria-hidden="true">
              <span style:width="{Math.min(100, (ore / OBIETTIVO_ORE) * 100)}%"></span>
            </div>
          </section>

          <section class="scheda" data-testid="settimana">
            <h2>{t.settimana}</h2>
            <p class="numero">
              {serie?.giorniSettimana ?? 0} <span class="su">{t.giorniSettimana}</span>
            </p>
            <p class="minuti">{minutiSettimana} {t.minutiSettimana}</p>
            <PuntiniSettimana giorni={settimana} />
            {#if serie?.obiettivoRaggiunto}
              <p class="obiettivo" data-testid="obiettivo">{t.obiettivo}</p>
            {/if}
          </section>

          <section class="scheda conquiste" data-testid="conquistate">
            <span class="stella" aria-hidden="true">
              <Star size={56} fill="currentColor" strokeWidth={0} />
            </span>
            <p class="numero">{conquistate}</p>
            <p class="testo">{conquistate === 1 ? t.conquistata : t.conquistate}</p>
          </section>
          {#if telefono}
            <BigButton
              etichetta={t.apriAlbum}
              icona={BookImage}
              variante="secondario"
              onclick={() => (vediAlbum = true)}
            />
          {/if}
        </div>{/if}

      {#if !telefono || vediAlbum}<section class="scheda album" data-testid="album">
          <h2>{t.album}</h2>
          <ul class="figurine">
            {#each album[pagina] ?? [] as f, i (f.parola.id)}
              <li
                class={['figurina', f.conquistata ? COLORI[i % COLORI.length] : 'da-trovare']}
                data-conquistata={f.conquistata}
              >
                <ImmagineMedia sorgente={f.parola.imageId} alt="" />
                {#if f.parola.kind === 'verb'}<SegnoAzione piccolo />{/if}
                <span class="nome" lang="it">{f.parola.text.toLocaleUpperCase('it')}</span>
              </li>
            {/each}
          </ul>
          {#if album.length > 1}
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
                disabilitato={pagina >= album.length - 1}
                onclick={() => (pagina = Math.min(album.length - 1, pagina + 1))}
              />
            </div>
          {/if}
        </section>{/if}
    </div>
  {/if}
</main>

<style>
  .progressi {
    /* Tutto in una schermata: niente scorrimento (A11Y, niente swipe). */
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

  .schede {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(300px, 0.5fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .colonna {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
  }

  .minuti {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-testo-secondario);
  }

  .obiettivo {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  .album {
    min-height: 0;
  }

  .figurine {
    flex: 1;
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: minmax(0, 1fr);
    gap: 16px;
    min-height: 0;
  }

  .figurina {
    position: relative;
    border: 3px solid var(--colore-traccia);
    border-radius: var(--misura-raggio-piccolo);
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    min-height: 0;
    overflow: hidden;
  }

  .figurina :global(img),
  .figurina :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
    border-radius: 8px;
  }

  .nome {
    font-size: 20px;
    font-weight: 700;
  }

  .figurina.primario {
    border-color: var(--colore-primario);
    background: var(--colore-primario-tinta);
    color: var(--colore-primario-inchiostro);
  }

  .figurina.aiuto {
    border-color: var(--colore-aiuto);
    background: var(--colore-aiuto-tinta);
    color: var(--colore-aiuto-inchiostro);
  }

  .figurina.ascolto {
    border-color: var(--colore-ascolto);
    background: var(--colore-ascolto-tinta);
    color: var(--colore-ascolto-inchiostro);
  }

  /* Da trovare: in grigio, ma ben leggibile (H5). */
  .figurina.da-trovare {
    background: var(--colore-sfondo);
    color: var(--colore-testo-secondario);
  }

  .figurina.da-trovare :global(img) {
    filter: grayscale(1);
    opacity: 0.45;
  }

  .pagine {
    display: flex;
    justify-content: space-between;
    gap: var(--misura-spazio-min);
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 20px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  h2 {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-testo-secondario);
    font-weight: 400;
  }

  .numero {
    margin: 0;
    font-size: 56px;
    font-weight: 700;
    line-height: 1;
  }

  .numero.piccolo {
    font-size: 56px;
  }

  .su {
    font-size: var(--misura-testo-etichetta);
    font-weight: 400;
    color: var(--colore-testo-secondario);
  }

  .barra {
    height: 24px;
    border-radius: 12px;
    background: var(--colore-traccia);
    overflow: hidden;
  }

  .barra span {
    display: block;
    height: 100%;
    min-width: 24px;
    border-radius: 12px;
    background: var(--colore-primario);
  }

  .conquiste {
    background: var(--colore-aiuto-tinta);
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: left;
  }

  .stella {
    color: var(--colore-aiuto);
    display: inline-flex;
  }

  .testo {
    margin: 0;
    font-size: 32px;
    font-weight: 700;
  }

  @media (orientation: portrait) {
    .progressi {
      padding: 24px;
    }

    .schede {
      grid-template-columns: 1fr;
    }

    /* In verticale le tre schede stanno in due colonne, sopra l'album. */
    .colonna {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-areas: 'settimana ore' 'settimana conquiste';
    }

    .colonna > [data-testid='ore'] {
      grid-area: ore;
    }

    .colonna > [data-testid='settimana'] {
      grid-area: settimana;
    }

    .colonna > [data-testid='conquistate'] {
      grid-area: conquiste;
    }

    .schede {
      grid-template-rows: auto minmax(0, 1fr);
      gap: 20px;
    }
  }

  /*
   * Smartphone (A11Y-9, decisione L1): titolo sotto «Indietro», ore e parole conquistate
   * affiancate sopra la settimana, album di 2 × 2 figurine per pagina.
   */
  @media (max-width: 599px) {
    .progressi {
      padding: 16px 24px 24px;
      gap: 12px;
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
      gap: 12px;
    }

    .colonna {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .schede.solo-album {
      grid-template-rows: minmax(0, 1fr);
    }

    .album h2 {
      display: none;
    }

    .scheda {
      padding: 12px 16px;
      gap: 6px;
      min-width: 0;
    }

    .numero,
    .numero.piccolo {
      font-size: 40px;
    }

    .su {
      font-size: 28px;
    }

    .barra {
      height: 16px;
    }

    .conquiste {
      justify-content: flex-start;
      gap: 12px;
    }

    .stella :global(svg) {
      width: 36px;
      height: 36px;
    }

    .testo {
      font-size: 28px;
    }

    .figurine {
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .pagine :global(.big-button) {
      flex: 1;
    }
  }
</style>
