/** Forma d'onda semplificata: `n` barre tra 0 e 1, dal picco di ogni tratto. */
export function barre(campioni: ArrayLike<number>, n: number): number[] {
  if (n <= 0) return [];
  if (campioni.length === 0) return Array.from({ length: n }, () => 0);
  const picchi = Array.from({ length: n }, (_, i) => {
    const da = Math.floor((i * campioni.length) / n);
    const a = Math.max(da + 1, Math.floor(((i + 1) * campioni.length) / n));
    let picco = 0;
    for (let k = da; k < a && k < campioni.length; k++)
      picco = Math.max(picco, Math.abs(campioni[k] ?? 0));
    return picco;
  });
  const massimo = Math.max(...picchi);
  return massimo === 0 ? picchi : picchi.map((p) => p / massimo);
}

/** Livello istantaneo (RMS) di un tratto di segnale, tra 0 e 1. */
export function livello(campioni: ArrayLike<number>): number {
  if (campioni.length === 0) return 0;
  let somma = 0;
  for (let i = 0; i < campioni.length; i++) somma += (campioni[i] ?? 0) ** 2;
  return Math.min(1, Math.sqrt(somma / campioni.length) * 3);
}
