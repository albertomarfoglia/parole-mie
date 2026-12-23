<!--
  I miei progressi, versione base (PROG-1, PROG-2, FB-4, mockup 04): ore verso le 50,
  minuti e giorni di questa settimana, parole conquistate. Solo sforzo e conquiste, mai errori.
  L'album delle figurine (PROG-4) e la serie clemente (FB-6) arrivano in M2.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Star from '@lucide/svelte/icons/star';
  import { onMount } from 'svelte';
  import { diciEtichetta } from '../../audio/etichette';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import { eConquistata } from '../../domain/conquista';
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
  import PuntiniSettimana from '../components/PuntiniSettimana.svelte';
  import { vai } from '../router.svelte';

  const t = testi.progressi;
  let ore = $state(0);
  let minutiSettimana = $state(0);
  let settimana = $state<GiornoPratica[]>([]);
  let conquistate = $state(0);
  let parlaEtichette = false;
  let caricato = $state(false);

  const giorniPraticati = $derived(settimana.filter((g) => g.praticato).length);
  /** Un decimale, per difetto: anche le prime sessioni si vedono («0,3 su 50»). */
  const oreMostrate = $derived(
    (Math.floor(ore * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 }),
  );

  async function indietro(): Promise<void> {
    if (parlaEtichette) await diciEtichetta('indietro');
    vai({ nome: 'home' });
  }

  onMount(() => {
    void (async () => {
      const db = getDb();
      const [s, sessioni, progressi, attive] = await Promise.all([
        leggiImpostazioni(db),
        tutteLeSessioni(db),
        db.wordProgress.toArray(),
        db.words.toArray(),
      ]);
      parlaEtichette = s.speakLabels;
      const now = Date.now();
      ore = oreTotali(sessioni);
      minutiSettimana = inMinuti(msSettimana(sessioni, now));
      settimana = settimanaDiPratica(sessioni, now);
      const esistenti = new Set(attive.map((w) => w.id));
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
    <h1>{t.titolo}</h1>
  </header>

  {#if caricato}
    <div class="schede">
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
        <p class="numero">{minutiSettimana} <span class="su">{t.minutiSettimana}</span></p>
        <p class="numero piccolo">{giorniPraticati} <span class="su">{t.giorniSettimana}</span></p>
        <PuntiniSettimana giorni={settimana} />
      </section>

      <section class="scheda conquiste" data-testid="conquistate">
        <span class="stella" aria-hidden="true">
          <Star size={72} fill="currentColor" strokeWidth={0} />
        </span>
        <p class="numero">{conquistate}</p>
        <p class="testo">{conquistate === 1 ? t.conquistata : t.conquistate}</p>
      </section>
    </div>
  {/if}
</main>

<style>
  .progressi {
    min-height: 100dvh;
    padding: 32px 48px 40px;
    display: flex;
    flex-direction: column;
    gap: 32px;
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
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  h2 {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    color: var(--colore-testo-secondario);
    font-weight: 400;
  }

  .numero {
    margin: 0;
    font-size: 80px;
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
    align-items: center;
    justify-content: center;
    text-align: center;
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
  }
</style>
