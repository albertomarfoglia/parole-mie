<!-- Area caregiver (CARE-1…5, mockup 05): barra con le schede, contenuto, uscita automatica. -->
<script lang="ts">
  import LockIcon from '@lucide/svelte/icons/lock';
  import MenuSchede from './MenuSchede.svelte';
  import { testi } from '../../i18n/it';
  import type { Percorso, Scheda } from '../percorso';
  import { vai } from '../router.svelte';
  import { accesso, blocca } from './accesso.svelte';
  import Accesso from './Accesso.svelte';
  import EditorParola from './EditorParola.svelte';
  import EditorDialogo from './EditorDialogo.svelte';
  import EditorFrase from './EditorFrase.svelte';
  import EditorImpegno from './EditorImpegno.svelte';
  import TabAgenda from './TabAgenda.svelte';
  import TabDialoghi from './TabDialoghi.svelte';
  import EditorSequenza from './EditorSequenza.svelte';
  import TabFrasi from './TabFrasi.svelte';
  import TabSequenze from './TabSequenze.svelte';
  import { sorvegliaInattivita } from './inattivita';
  import TabBackup from './TabBackup.svelte';
  import TabGuida from './TabGuida.svelte';
  import TabImpostazioni from './TabImpostazioni.svelte';
  import TabParole from './TabParole.svelte';
  import TabReport from './TabReport.svelte';
  import TabTemi from './TabTemi.svelte';
  import './caregiver.css';

  interface Props {
    percorso: Percorso;
  }

  let { percorso }: Props = $props();

  /** Barra: due schede sempre in vista, due menu a tendina, poi la guida (CARE-9). */
  const CONTENUTI: readonly Scheda[] = ['frasi', 'dialoghi', 'sequenze'];
  const ALTRO: readonly Scheda[] = ['agenda', 'report', 'impostazioni', 'backup'];
  /** Sullo smartphone tutte le schede stanno in un solo menu (A11Y-9, decisione L3). */
  const TUTTE: readonly Scheda[] = ['parole', 'temi', ...CONTENUTI, ...ALTRO, 'guida'];
  const schedaAttiva = $derived<Scheda>(
    percorso.nome === 'caregiver'
      ? percorso.scheda
      : percorso.nome === 'nuova-sequenza' || percorso.nome === 'modifica-sequenza'
        ? 'sequenze'
        : percorso.nome === 'nuova-frase' || percorso.nome === 'modifica-frase'
          ? 'frasi'
          : percorso.nome === 'nuovo-dialogo' || percorso.nome === 'modifica-dialogo'
            ? 'dialoghi'
            : percorso.nome === 'nuovo-impegno' || percorso.nome === 'modifica-impegno'
              ? 'agenda'
              : 'parole',
  );

  let segnala: () => void = () => {};

  // CARE-1: dopo 5 minuti senza interazione si torna alla home, bloccati.
  $effect(() => {
    if (!accesso.sbloccato) return;
    const sorveglianza = sorvegliaInattivita(esci);
    segnala = sorveglianza.segnala;
    return () => sorveglianza.ferma();
  });

  // Uscendo dall'area (anche con il tasto indietro) si torna bloccati.
  $effect(() => () => blocca());

  function esci(): void {
    blocca();
    vai({ nome: 'home' });
  }
</script>

