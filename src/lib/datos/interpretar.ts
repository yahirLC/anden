/**
 * Conversión de celdas de Excel/CSV a valores tipados. Funciones puras, sin
 * dependencias: aceptan los formatos con que SAP suele exportar.
 */

const MS_POR_DIA = 86_400_000;
/** Día cero de los números de serie de fecha de Excel. */
const ORIGEN_EXCEL = Date.UTC(1899, 11, 30);

/** "Fecha  prometida " → "fechaprometida": compara encabezados sin acentos, espacios ni signos. */
export function normalizarEncabezado(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function esVacio(valor: unknown): boolean {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '');
}

export function interpretarTexto(valor: unknown): string {
  return String(valor).trim();
}

/** Códigos para cruzar archivos: sin ceros a la izquierda (SAP exporta 0011001001 u 11001001). */
export function interpretarClave(valor: unknown): string {
  const texto = interpretarTexto(valor);
  return /^\d+$/.test(texto) ? texto.replace(/^0+(?=\d)/, '') : texto;
}

/**
 * Acepta número de Excel o texto en formato mexicano/estadounidense (1,234.5)
 * o europeo/SAP (1.234,5), y el signo negativo al final que usa SAP (150-).
 */
export function interpretarNumero(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== 'string') return null;

  let texto = valor.trim().replace(/\s/g, '');
  let signo = 1;
  if (texto.endsWith('-')) {
    signo = -1;
    texto = texto.slice(0, -1);
  }
  if (texto.startsWith('-')) {
    signo = -signo;
    texto = texto.slice(1);
  }
  if (!/^[\d.,]+$/.test(texto)) return null;

  const ultimaComa = texto.lastIndexOf(',');
  const ultimoPunto = texto.lastIndexOf('.');
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    // El separador que aparece al final es el decimal.
    texto = ultimaComa > ultimoPunto ? texto.replace(/\./g, '').replace(',', '.') : texto.replace(/,/g, '');
  } else if (ultimaComa >= 0) {
    // Solo comas: miles si forman grupos de tres (1,234,567), decimal si no (12,5).
    texto = /^\d{1,3}(,\d{3})+$/.test(texto) ? texto.replace(/,/g, '') : texto.replace(',', '.');
  } else if ((texto.match(/\./g) ?? []).length > 1) {
    texto = texto.replace(/\./g, ''); // 1.234.567
  }

  const numero = Number(texto);
  return Number.isFinite(numero) ? signo * numero : null;
}

/** Fecha a medianoche UTC. Acepta Date, número de serie de Excel, "dd.mm.aaaa", "dd/mm/aaaa" y "aaaa-mm-dd". */
export function interpretarFecha(valor: unknown): Date | null {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    // Redondea al día más cercano: Excel guarda fracciones que pueden dar 23:59:59.
    return new Date(Math.round(valor.getTime() / MS_POR_DIA) * MS_POR_DIA);
  }
  if (typeof valor === 'number') {
    const esSerieRazonable = valor > 20_000 && valor < 80_000; // 1954–2119
    return esSerieRazonable ? new Date(ORIGEN_EXCEL + Math.round(valor) * MS_POR_DIA) : null;
  }
  if (typeof valor !== 'string') return null;

  const texto = valor.trim();
  const diaMesAnio = texto.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (diaMesAnio) return fechaValida(Number(diaMesAnio[3]), Number(diaMesAnio[2]), Number(diaMesAnio[1]));
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/);
  if (iso) return fechaValida(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  return null;
}

function fechaValida(anio: number, mes: number, dia: number): Date | null {
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  const coincide = fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
  return coincide ? fecha : null;
}
