<!-- Impostazioni (CARE-5, HOME-2, FB-3, FB-7, FB-8, C2). Ogni modifica si salva subito. -->
<script lang="ts">
  import Frown from '@lucide/svelte/icons/frown';
  import Meh from '@lucide/svelte/icons/meh';
  import Play from '@lucide/svelte/icons/play';
  import Smile from '@lucide/svelte/icons/smile';
  import { fmt, perGenere, testi } from '../../i18n/it';
  import { eConquistata } from '../../domain/conquista';
  import {
    approvaCognitivi,
    eCognitivo,
    prossimaTappa,
    sbloccaFase,
    type ProssimaTappa,
  } from '../../domain/fasi';
  import type { ExerciseCode, Settings, Surprise } from '../../domain/types';
  import { andamentoUmore, umoreBassoDaSegnalare, type UmoreDelGiorno } from '../../domain/umore';
  import { tutteLeSessioni } from '../../data/repository/sessioni';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni, salvaImpostazioni } from '../../data/repository/impostazioni';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import { riproduci } from '../../audio/riproduttore';
  import RegistraAudio from './RegistraAudio.svelte';
  import RiconoscimentoVocale from './RiconoscimentoVocale.svelte';
  import SceltaPin from './SceltaPin.svelte';
  import Sorprese from './Sorprese.svelte';

  const t = testi.caregiver.impostazioni;
  const db = getDb();
  /**
   * Ultima fase con le schermate pronte (PATH-3): con M3 ci sono tutte. EX-RIT della fase 4
   * è facoltativo: si attiva a parte, solo su indicazione del logopedista (EX-4, decisione J7).
   */
  const FASE_MASSIMA = 4;
  /** Esercizi di linguaggio con la schermata pronta (fasi 1 e 2, e quelli già pronti di M3). */
  const ESERCIZI = [
    'ASC',
    'NOM',
    'AZI',
    'FRA',
    'DIA',
    'LEG',
    'SCR',
    'SIL',
  ] as const satisfies readonly ExerciseCode[];
  const COGNITIVI = [
    'COG-SEQ',
    'COG-ORD',
    'COG-ASF',
    'COG-NBK',
  ] as const satisfies readonly ExerciseCode[];
  const MASSIMO_COMPLIMENTI = 10;
  /** Giorni dell'andamento dell'umore mostrati al caregiver (FB-8). */
  const GIORNI_ANDAMENTO = 7;
  const giornoBreve = new Intl.DateTimeFormat('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
  });

  let s = $state<Settings | undefined>(undefined);
  let saluto = $state<Blob | undefined>(undefined);
  let complimenti = $state<{ id: string; blob: Blob }[]>([]);
  let nuovoComplimento = $state(0);
  let salvato = $state(false);
  let sceltaPin = $state(false);
  let pinCambiato = $state(false);
  let timerSalvato: ReturnType<typeof setTimeout> | undefined;
  let conquistate = $state(0);
  let umoreBasso = $state(false);
  let andamento = $state<UmoreDelGiorno[]>([]);
  const tappa = $derived<ProssimaTappa | undefined>(
    s ? prossimaTappa(s.phase, conquistate) : undefined,
  );

  async function carica(): Promise<void> {
    const imp = await leggiImpostazioni(db);
    s = imp;
    const esistenti = new Set((await db.words.toArray()).map((w) => w.id));
    conquistate = (await db.wordProgress.toArray()).filter(
      (p) => esistenti.has(p.wordId) && eConquistata(p.daysSaidUnaided),
    ).length;
    const sessioni = await tutteLeSessioni(db);
    umoreBasso = umoreBassoDaSegnalare(sessioni, Date.now());
    andamento = andamentoUmore(sessioni).slice(-GIORNI_ANDAMENTO);
    saluto = imp.greetingAudioId ? (await leggiMedia(db, imp.greetingAudioId))?.blob : undefined;
    const media = await Promise.all(imp.praiseAudioIds.map((id) => leggiMedia(db, id)));
    complimenti = media.flatMap((m) => (m ? [{ id: m.id, blob: m.blob }] : []));
  }

  $effect(() => {
    void carica();
  });

  async function salva(modifiche: Partial<Settings>): Promise<void> {
    s = await salvaImpostazioni(db, modifiche);
    salvato = true;
    clearTimeout(timerSalvato);
    timerSalvato = setTimeout(() => (salvato = false), 2000);
  }

  async function cambiaSaluto(blob: Blob): Promise<void> {
    const vecchio = s?.greetingAudioId;
    const m = await salvaMedia(db, 'audio', blob);
    await salva({ greetingAudioId: m.id });
    await eliminaMediaNonUsati(db, [vecchio]);
    saluto = blob;
  }

  async function aggiungiComplimento(blob: Blob): Promise<void> {
    if (!s) return;
    const m = await salvaMedia(db, 'audio', blob);
    await salva({ praiseAudioIds: [...s.praiseAudioIds, m.id] });
    complimenti = [...complimenti, { id: m.id, blob }];
    nuovoComplimento++;
  }

  async function eliminaComplimento(id: string): Promise<void> {
    if (!s) return;
    await salva({ praiseAudioIds: s.praiseAudioIds.filter((p) => p !== id) });
    await eliminaMediaNonUsati(db, [id]);
    complimenti = complimenti.filter((c) => c.id !== id);
  }

  /**
   * Modifiche calcolate dalle impostazioni salvate, una dopo l'altra: due tocchi rapidi su
   * caselle diverse non si sovrascrivono a vicenda.
   */
  let coda: Promise<void> = Promise.resolve();
  function aggiorna(calcola: (attuali: Settings) => Partial<Settings> | undefined): void {
    coda = coda.then(async () => {
      const modifiche = calcola(await leggiImpostazioni(db));
      if (modifiche) await salva(modifiche);
    });
  }

  function cambiaEsercizio(es: ExerciseCode, attivo: boolean): void {
    aggiorna((attuali) => {
      const altri = attuali.enabledExercises.filter((e) => e !== es);
      const nuovi = attivo ? [...altri, es] : altri;
      // Almeno un esercizio deve restare attivo.
      return nuovi.length > 0 ? { enabledExercises: nuovi } : undefined;
    });
  }

  /** COG-5: senza il parere del professionista gli esercizi cognitivi si spengono. */
  function cambiaApprovazione(approvati: boolean): void {
    aggiorna((attuali) =>
      approvati
        ? approvaCognitivi(attuali)
        : {
            cogApproved: false,
            enabledExercises: attuali.enabledExercises.filter((e) => !eCognitivo(e)),
          },
    );
  }

  /** PATH-3: la fase si apre solo con la conferma del caregiver, anche prima della soglia. */
  function apriFase(): void {
    const prossima = tappa;
    if (!prossima) return;
    if (!prossima.pronta && !confirm(fmt(t.faseConferma, { n: prossima.fase }))) return;
    aggiorna((attuali) => sbloccaFase(attuali, prossima.fase));
  }

  /** Le sorprese si salvano in fila con le altre modifiche (vedi `aggiorna`). */
  function cambiaSorprese(nuove: Surprise[]): Promise<void> {
    aggiorna(() => ({ surprises: nuove }));
    return coda;
  }

  /** Media del giorno arrotondata alla faccina più vicina: bene, così così, giù. */
  const FACCINE = {
    3: { icona: Smile, classe: 'bene' },
    2: { icona: Meh, classe: 'cosi' },
    1: { icona: Frown, classe: 'giu' },
  } as const;
  const righeUmore = $derived(
    andamento.map((g) => {
      const u = g.media >= 2.5 ? 3 : g.media >= 1.5 ? 2 : 1;
      return {
        giorno: g.giorno,
        data: giornoBreve.format(new Date(`${g.giorno}T12:00:00`)),
        nome: testi.fine.umori[u],
        ...FACCINE[u],
      };
    }),
  );

  const numero = (v: string, min: number, max: number): number =>
    Math.min(max, Math.max(min, Math.round(Number(v) || min)));
