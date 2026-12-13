/**
 * Fechas en UTC a medianoche: evitan corrimientos de un día por zona horaria
 * al escribir y leer Excel.
 */
const MS_POR_DIA = 86_400_000;

export function fecha(anio: number, mes: number, dia: number): Date {
  return new Date(Date.UTC(anio, mes - 1, dia));
}

export function sumarDias(base: Date, dias: number): Date {
  return new Date(base.getTime() + dias * MS_POR_DIA);
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: Date, hasta: Date): number {
  return Math.round((hasta.getTime() - desde.getTime()) / MS_POR_DIA);
}

/** Clave de mes "2026-08". */
export function claveMes(f: Date): string {
  return f.toISOString().slice(0, 7);
}

/** Si cae en sábado o domingo, la mueve al lunes siguiente. */
export function aDiaHabil(f: Date): Date {
  const dia = f.getUTCDay();
  if (dia === 6) return sumarDias(f, 2);
  if (dia === 0) return sumarDias(f, 1);
  return f;
}
