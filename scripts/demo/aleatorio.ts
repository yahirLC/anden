/**
 * Generador pseudoaleatorio con semilla (mulberry32).
 * Con la misma semilla siempre produce los mismos datos, así los archivos de
 * ejemplo son reproducibles y los hallazgos no cambian entre ejecuciones.
 */
export class Aleatorio {
  private estado: number;

  constructor(semilla: number) {
    this.estado = semilla >>> 0;
  }

  /** Número en [0, 1). */
  siguiente(): number {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Entero entre min y max, ambos incluidos. */
  entero(min: number, max: number): number {
    return min + Math.floor(this.siguiente() * (max - min + 1));
  }

  /** Decimal entre min y max, redondeado. */
  decimal(min: number, max: number, decimales = 1): number {
    const factor = 10 ** decimales;
    return Math.round((min + this.siguiente() * (max - min)) * factor) / factor;
  }

  /** Devuelve true con probabilidad p. */
  probabilidad(p: number): boolean {
    return this.siguiente() < p;
  }

  elegir<T>(lista: readonly T[]): T {
    return lista[Math.floor(this.siguiente() * lista.length)];
  }

  elegirPonderado<T>(opciones: readonly { valor: T; peso: number }[]): T {
    const total = opciones.reduce((suma, o) => suma + o.peso, 0);
    let umbral = this.siguiente() * total;
    for (const opcion of opciones) {
      umbral -= opcion.peso;
      if (umbral < 0) return opcion.valor;
    }
    return opciones[opciones.length - 1].valor;
  }

  /** Toma n elementos distintos de la lista, sin repetir. */
  muestra<T>(lista: readonly T[], n: number): T[] {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(this.siguiente() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia.slice(0, n);
  }
}
