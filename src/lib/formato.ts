/** Formatos de presentación en español de México. Las fechas se tratan en UTC (ver lib/datos/interpretar). */

const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const entero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });

/** 11 dic 2026 */
export function formatearFecha(fecha: Date): string {
  return fechaCorta.format(fecha).replace('.', '');
}

/** 18,940 */
export function formatearEntero(valor: number): string {
  return entero.format(valor);
}

/** "1 fila" / "400 filas" */
export function plural(cantidad: number, singular: string, pluralTexto = `${singular}s`): string {
  return `${formatearEntero(cantidad)} ${cantidad === 1 ? singular : pluralTexto}`;
}
