<!--
  Giorni di pratica della settimana, da lunedì (HOME-3, mockup 01): pieno se il giorno ha
  almeno 5 minuti attivi, anello per oggi. Un giorno vuoto è solo grigio: nulla si perde.
-->
<script lang="ts">
  import type { GiornoPratica } from '../../domain/tempoAttivo';
  import { fmt, testi } from '../../i18n/it';

  interface Props {
    giorni: GiornoPratica[];
  }

  let { giorni }: Props = $props();
  const t = testi.home;
</script>

<ul class="settimana" aria-label={t.settimana}>
  {#each giorni as g, i (g.giorno)}
    <li
      class={['giorno', { praticato: g.praticato, oggi: g.oggi }]}
      aria-label={fmt(g.praticato ? t.giornoPraticato : t.giornoNonPraticato, {
        giorno: t.nomiGiorni[i] ?? g.giorno,
      })}
    >
      <span aria-hidden="true">{t.giorniSettimana[i]}</span>
    </li>
  {/each}
</ul>

<style>
  .settimana {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  /* Non sono bersagli tattili: in spazi stretti si restringono invece di andare a capo. */
  .giorno {
    flex: 0 1 52px;
    min-width: 36px;
    aspect-ratio: 1;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    font-weight: 700;
    background: var(--colore-traccia);
    color: var(--colore-testo-secondario);
    box-sizing: border-box;
  }

  /* Smartphone (A11Y-9): sette giorni in una riga anche a 360 px. */
  @media (max-width: 599px) {
    .settimana {
      gap: 6px;
    }

    .giorno {
      min-width: 30px;
      font-size: 20px;
    }
  }

  .praticato {
    background: var(--colore-primario);
    color: var(--colore-su-colore);
  }

  .oggi:not(.praticato) {
    background: var(--colore-superficie);
    border: 4px solid var(--colore-primario);
    color: var(--colore-primario-inchiostro);
  }
</style>
