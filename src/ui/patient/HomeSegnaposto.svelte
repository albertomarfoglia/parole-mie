<!--
  Pagina segnaposto di M0: serve a verificare installazione e funzionamento offline sul tablet.
  La home vera (HOME-1…3, mockup 01) arriva in M1.
-->
<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock';
  import Play from '@lucide/svelte/icons/play';
  import Star from '@lucide/svelte/icons/star';
  import { urlEtichetta } from '../../audio/etichette';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../components/BigButton.svelte';
  import ProgressRing from '../components/ProgressRing.svelte';
  import { vai } from '../router.svelte';

  const traguardo = 15;
  const fatti = 0;
</script>

<main>
  <header>
    <h1>{testi.home.saluto}</h1>
    <!-- Ingresso del caregiver: icona piccola e neutra, ma bersaglio di 72 px (A11Y-2). -->
    <button
      type="button"
      class="lucchetto"
      aria-label={testi.home.areaCaregiver}
      onclick={() => vai({ nome: 'caregiver', scheda: 'parole' })}
    >
      <Lock size={28} aria-hidden="true" />
    </button>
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
      <BigButton
        etichetta={testi.home.allenati}
        icona={Play}
        audio={urlEtichetta('allenati')}
        onclick={() => vai({ nome: 'sessione' })}
      />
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

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .lucchetto {
    width: var(--misura-bersaglio-min);
    height: var(--misura-bersaglio-min);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    color: var(--colore-testo-secondario);
    border-radius: 50%;
    cursor: pointer;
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
