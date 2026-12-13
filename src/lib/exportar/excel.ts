import { formatearFecha } from '@/lib/formato';

/**
 * Exporta lo que el usuario está viendo (ya filtrado) a un .xlsx. Las fechas
 * salen como fechas y los números como números, para que se puedan seguir
 * trabajando en Excel; los porcentajes y montos llevan su formato.
 */

export type FormatoCelda = 'fecha' | 'entero' | 'decimal' | 'porcentaje' | 'usd';

export interface ColumnaExcel<T> {
  encabezado: string;
  valor: (fila: T) => string | number | Date | null;
  formato?: FormatoCelda;
  /** Ancho en caracteres. */
  ancho?: number;
}

export interface HojaExcel<T> {
  nombre: string;
  columnas: ColumnaExcel<T>[];
  filas: readonly T[];
}

export interface DescripcionVista {
  /** Nombre de la vista, p. ej. "Pedidos en riesgo". */
  vista: string;
  corte: Date;
  /** Filtros aplicados en pantalla, en el orden en que se muestran. */
  filtros: [etiqueta: string, valor: string][];
}

const FORMATOS: Record<FormatoCelda, string> = {
  fecha: 'dd.mm.yyyy',
  entero: '#,##0',
  decimal: '#,##0.0',
  porcentaje: '0.0%',
  usd: '#,##0;-#,##0',
};

// Las hojas tienen columnas de tipos distintos; el tipo de fila se fija en cada vista.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CualquierHoja = HojaExcel<any>;

/** Arma el libro y lo descarga. SheetJS se carga solo al exportar para no pesar en la carga inicial. */
export async function exportarExcel(nombreArchivo: string, descripcion: DescripcionVista, hojas: CualquierHoja[]): Promise<void> {
  const XLSX = await import('xlsx');
  const libro = XLSX.utils.book_new();

  for (const { nombre, columnas, filas } of hojas) {
    const datos = [columnas.map((c) => c.encabezado), ...filas.map((fila) => columnas.map((c) => c.valor(fila) ?? null))];
    // UTC: las fechas del modelo son medianoche UTC; así no se recorren un día según la zona horaria.
    const hoja = XLSX.utils.aoa_to_sheet(datos, { cellDates: true, UTC: true });
    columnas.forEach((columna, indice) => {
      if (!columna.formato) return;
      for (let r = 1; r <= filas.length; r++) {
        const celda = hoja[XLSX.utils.encode_cell({ r, c: indice })];
        if (celda) celda.z = FORMATOS[columna.formato];
      }
    });
    hoja['!cols'] = columnas.map((c) => ({ wch: c.ancho ?? Math.max(10, c.encabezado.length + 2) }));
    if (filas.length > 0) hoja['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: filas.length, c: columnas.length - 1 }) };
    XLSX.utils.book_append_sheet(libro, hoja, nombre.slice(0, 31));
  }

  const filtros = XLSX.utils.aoa_to_sheet([
    ['Vista', descripcion.vista],
    ['Fecha de corte', formatearFecha(descripcion.corte)],
    ['Exportado', formatearFecha(new Date())],
    [],
    ['Filtro', 'Valor'],
    ...(descripcion.filtros.length > 0 ? descripcion.filtros : [['Sin filtros', 'Todos los registros']]),
  ]);
  filtros['!cols'] = [{ wch: 18 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(libro, filtros, 'Filtros');

  XLSX.writeFile(libro, nombreArchivo, { compression: true });
}

/** "anden_pedidos-en-riesgo_2026-12-11.xlsx" */
export function nombreArchivo(vista: string, corte: Date): string {
  const slug = vista.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `anden_${slug}_${corte.toISOString().slice(0, 10)}.xlsx`;
}

/** Deja solo los filtros con valor: [["Cliente", ""], ["Estado", "En riesgo"]] → [["Estado", "En riesgo"]]. */
export function filtrosActivos(pares: [string, string | null | undefined][]): [string, string][] {
  return pares.filter((par): par is [string, string] => typeof par[1] === 'string' && par[1].trim() !== '').map(([e, v]) => [e, v.trim()]);
}
