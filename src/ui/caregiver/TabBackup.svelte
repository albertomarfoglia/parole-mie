<!-- Backup ed esportazione (CARE-4): un file .zip da tenere fuori dal tablet; importazione con conferma. -->
<script lang="ts">
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import { fmt, testi } from '../../i18n/it';
  import { getDb } from '../../data/db';
  import {
    BackupNonValido,
    esportaBackup,
    importaBackup,
    nomeFileBackup,
    serveUnBackup,
  } from '../../data/backup';
  import { leggiImpostazioni, salvaImpostazioni } from '../../data/repository/impostazioni';

  const t = testi.caregiver.backup;
  const db = getDb();

  let ultimo = $state<number | undefined>(undefined);
  let ciSonoDati = $state(false);
  let spazioMb = $state<string | undefined>(undefined);
  let messaggio = $state<{ tipo: 'conferma' | 'avviso'; testo: string } | undefined>(undefined);
  let occupato = $state(false);
  let input = $state<HTMLInputElement | undefined>(undefined);

  const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeStyle: 'short' });

  async function carica(): Promise<void> {
    ultimo = (await leggiImpostazioni(db)).lastBackupAt;
    ciSonoDati = (await db.words.count()) > 0;
    const stima = await navigator.storage?.estimate?.();
    spazioMb = stima?.usage === undefined ? undefined : (stima.usage / 1_048_576).toFixed(1);
  }

  $effect(() => {
    void carica();
  });

  async function esporta(): Promise<void> {
    occupato = true;
    try {
      const now = Date.now();
      const { bytes } = await esportaBackup(db, now);
      const nome = nomeFileBackup(now);
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: 'application/zip' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      await salvaImpostazioni(db, { lastBackupAt: now });
      messaggio = { tipo: 'conferma', testo: fmt(t.esportato, { nome }) };
      await carica();
    } finally {
      occupato = false;
    }
  }

  async function importa(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || !confirm(t.confermaImporta)) return;
    occupato = true;
    try {
      const manifesto = await importaBackup(db, new Uint8Array(await file.arrayBuffer()));
      messaggio = {
        tipo: 'conferma',
        testo: fmt(t.importato, { parole: manifesto.conteggi['parole'] ?? 0 }),
      };
      await carica();
    } catch (errore) {
      const versione = errore instanceof BackupNonValido && errore.motivo === 'versione';
      messaggio = { tipo: 'avviso', testo: versione ? t.troppoNuovo : t.errore };
    } finally {
      occupato = false;
    }
  }
</script>

<section class="backup">
  <h1>{t.titolo}</h1>

  {#if serveUnBackup(ultimo, Date.now(), ciSonoDati)}<p class="avviso">
      {ultimo === undefined ? t.promemoriaMai : t.promemoria}
    </p>{/if}
  {#if messaggio}<p class={messaggio.tipo} role="status">{messaggio.testo}</p>{/if}

  <div class="scheda">
    <h2>{t.esporta}</h2>
    <p class="nota">{t.esportaNota}</p>
    <p>{ultimo === undefined ? t.mai : fmt(t.ultimo, { data: formatoData.format(ultimo) })}</p>
    <button type="button" class="pulsante primario" disabled={occupato} onclick={esporta}>
      <Download aria-hidden="true" />
      {t.esporta}
    </button>
  </div>

  <div class="scheda">
    <h2>{t.importa}</h2>
    <p class="nota">{t.importaNota}</p>
    <button type="button" class="pulsante" disabled={occupato} onclick={() => input?.click()}>
      <Upload aria-hidden="true" />
      {t.importa}
    </button>
    <input
      bind:this={input}
      type="file"
      accept=".zip,application/zip"
      hidden
      data-testid="importa-backup"
      onchange={importa}
    />
  </div>

  {#if spazioMb !== undefined}<p class="nota">{fmt(t.spazio, { mb: spazioMb })}</p>{/if}
</section>

<style>
  .backup {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 820px;
  }

  .scheda {
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  p {
    margin: 0;
  }
</style>
