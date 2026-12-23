import { describe, expect, it } from 'vitest';
import { fraseReimpostaCorretta, improntaPin, pinValido, verificaPin } from './pin';

// Poche iterazioni nei test, per velocità; il formato è lo stesso.
const ITER = 1000;

describe('PIN (CARE-1, PRIV-4)', () => {
  it('accetta solo 4 cifre', () => {
    expect(pinValido('1234')).toBe(true);
    expect(pinValido('123')).toBe(false);
    expect(pinValido('12345')).toBe(false);
    expect(pinValido('12a4')).toBe(false);
  });

  it('verifica il PIN giusto e rifiuta quello sbagliato', async () => {
    const impronta = await improntaPin('2580', ITER);
    expect(await verificaPin('2580', impronta)).toBe(true);
    expect(await verificaPin('2581', impronta)).toBe(false);
  });

  it('non salva il PIN in chiaro e usa un sale diverso ogni volta', async () => {
    const a = await improntaPin('1234', ITER);
    const b = await improntaPin('1234', ITER);
    expect(a).not.toContain('1234');
    expect(a).not.toBe(b);
    expect(a.startsWith('pbkdf2-sha256$1000$')).toBe(true);
  });

  it('rifiuta un’impronta malformata o vuota', async () => {
    expect(await verificaPin('1234', '')).toBe(false);
    expect(await verificaPin('1234', 'md5$1$x$y')).toBe(false);
  });

  it('non crea impronte per PIN non validi', async () => {
    await expect(improntaPin('12', ITER)).rejects.toThrow();
  });

  it('riconosce la frase per reimpostare il PIN (C1)', () => {
    expect(fraseReimpostaCorretta('cancella pin')).toBe(true);
    expect(fraseReimpostaCorretta('  CANCELLA   PIN ')).toBe(true);
    expect(fraseReimpostaCorretta('cancella')).toBe(false);
  });
});
