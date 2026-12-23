// @vitest-environment jsdom
import Play from '@lucide/svelte/icons/play';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import BigButton from './BigButton.svelte';

describe('BigButton', () => {
  it('è un pulsante con etichetta e icona nascosta agli screen reader', () => {
    render(BigButton, { etichetta: 'Allenati', icona: Play });
    const pulsante = screen.getByRole('button', { name: 'Allenati' });
    expect(pulsante).toHaveTextContent('Allenati');
    expect(pulsante.querySelector('.icona')).toHaveAttribute('aria-hidden', 'true');
  });

  it('esegue l’azione al tocco singolo', async () => {
    const onclick = vi.fn();
    render(BigButton, { etichetta: 'Avanti', onclick });
    await fireEvent.click(screen.getByRole('button'));
    expect(onclick).toHaveBeenCalledOnce();
  });

  it('usa la descrizione come nome accessibile', () => {
    render(BigButton, { etichetta: 'Ancora', descrizione: 'Ci riprovo' });
    expect(screen.getByRole('button', { name: 'Ci riprovo' })).toBeInTheDocument();
  });

  it('blocca il menu della pressione prolungata (A11Y-5)', async () => {
    render(BigButton, { etichetta: 'Fine' });
    const evento = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    screen.getByRole('button').dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
  });
});
