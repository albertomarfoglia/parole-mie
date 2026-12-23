// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import EditorSillabe from './EditorSillabe.svelte';

describe('EditorSillabe (SYL-1)', () => {
  it('mostra le sillabe proposte come pulsanti', () => {
    render(EditorSillabe, { testo: 'caffè', sillabe: ['caf', 'fè'], oncambia: vi.fn() });
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['caf', 'fè']);
  });

  it('accetta una correzione che ricompone la parola', async () => {
    const oncambia = vi.fn();
    render(EditorSillabe, { testo: 'farmacia', sillabe: ['far', 'ma', 'cia'], oncambia });
    await fireEvent.click(screen.getByRole('button', { name: 'cia' }));
    const campo = screen.getByRole('textbox');
    expect(campo).toHaveValue('far-ma-cia');
    await fireEvent.input(campo, { target: { value: 'far-ma-ci-a' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Applica' }));
    expect(oncambia).toHaveBeenCalledWith(['far', 'ma', 'ci', 'a']);
  });

  it('non accetta sillabe che cambiano la parola', async () => {
    const oncambia = vi.fn();
    render(EditorSillabe, { testo: 'pane', sillabe: ['pa', 'ne'], oncambia });
    await fireEvent.click(screen.getByRole('button', { name: 'pa' }));
    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'pa-na' } });
    expect(screen.getByRole('button', { name: 'Applica' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('ricomporre la parola');
  });
});
