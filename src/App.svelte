<script lang="ts">
  import AreaCaregiver from './ui/caregiver/AreaCaregiver.svelte';
  import Cammino from './ui/patient/Cammino.svelte';
  import Home from './ui/patient/Home.svelte';
  import Progressi from './ui/patient/Progressi.svelte';
  import Sessione from './ui/patient/Sessione.svelte';
  import { eAreaCaregiver } from './ui/percorso';
  import { router } from './ui/router.svelte';
</script>

{#if eAreaCaregiver(router.percorso)}
  <AreaCaregiver percorso={router.percorso} />
{:else if router.percorso.nome === 'sessione'}
  <Sessione />
{:else if router.percorso.nome === 'progressi'}
  <Progressi />
{:else if router.percorso.nome === 'cammino'}
  <Cammino />
{:else}
  <Home />
{/if}
