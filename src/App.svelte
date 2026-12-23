<script lang="ts">
  import AreaCaregiver from './ui/caregiver/AreaCaregiver.svelte';
  import Home from './ui/patient/Home.svelte';
  import Progressi from './ui/patient/Progressi.svelte';
  import SessioneProva from './ui/patient/SessioneProva.svelte';
  import { eAreaCaregiver } from './ui/percorso';
  import { router } from './ui/router.svelte';
</script>

{#if eAreaCaregiver(router.percorso)}
  <AreaCaregiver percorso={router.percorso} />
{:else if router.percorso.nome === 'sessione'}
  <SessioneProva />
{:else if router.percorso.nome === 'progressi'}
  <Progressi />
{:else}
  <Home />
{/if}
