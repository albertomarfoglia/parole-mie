// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import PinPad from './PinPad.svelte';

describe('PinPad', () => {
  it('chiama oncompleto alla quarta cifra e si svuota', async () => {
    const oncompleto = vi.fn();
    render(PinPad, { titolo: 'PIN', oncompleto });
    for (const c of ['1', '2', '9']) await fireEvent.click(screen.getByRole('button', { name: c }));
    expect(screen.getByRole('status')).toHaveAccessibleName('3 cifre su 4');
    await fireEvent.click(screen.getByRole('button', { name: '0' }));
    expect(oncompleto).toHaveBeenCalledWith('1290');
    expect(screen.getByRole('status')).toHaveAccessibleName('0 cifre su 4');
  });

  it('cancella l’ultima cifra', async () => {
    const oncompleto = vi.fn();
    render(PinPad, { titolo: 'PIN', oncompleto });
    await fireEvent.click(screen.getByRole('button', { name: '5' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Cancella l’ultima cifra' }));
    for (const c of ['1', '2', '3', '4'])
      await fireEvent.click(screen.getByRole('button', { name: c }));
    expect(oncompleto).toHaveBeenCalledWith('1234');
  });

  it('mostra l’errore come avviso', () => {
    render(PinPad, { titolo: 'PIN', errore: 'PIN non corretto. Riprova.', oncompleto: vi.fn() });
    expect(screen.getByRole('alert')).toHaveTextContent('PIN non corretto');
  });
});
