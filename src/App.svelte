<!--
  Pagina segnaposto di M0: serve a verificare installazione e funzionamento offline sul tablet.
  La home vera (HOME-1…3, mockup 01) arriva in M1.
-->
<script lang="ts">
  import Play from '@lucide/svelte/icons/play';
  import Star from '@lucide/svelte/icons/star';
  import BigButton from './ui/components/BigButton.svelte';
  import ProgressRing from './ui/components/ProgressRing.svelte';
  import { fmt, testi } from './i18n/it';

  const traguardo = 15;
  const fatti = 0;
</script>

<main>
  <header>
    <h1>{testi.home.saluto}</h1>
  </header>

  <div class="griglia">
    <section class="scheda">
      <ProgressRing
        valore={fatti}
        massimo={traguardo}
        centro={String(fatti)}
        sotto={fmt(testi.traguardo.diMinuti, { totale: traguardo })}
        descrizione={fmt(testi.traguardo.descrizione, { fatti, totale: traguardo })}
      />
    </section>

    <div class="azioni">
      <BigButton etichetta={testi.home.allenati} icona={Play} />
      <BigButton etichetta={testi.home.progressi} icona={Star} variante="secondario" />
    </div>
  </div>
</main>

<style>
  main {
    min-height: 100dvh;
    padding: 40px 56px;
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
  }

  h1 {
    margin: 0;
    font-size: var(--misura-testo-parola);
  }

  .griglia {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
  }

  .scheda {
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--misura-spazio-min);
  }

  .azioni {
    display: grid;
    grid-template-rows: 3fr 2fr;
    gap: 32px;
  }

  /* A11Y-7: orizzontale prioritario, verticale supportato. */
  @media (orientation: portrait) {
    main {
      padding: 32px;
    }
    .griglia {
      grid-template-columns: 1fr;
    }
  }
</style>