{#snippet voce(scheda: Scheda)}
  <button
    type="button"
    class="scheda-nav"
    aria-current={schedaAttiva === scheda ? 'page' : undefined}
    onclick={() => vai({ nome: 'caregiver', scheda })}
  >
    {testi.caregiver.schede[scheda]}
  </button>
{/snippet}

{#if !accesso.sbloccato}
  <div class="area-caregiver"><Accesso /></div>
{:else}
  <div
    class="area-caregiver"
    role="presentation"
    onpointerdown={() => segnala()}
    onkeydown={() => segnala()}
  >
    <header class="barra">
      <span class="titolo">
        <LockIcon size={26} aria-hidden="true" />
        <span class="nome-area">{testi.caregiver.titolo}</span>
      </span>
      <nav aria-label={testi.caregiver.titolo}>
        {@render voce('parole')}
        {@render voce('temi')}
        <MenuSchede
          etichetta={testi.caregiver.menu.contenuti}
          schede={CONTENUTI}
          attiva={schedaAttiva}
          onscegli={(scheda) => vai({ nome: 'caregiver', scheda })}
        />
        <MenuSchede
          etichetta={testi.caregiver.menu.altro}
          schede={ALTRO}
          attiva={schedaAttiva}
          onscegli={(scheda) => vai({ nome: 'caregiver', scheda })}
        />
        {@render voce('guida')}
      </nav>
      <div class="menu-telefono">
        <MenuSchede
          etichetta={testi.caregiver.menu.tutte}
          schede={TUTTE}
          attiva={schedaAttiva}
          onscegli={(scheda) => vai({ nome: 'caregiver', scheda })}
        />
      </div>
      <button type="button" class="esci" onclick={esci}>{testi.caregiver.esci}</button>
    </header>

    <main class="contenuto">
      {#if percorso.nome === 'nuova-parola'}
        <EditorParola />
      {:else if percorso.nome === 'modifica-parola'}
        {#key percorso.id}<EditorParola id={percorso.id} />{/key}
      {:else if percorso.nome === 'nuova-sequenza'}
        <EditorSequenza />
      {:else if percorso.nome === 'modifica-sequenza'}
        {#key percorso.id}<EditorSequenza id={percorso.id} />{/key}
      {:else if percorso.nome === 'nuova-frase'}
        <EditorFrase />
      {:else if percorso.nome === 'modifica-frase'}
        {#key percorso.id}<EditorFrase id={percorso.id} />{/key}
      {:else if percorso.nome === 'nuovo-dialogo'}
        <EditorDialogo />
      {:else if percorso.nome === 'modifica-dialogo'}
        {#key percorso.id}<EditorDialogo id={percorso.id} />{/key}
      {:else if percorso.nome === 'nuovo-impegno'}
        <EditorImpegno />
      {:else if percorso.nome === 'modifica-impegno'}
        {#key percorso.id}<EditorImpegno id={percorso.id} />{/key}
      {:else if schedaAttiva === 'agenda'}
        <TabAgenda />
      {:else if schedaAttiva === 'dialoghi'}
        <TabDialoghi />
      {:else if schedaAttiva === 'frasi'}
        <TabFrasi />
      {:else if schedaAttiva === 'sequenze'}
        <TabSequenze />
      {:else if schedaAttiva === 'temi'}
        <TabTemi />
      {:else if schedaAttiva === 'report'}
        <TabReport />
      {:else if schedaAttiva === 'impostazioni'}
        <TabImpostazioni />
      {:else if schedaAttiva === 'backup'}
        <TabBackup />
      {:else if schedaAttiva === 'guida'}
        <TabGuida />
      {:else}
        <TabParole />
      {/if}
    </main>
  </div>
{/if}

<style>
  .barra {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 14px 32px;
    background: var(--colore-testo);
    color: var(--colore-su-colore);
  }

  .titolo {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 26px;
    font-weight: 700;
    white-space: nowrap;
  }

  nav {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .scheda-nav {
    min-height: 52px;
    padding: 0 20px;
    font: inherit;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--colore-traccia);
    cursor: pointer;
  }

  .scheda-nav[aria-current='page'] {
    background: var(--colore-superficie);
    color: var(--colore-testo);
    font-weight: 700;
  }

  .esci {
    min-height: 52px;
    padding: 0 22px;
    font: inherit;
    font-weight: 700;
    border-radius: 12px;
    border: 2px solid var(--colore-testo-secondario);
    background: transparent;
    color: var(--colore-su-colore);
    cursor: pointer;
  }

  .contenuto {
    padding: 32px;
    max-width: 1280px;
    margin: 0 auto;
  }

  @media (orientation: portrait) {
    .barra {
      flex-wrap: wrap;
      gap: 12px;
      padding: 12px 20px;
    }

    /* In verticale resta il lucchetto, così le schede stanno su una riga. */
    .nome-area {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    nav {
      gap: 4px;
    }

    .scheda-nav {
      padding: 0 14px;
    }
    .contenuto {
      padding: 20px;
    }
  }

  .menu-telefono {
    display: none;
  }

  /* Smartphone (A11Y-9, decisione L3): lucchetto, un solo menu con tutte le schede, «Esci». */
  @media (max-width: 599px) {
    .barra {
      flex-wrap: nowrap;
      padding: 8px 16px;
    }

    nav {
      display: none;
    }

    .menu-telefono {
      display: block;
      flex: 1;
    }

    .contenuto {
      padding: 16px;
    }
  }
</style>
