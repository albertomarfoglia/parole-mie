<!--
  Report per il logopedista (CARE-6, COG-2): minuti per settimana, accuratezza senza aiuti e aiuto
  medio per parola ed esercizio, con l'andamento; i dialoghi a parte (EX-DIA); per i cognitivi
  solo minuti e livello.
  Si stampa dalla pagina (la barra e i pulsanti non escono) e ogni tabella si scarica in CSV.
-->
<script lang="ts">
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import { getDb } from '../../data/db';
  import { tutteLeParole } from '../../data/repository/parole';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import { elencoTemi } from '../../data/repository/temi';
  import {
    righeCognitivi,
    righeParole,
    righeSenzaParola,
    righeSettimane,
  } from '../../domain/report';
  import { giornoLocale } from '../../domain/tempo';
  import { fmt, testi } from '../../i18n/it';
  import {
    cellaPagina,
    csvDi,
    tabellaCognitivi,
    tabellaDialoghi,
    tabellaParole,
    tabellaSettimane,
    type Tabella,
  } from './reportCsv';

  const t = testi.caregiver.report;
  const db = getDb();
  const dataLunga = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long' });

  type Chiave = 'settimane' | 'parole' | 'dialoghi' | 'cognitivi';
  let tabelle = $state<Record<Chiave, Tabella> | undefined>(undefined);
  let creato = $state(Date.now());

  $effect(() => {
    void (async () => {
      const now = Date.now();
      const [parole, temi, progressi, tentativi, sessioni] = await Promise.all([
        tutteLeParole(db),
        elencoTemi(db),
        db.wordProgress.toArray(),
        db.attempts.toArray(),
        tutteLeSessioni(db),
      ]);
      creato = now;
      tabelle = {
        settimane: tabellaSettimane(righeSettimane(sessioni, tentativi, now).reverse()),
        parole: tabellaParole(
          righeParole({
            parole,
            temi: new Map(temi.map((x) => [x.id, x.name])),
            progressi: new Map(progressi.map((p) => [p.wordId, p])),
            tentativi,
            now,
          }),
        ),
        dialoghi: tabellaDialoghi(righeSenzaParola(tentativi)),
        cognitivi: tabellaCognitivi(righeCognitivi(tentativi)),
      };
    })();
  });

  function scarica(chiave: Chiave): void {
    if (!tabelle) return;
    // BOM: così i fogli di calcolo riconoscono le lettere accentate.
    const blob = new Blob(['\uFEFF', csvDi(tabelle[chiave])], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fmt(t.file[chiave], { data: giornoLocale(creato) });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  const SEZIONI: readonly { chiave: Chiave; titolo: string; vuoto: string }[] = [
    { chiave: 'settimane', titolo: t.settimane, vuoto: t.vuoto },
    { chiave: 'parole', titolo: t.parole, vuoto: t.nessunaParola },
    { chiave: 'dialoghi', titolo: t.dialoghi, vuoto: t.nessunDialogo },
    { chiave: 'cognitivi', titolo: t.cognitivi, vuoto: t.nessunCognitivo },
  ];
</script>

<section class="report" data-testid="report">
  <div class="riga">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario non-stampare" onclick={() => window.print()}>
      <Printer size={22} aria-hidden="true" />
      {t.stampa}
    </button>
  </div>
  <p class="nota">{fmt(t.creato, { data: dataLunga.format(creato) })}. {t.nota}</p>

  {#if tabelle}
    {#each SEZIONI as sezione (sezione.chiave)}
      {@render blocco(sezione.chiave, sezione.titolo, sezione.vuoto, tabelle[sezione.chiave])}
    {/each}
  {/if}
</section>

{#snippet blocco(chiave: Chiave, titolo: string, vuoto: string, tabella: Tabella)}
  <section class="scheda sezione" data-testid={`report-${chiave}`}>
    <div class="riga">
      <h2>{titolo}</h2>
      {#if tabella.righe.length > 0}
        <button type="button" class="pulsante non-stampare" onclick={() => scarica(chiave)}>
          <Download size={22} aria-hidden="true" />
          {t.scarica}
        </button>
      {/if}
    </div>
    {#if chiave === 'cognitivi'}<p class="nota">{t.cognitiviNota}</p>{/if}
    {#if chiave === 'dialoghi'}<p class="nota">{t.dialoghiNota}</p>{/if}
    {#if tabella.righe.length === 0}
      <p class="nota">{vuoto}</p>
    {:else}
      <div class="tabella">
        <table>
          <thead>
            <tr>
              {#each tabella.intestazione as colonna (colonna)}<th scope="col">{colonna}</th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each tabella.righe as riga, i (i)}
              <tr>
                {#each riga as valore, j (j)}
                  <td class={{ numero: typeof valore === 'number' }}>
                    {cellaPagina(valore, tabella.intestazione[j])}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
{/snippet}

<style>
  .report {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .report h1 {
    flex: 1;
  }

  h2 {
    flex: 1;
    margin: 0;
    font-size: 26px;
  }

  p {
    margin: 0;
  }

  .sezione {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .tabella {
    overflow-x: auto;
  }

  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 20px;
  }

  th,
  td {
    text-align: left;
    padding: 10px 12px;
    border-bottom: 1px solid var(--colore-bordo);
    vertical-align: top;
  }

  th {
    font-size: 18px;
    color: var(--colore-testo-secondario);
  }

  .numero {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  @media print {
    table {
      font-size: 11pt;
    }

    th {
      font-size: 10pt;
    }

    .sezione {
      break-inside: avoid-page;
    }
  }
</style>
