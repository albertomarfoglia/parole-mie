<!--
  Guida per il caregiver (CARE-9, decisione K2): capitoli brevi con le schermate del pacchetto
  di prova e 3–4 punti, lo schema della sessione e le domande frequenti. Funziona offline e si
  stampa (o si salva in PDF) con «Stampa». Le schermate si rifanno con `npm run guida:foto`.
-->
<script lang="ts">
  import Printer from '@lucide/svelte/icons/printer';
  import { COGNITIVI_DELLA_FASE, FASI, LINGUAGGIO_DELLA_FASE } from '../../domain/fasi';
  import { ESERCIZI_DEL_GRUPPO, GRUPPI } from '../../domain/gruppi';
  import type { ExerciseCode } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';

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
    { id: 'esercizi', foto: [] },
    { id: 'scelta', foto: ['scelta'] },
    { id: 'contenuti', foto: ['frase'] },
    { id: 'impostazioni', foto: ['impostazioni'] },
    { id: 'riconoscimento', foto: ['riconoscimento'] },
    { id: 'report', foto: ['report'] },
  ];

  const CAPITOLI = ORDINE.map((c) => ({ ...c, testo: t.capitoli[c.id] }));

  /** La fase da cui compare un esercizio; «Ritmo e melodia» si accende solo dalla fase 4. */
  function faseDi(e: ExerciseCode): number {
    if (e === 'RIT') return 4;
    return (
      FASI.find(
        (f) => LINGUAGGIO_DELLA_FASE[f].includes(e) || COGNITIVI_DELLA_FASE[f].includes(e),
      ) ?? 1
    );
  }

  /** Le schede degli esercizi, negli stessi gruppi della scelta dell'esercizio (HOME-5). */
  const GRUPPI_ESERCIZI = GRUPPI.map((g) => ({
    id: g,
    nome: testi.esercizio.gruppi[g],
    esercizi: ESERCIZI_DEL_GRUPPO[g].map((e) => ({
      id: e,
      nome: testi.caregiver.impostazioni.nomiEsercizi[e],
      fase: fmt(t.capitoli.esercizi.fase, { n: faseDi(e) }),
      cognitivo: e.startsWith('COG-'),
      ...t.capitoli.esercizi.schede[e as keyof typeof t.capitoli.esercizi.schede],
    })),
  }));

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
        {:else if c.id === 'esercizi'}
          <div class="gruppi-esercizi">
            {#each GRUPPI_ESERCIZI as g (g.id)}
              <section class="gruppo" data-gruppo={g.id}>
                <h3>{g.nome}</h3>
                <ul class="esercizi">
                  {#each g.esercizi as e (e.id)}
                    <li class={['esercizio', { cognitivo: e.cognitivo }]} data-esercizio={e.id}>
                      <div class="testa">
                        <strong>{e.nome}</strong>
                        <span class="fase">{e.fase}</span>
                      </div>
                      <p>{e.cosa}</p>
                      <p class="allena">
                        <strong>{t.capitoli.esercizi.allena}:</strong>
                        {e.allena}
                      </p>
                    </li>
                  {/each}
                </ul>
              </section>
            {/each}
          </div>
        {:else}
          <div class="foto">
            {#each c.foto as nome (nome)}
              <img src={url(nome)} alt="" loading="lazy" draggable="false" />
            {/each}
          </div>
        {/if}
        <div class="testi">
          <ul class="punti">
            {#each c.testo.punti as punto (punto)}
              <li>{punto}</li>
            {/each}
          </ul>
          {#if c.id === 'riconoscimento'}
            <ol class="passi-numerati" aria-label={c.testo.titolo}>
              {#each t.capitoli.riconoscimento.passi as passo, k (passo)}
                <li><span class="numero">{k + 1}</span><span>{passo}</span></li>
              {/each}
            </ol>
          {/if}
        </div>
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

  .testi {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .passi-numerati {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .passi-numerati li {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding: 12px 16px;
    border-radius: 14px;
    background: var(--colore-ascolto-tinta);
  }

  .passi-numerati .numero {
    background: var(--colore-ascolto-forte);
  }

  /* Il capitolo degli esercizi: i punti in alto, le schede a tutta larghezza sotto. */
  .corpo:has(.gruppi-esercizi) {
    grid-template-columns: 1fr;
  }

  .corpo:has(.gruppi-esercizi) .testi {
    order: -1;
  }

  .gruppi-esercizi {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .gruppo h3 {
    margin: 0 0 10px;
    font-size: 24px;
  }

  .esercizi {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 12px;
  }

  .esercizio {
    padding: 14px 18px;
    border-radius: 14px;
    border-left: 8px solid var(--colore-primario);
    background: var(--colore-primario-tinta);
    break-inside: avoid;
  }

  .esercizio.cognitivo {
    border-left-color: var(--colore-cognitivo);
    background: var(--colore-cognitivo-tinta);
  }

  .esercizio .testa {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: baseline;
  }

  .esercizio .fase {
    color: var(--colore-testo-secondario);
    font-size: 18px;
    font-weight: 700;
    white-space: nowrap;
  }

  .esercizio p {
    margin: 6px 0 0;
  }

  .esercizio .allena {
    color: var(--colore-testo-secondario);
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

    /* Il capitolo degli esercizi è lungo: può andare su più pagine, una scheda non si spezza. */
    .capitolo:has(.gruppi-esercizi) {
      break-inside: auto;
    }
  }
</style>
