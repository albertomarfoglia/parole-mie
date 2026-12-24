<!--
  Guida per il caregiver (CARE-9, decisione K2): capitoli brevi con le schermate del pacchetto
  di prova e 3–4 punti, lo schema della sessione e le domande frequenti. Funziona offline e si
  stampa (o si salva in PDF) con «Stampa». Le schermate si rifanno con `npm run guida:foto`.
-->
<script lang="ts">
  import Printer from '@lucide/svelte/icons/printer';
  import { testi } from '../../i18n/it';

  const t = testi.caregiver.guida;
  type Capitolo = keyof typeof t.capitoli;

  /** Le schermate, salvate in WebP: entrano nel bundle e nella precache (PERF-1). */
  const immagini = import.meta.glob<string>('../../assets/guida/*.webp', {
    eager: true,
    import: 'default',
  });
  const url = (nome: string): string | undefined => immagini[`../../assets/guida/${nome}.webp`];

  /** Ordine dei capitoli e loro schermate. */
  const ORDINE: readonly { id: Capitolo; foto: readonly string[] }[] = [
    { id: 'dueParti', foto: ['home'] },
    { id: 'primiPassi', foto: ['parole'] },
    { id: 'nuovaParola', foto: ['editor-parola'] },
    { id: 'sessione', foto: [] },
    { id: 'aiuti', foto: ['dillo-tu', 'aiuto'] },
    { id: 'conquista', foto: ['risposta', 'album'] },
    { id: 'cammino', foto: ['cammino'] },
    { id: 'scelta', foto: ['scelta'] },
    { id: 'contenuti', foto: ['frase'] },
    { id: 'impostazioni', foto: ['impostazioni'] },
    { id: 'report', foto: ['report'] },
  ];

  const CAPITOLI = ORDINE.map((c) => ({ ...c, testo: t.capitoli[c.id] }));

  function vaiA(id: string): void {
    document.getElementById(`guida-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
</script>

<section class="guida" data-testid="guida">
  <div class="riga">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario non-stampare" onclick={() => window.print()}>
      <Printer size={22} aria-hidden="true" />
      {t.stampa}
    </button>
  </div>
  <p class="nota">{t.intro} <span class="non-stampare">{t.stampaNota}</span></p>

  <nav class="indice non-stampare" aria-label={t.indice}>
    <ol>
      {#each CAPITOLI as c, i (c.id)}
        <li>
          <button type="button" class="voce" onclick={() => vaiA(c.id)}>
            <span class="numero">{i + 1}</span>
            {c.testo.titolo}
          </button>
        </li>
      {/each}
      <li>
        <button type="button" class="voce" onclick={() => vaiA('domande')}>
          <span class="numero">?</span>
          {t.domande.titolo}
        </button>
      </li>
    </ol>
  </nav>

  {#each CAPITOLI as c, i (c.id)}
    <article class="scheda capitolo" id={`guida-${c.id}`} data-capitolo={c.id}>
      <h2><span class="numero">{i + 1}</span> {c.testo.titolo}</h2>
      <div class={['corpo', { 'senza-foto': c.foto.length === 0 }]}>
        {#if c.id === 'sessione'}
          <ol class="schema" aria-label={c.testo.titolo}>
            {#each t.capitoli.sessione.passi as passo, k (passo.nome)}
              <li class={`passo passo-${k}`}>
                <strong>{passo.nome}</strong>
                <span class="durata">{passo.durata}</span>
                <span class="cosa">{passo.cosa}</span>
              </li>
            {/each}
          </ol>
        {:else}
          <div class="foto">
            {#each c.foto as nome (nome)}
              <img src={url(nome)} alt="" loading="lazy" draggable="false" />
            {/each}
          </div>
        {/if}
        <ul class="punti">
          {#each c.testo.punti as punto (punto)}
            <li>{punto}</li>
          {/each}
        </ul>
      </div>
    </article>
  {/each}

  <article class="scheda capitolo" id="guida-domande" data-capitolo="domande">
    <h2><span class="numero">?</span> {t.domande.titolo}</h2>
    <dl class="domande">
      {#each t.domande.elenco as q (q.d)}
        <dt>{q.d}</dt>
        <dd>{q.r}</dd>
      {/each}
    </dl>
  </article>
</section>

<style>
  .guida {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .riga {
    justify-content: space-between;
  }

  .indice ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 12px;
  }

  .voce {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 8px 16px;
    border: 2px solid var(--colore-bordo);
    border-radius: 14px;
    background: var(--colore-superficie);
    font: inherit;
    font-weight: 700;
    color: var(--colore-testo);
    text-align: left;
    cursor: pointer;
  }

  .numero {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--colore-primario);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 700;
  }

  .capitolo {
    scroll-margin-top: 140px;
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 16px !important;
  }

  .corpo {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 28px;
    align-items: start;
  }

  .foto {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .foto img {
    width: 100%;
    height: auto;
    border-radius: 12px;
    border: 2px solid var(--colore-traccia);
    display: block;
  }

  .punti {
    margin: 0;
    padding-left: 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .schema {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .passo {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 16px;
    padding: 12px 18px;
    border-radius: 14px;
    border-left: 8px solid var(--colore-primario);
    background: var(--colore-primario-tinta);
  }

  .passo-0 {
    border-left-color: var(--colore-ascolto);
    background: var(--colore-ascolto-tinta);
  }

  .passo-2 {
    border-left-color: var(--colore-aiuto-icona);
    background: var(--colore-aiuto-tinta);
  }

  .passo-3 {
    border-left-color: var(--colore-cognitivo);
    background: var(--colore-cognitivo-tinta);
  }

  .durata {
    color: var(--colore-testo-secondario);
    font-weight: 700;
  }

  .cosa {
    grid-column: 1 / -1;
    color: var(--colore-testo-secondario);
  }

  .domande {
    margin: 0;
  }

  .domande dt {
    font-weight: 700;
    margin-top: 16px;
  }

  .domande dt:first-child {
    margin-top: 0;
  }

  .domande dd {
    margin: 4px 0 0;
  }

  @media (orientation: portrait) {
    .corpo {
      grid-template-columns: 1fr;
    }
  }

  @media print {
    .guida {
      gap: 12px;
    }

    .capitolo {
      break-inside: avoid;
      border: 1px solid var(--colore-traccia);
    }

    .corpo {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
</style>
