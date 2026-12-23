<!-- Scelta di un PIN nuovo: due volte lo stesso PIN, poi l'impronta da salvare. -->
<script lang="ts">
  import { testi } from '../../i18n/it';
  import { improntaPin } from '../../domain/pin';
  import PinPad from './PinPad.svelte';

  interface Props {
    onscelto: (impronta: string) => void | Promise<void>;
  }

  let { onscelto }: Props = $props();
  let primo = $state<string | undefined>(undefined);
  let errore = $state<string | undefined>(undefined);

  async function completo(pin: string): Promise<void> {
    if (primo === undefined) {
      primo = pin;
      errore = undefined;
      return;
    }
    if (pin !== primo) {
      primo = undefined;
      errore = testi.caregiver.pin.diversi;
      return;
    }
    await onscelto(await improntaPin(pin));
  }
</script>

{#key primo === undefined}
  <PinPad
    titolo={primo === undefined ? testi.caregiver.pin.scegli : testi.caregiver.pin.conferma}
    {errore}
    oncompleto={completo}
  />
{/key}
