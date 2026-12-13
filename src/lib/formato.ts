/** Formatos de presentación en español de México. Las fechas se tratan en UTC (ver lib/datos/interpretar). */

const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fechaSinAnio = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const mesLargo = new Intl.DateTimeFormat('es-MX', { month: 'long', timeZone: 'UTC' });
const mesCorto = new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' });
const entero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const unDecimal = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const moneda = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });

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

/** 02 dic */
export function formatearFechaCorta(fecha: Date): string {
  return fechaSinAnio.format(fecha).replace('.', '').replace('-', ' ');
}

/** "2026-08" → "agosto" (largo) o "ago" (corto) */
export function nombreMes(clave: string, formato: 'largo' | 'corto' = 'largo'): string {
  const [anio, mes] = clave.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, 1));
  return (formato === 'largo' ? mesLargo : mesCorto).format(fecha).replace('.', '');
}

/** "2026-06" → "jun 2026" */
export function mesConAnio(clave: string): string {
  return `${nombreMes(clave, 'corto')} ${clave.slice(0, 4)}`;
}

/** 0.874 → "87.4" (sin el signo, para poner el % con otro estilo) */
export function formatearPorcentaje(proporcion: number): string {
  return unDecimal.format(proporcion * 100);
}

/** 240.04 → "240.0" */
export function formatearToneladas(valor: number): string {
  return unDecimal.format(valor);
}

/** −269501.3 → "−USD 269,501" */
export function formatearUsd(valor: number): string {
  const signo = valor < 0 ? '−' : '';
  return `${signo}USD ${moneda.format(Math.abs(valor))}`;
}

/** −3 → "−3 d" (con signo menos tipográfico) */
export function formatearDias(dias: number): string {
  return `${dias < 0 ? '−' : ''}${Math.abs(dias)} d`;
}

/** −263721 → { cifra: "−263.7", unidad: "mil USD" }; para cifras grandes en espacios angostos. */
export function usdCompacto(valor: number): { cifra: string; unidad: string } {
  const signo = valor < 0 ? '−' : '';
  const absoluto = Math.abs(valor);
  if (absoluto >= 1_000_000) return { cifra: `${signo}${unDecimal.format(absoluto / 1_000_000)}`, unidad: 'M USD' };
  if (absoluto >= 10_000) return { cifra: `${signo}${unDecimal.format(absoluto / 1_000)}`, unidad: 'mil USD' };
  return { cifra: `${signo}${moneda.format(absoluto)}`, unidad: 'USD' };
}

/** −263721 → "−USD 263.7 mil" */
export function formatearUsdCompacto(valor: number): string {
  const { cifra, unidad } = usdCompacto(valor);
  return `${cifra} ${unidad}`;
}

/** ["a", "b", "c"] → "a, b y c" */
export function enumerar(elementos: string[]): string {
  if (elementos.length <= 1) return elementos.join('');
  return `${elementos.slice(0, -1).join(', ')} y ${elementos.at(-1)}`;
}
