/** Operaciones de fecha sobre días UTC (las fechas del modelo están a medianoche UTC). */

const MS_POR_DIA = 86_400_000;

/** Días de `desde` a `hasta`: positivo si `hasta` es posterior. */
export function diasEntre(desde: Date, hasta: Date): number {
  return Math.round((hasta.getTime() - desde.getTime()) / MS_POR_DIA);
}

export function sumarDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getTime() + dias * MS_POR_DIA);
}

/** "2026-08" */
export function claveMes(fecha: Date): string {
  return fecha.toISOString().slice(0, 7);
}

/** Primer día del mes que está `meses` antes del mes de `fecha`. */
export function inicioDeMes(fecha: Date, mesesAtras = 0): Date {
  return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() - mesesAtras, 1));
}

/** Suma días hábiles (lunes a viernes). Sirve para fijar plazos de respuesta en correos. */
export function sumarDiasHabiles(fecha: Date, dias: number): Date {
  let resultado = fecha;
  let restantes = dias;
  while (restantes > 0) {
    resultado = sumarDias(resultado, 1);
    const dia = resultado.getUTCDay();
    if (dia !== 0 && dia !== 6) restantes--;
  }
  return resultado;
}