</script>

{#if s}
  <section class="impostazioni">
    <div class="riga">
      <h1>{t.titolo}</h1>
      {#if salvato}<span class="conferma" role="status">{t.salvato}</span>{/if}
    </div>

    <fieldset class="scheda" data-testid="fase">
      <legend>{t.fase}</legend>
      <p>
        <strong>
          {fmt(t.faseAttuale, { n: s.phase, nome: testi.cammino.fasi[s.phase].nome })}
        </strong>
      </p>
      {#if tappa && tappa.fase <= FASE_MASSIMA}
        <p class="nota">
          {tappa.soglia === undefined
            ? t.faseConLogopedista
            : fmt(t.faseSoglia, { n: conquistate, soglia: tappa.soglia, fase: tappa.fase })}
        </p>
        <button type="button" class="pulsante primario" onclick={apriFase}>
          {fmt(t.apriFase, { n: tappa.fase, nome: testi.cammino.fasi[tappa.fase].nome })}
        </button>
      {:else if tappa}
        <p class="nota">{t.faseNonAncora}</p>
      {/if}
    </fieldset>

    <fieldset class="scheda">
      <legend>{t.paziente}</legend>
      <label>
        <span class="etichetta">{t.nome}</span>
        <input
          class="campo"
          value={s.patientName}
          onchange={(e) => salva({ patientName: e.currentTarget.value.trim() })}
        />
      </label>
      <div role="radiogroup" aria-label={t.genere}>
        <span class="etichetta">{t.genere}</span>
        <div class="riga">
          {#each ['f', 'm'] as const as g (g)}
            <label class="scelta">
              <input
                type="radio"
                name="genere"
                checked={s.patientGender === g}
                onchange={() => salva({ patientGender: g })}
              />
              {t.generi[g]}
            </label>
          {/each}
        </div>
      </div>
      <div>
        <span class="etichetta">{t.saluto}</span>
        <RegistraAudio etichetta={t.salutoBreve} audio={saluto} oncambia={cambiaSaluto} />
      </div>
    </fieldset>

    <fieldset class="scheda">
      <legend>{t.allenamento}</legend>
      <div class="riga">
        <label>
          <span class="etichetta">{t.traguardo}</span>
          <input
            class="campo numero"
            type="number"
            min="5"
            max="60"
            step="5"
            value={s.dailyGoalMin}
            onchange={(e) => salva({ dailyGoalMin: numero(e.currentTarget.value, 5, 60) })}
          />
        </label>
        <label>
          <span class="etichetta">{t.parolePerSessione}</span>
          <input
            class="campo numero"
            type="number"
            min="5"
            max="20"
            value={s.sessionSize}
            onchange={(e) => salva({ sessionSize: numero(e.currentTarget.value, 5, 20) })}
          />
        </label>
      </div>
      <div>
        <span class="etichetta">{t.esercizi}</span>
        <div class="riga">
          {#each ESERCIZI as es (es)}
            <label class="scelta">
              <input
                type="checkbox"
                checked={s.enabledExercises.includes(es)}
                onchange={(e) => cambiaEsercizio(es, e.currentTarget.checked)}
              />
              {t.nomiEsercizi[es]}
            </label>
          {/each}
        </div>
        {#if s.phase === 4}
          <label class="scelta">
            <input
              type="checkbox"
              checked={s.enabledExercises.includes('RIT')}
              onchange={(e) => cambiaEsercizio('RIT', e.currentTarget.checked)}
            />
            {t.nomiEsercizi.RIT}
          </label>
          <p class="nota">{t.ritmoNota}</p>
        {/if}
      </div>
      <div>
        <span class="etichetta">{t.cognitivi}</span>
        <p class="nota">{t.cogNota}</p>
        <label class="scelta">
          <input
            type="checkbox"
            checked={s.cogApproved}
            onchange={(e) => cambiaApprovazione(e.currentTarget.checked)}
          />
          {t.cogApprovati}
        </label>
        {#if s.cogApproved}
          <div class="riga">
            {#each COGNITIVI as es (es)}
              <label class="scelta">
                <input
                  type="checkbox"
                  checked={s.enabledExercises.includes(es)}
                  onchange={(e) => cambiaEsercizio(es, e.currentTarget.checked)}
                />
                {t.nomiEsercizi[es]}
              </label>
            {/each}
          </div>
        {/if}
      </div>
      <div role="radiogroup" aria-label={t.modoAiuto}>
        <span class="etichetta">{t.modoAiuto}</span>
        {#each ['prova', 'facile'] as const as m (m)}
          <label class="scelta">
            <input
              type="radio"
              name="modo"
              checked={s.defaultHintMode === m}
              onchange={() => salva({ defaultHintMode: m })}
            />
            {t.modi[m]}
          </label>
        {/each}
      </div>
      <div class="riga">
        <label class="scelta">
          <input
            type="checkbox"
            checked={s.hintsEnabled}
            onchange={(e) => salva({ hintsEnabled: e.currentTarget.checked })}
          />
          {t.aiutiAttivi}
        </label>
        <label class="scelta">
          <input
            type="checkbox"
            checked={s.soundsOn}
            onchange={(e) => salva({ soundsOn: e.currentTarget.checked })}
          />
          {t.suoni}
        </label>
      </div>
      <div data-testid="promemoria">
        <div class="riga">
          <label>
            <span class="etichetta">{t.promemoriaOra}</span>
            <input
              class="campo numero"
              type="time"
              value={s.reminderTime ?? ''}
              onchange={(e) => {
                const ora = e.currentTarget.value;
                aggiorna(() => ({ reminderTime: ora }));
              }}
            />
          </label>
          {#if s.reminderTime}
            <button
              type="button"
              class="pulsante"
              onclick={() => aggiorna(() => ({ reminderTime: '' }))}
            >
              {t.promemoriaTogli}
            </button>
          {/if}
        </div>
        <p class="nota">{t.promemoriaNota}</p>
        <p class="nota">{t.promemoriaSveglia}</p>
        <ol class="nota passi">
          {#each t.promemoriaPassi as passo (passo)}<li>{passo}</li>{/each}
        </ol>
      </div>
      <div>
        <label class="scelta">
          <input
            type="checkbox"
            checked={s.themeChoice}
            onchange={(e) => {
              const attiva = e.currentTarget.checked;
              aggiorna(() => ({ themeChoice: attiva }));
            }}
          />
          {t.temaScelta}
        </label>
        <p class="nota">{t.temaNota}</p>
      </div>
      <div>
        <label class="scelta">
          <input
            type="checkbox"
            checked={s.exerciseChoice}
            data-testid="scelta-esercizio"
            onchange={(e) => {
              const attiva = e.currentTarget.checked;
              aggiorna(() => ({ exerciseChoice: attiva }));
            }}
          />
          {t.esercizioScelta}
        </label>
        <p class="nota">{t.esercizioNota}</p>
      </div>
    </fieldset>

    <RiconoscimentoVocale impostazioni={s} onsalva={(modifiche) => aggiorna(() => modifiche)} />

    <fieldset class="scheda">
      <legend>{t.complimenti}</legend>
      <p class="nota">
        {t.complimentiNota}
        {fmt(t.complimentiConteggio, { n: complimenti.length })}
      </p>
      {#if complimenti.length < 5}
        <p class="nota">
          {fmt(t.complimentiPochi, { brava: perGenere(testi.paziente.brava, s.patientGender) })}
        </p>
      {/if}
      <ul class="complimenti">
        {#each complimenti as c, i (c.id)}
          <li class="riga">
            <button
              type="button"
              class="pulsante tondo primario"
              aria-label={`${testi.caregiver.audio.ascolta} ${i + 1}`}
              onclick={() => riproduci(c.blob)}
            >
              <Play size={22} aria-hidden="true" />
            </button>
            <span>{i + 1}</span>
            <button type="button" class="pulsante" onclick={() => eliminaComplimento(c.id)}>
              {t.elimina}
            </button>
          </li>
        {/each}
      </ul>
      {#if complimenti.length < MASSIMO_COMPLIMENTI}
        {#key nuovoComplimento}
          <RegistraAudio
            etichetta={t.nuovoComplimento}
            audio={undefined}
            oncambia={aggiungiComplimento}
          />
        {/key}
      {/if}
    </fieldset>

    <fieldset class="scheda" data-testid="umore">
      <legend>{t.umore}</legend>
      {#if umoreBasso}
        <p class="avviso" role="status" data-testid="umore-basso">{t.umoreBasso}</p>
      {/if}
      <label class="scelta">
        <input
          type="checkbox"
          checked={s.moodEnabled}
          onchange={(e) => {
            const attivo = e.currentTarget.checked;
            aggiorna(() => ({ moodEnabled: attivo }));
          }}
        />
        {t.umoreAttivo}
      </label>
      <p class="nota">{t.umoreNota}</p>
      <div>
        <span class="etichetta">{t.umoreAndamento}</span>
        {#if righeUmore.length === 0}
          <p class="nota">{t.umoreNessuno}</p>
        {:else}
          <ul class="andamento">
            {#each righeUmore as g (g.giorno)}
              <li>
                <span class={['faccina', g.classe]}>
                  <g.icona size={36} aria-label={g.nome} />
                </span>
                <span>{g.data}</span>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </fieldset>

    <Sorprese sorprese={s.surprises} oncambia={cambiaSorprese} />

    <fieldset class="scheda">
      <legend>{t.sicurezza}</legend>
      {#if sceltaPin}
        <SceltaPin
          onscelto={async (impronta) => {
            await salva({ pinHash: impronta });
            sceltaPin = false;
            pinCambiato = true;
          }}
        />
        <button type="button" class="pulsante" onclick={() => (sceltaPin = false)}>
          {testi.caregiver.pin.annulla}
        </button>
      {:else}
        <div class="riga">
          <button
            type="button"
            class="pulsante"
            onclick={() => {
              sceltaPin = true;
              pinCambiato = false;
            }}
          >
            {t.cambiaPin}
          </button>
          {#if pinCambiato}<span class="conferma" role="status">{t.pinCambiato}</span>{/if}
        </div>
      {/if}
      <p class="nota">{testi.caregiver.pin.nota}</p>
    </fieldset>
  </section>
{/if}

<style>
  .impostazioni {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .impostazioni h1 {
    flex: 1;
  }

  fieldset {
    border: none;
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: 0;
  }

  legend {
    font-size: 24px;
    font-weight: 700;
    padding: 0;
    margin-bottom: 8px;
    float: left;
    width: 100%;
  }

  .numero {
    width: 160px;
  }

  .scelta {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
  }

  .scelta input {
    width: 28px;
    height: 28px;
  }

  .complimenti {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  p {
    margin: 0;
  }

  .passi {
    margin: 8px 0 0;
    padding-left: 28px;
  }

  .andamento {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }

  .andamento li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 72px;
  }

  .faccina {
    display: inline-flex;
  }

  .bene {
    color: var(--colore-primario);
  }

  .cosi {
    color: var(--colore-testo-secondario);
  }

  .giu {
    color: var(--colore-ascolto);
  }
</style>
