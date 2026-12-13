import { writeFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';

export interface Columna<T> {
  encabezado: string;
  valor: (fila: T) => string | number | Date | null;
  ancho: number;
  formato?: 'fecha' | 'toneladas' | 'importe' | 'entero';
}

const FORMATOS: Record<NonNullable<Columna<unknown>['formato']>, string> = {
  fecha: 'dd.mm.yyyy', // formato de fecha de SAP GUI en español
  toneladas: '#,##0.0',
  importe: '#,##0.00',
  entero: '#,##0',
};

/** Escribe una hoja con la forma de una exportación de SAP: una fila de encabezados y datos planos. */
export async function escribirLibro<T>(ruta: string, nombreHoja: string, columnas: Columna<T>[], filas: readonly T[]) {
  const datos = [
    columnas.map((c) => c.encabezado),
    ...filas.map((fila) => columnas.map((c) => c.valor(fila) ?? null)),
  ];
  // UTC: las fechas se generan a medianoche UTC; así no se corren un día según la zona horaria de quien ejecuta.
  const hoja = XLSX.utils.aoa_to_sheet(datos, { cellDates: true, UTC: true });

  columnas.forEach((columna, indice) => {
    if (!columna.formato) return;
    for (let fila = 1; fila <= filas.length; fila++) {
      const celda = hoja[XLSX.utils.encode_cell({ r: fila, c: indice })];
      if (celda) celda.z = FORMATOS[columna.formato];
    }
  });
  hoja['!cols'] = columnas.map((c) => ({ wch: c.ancho }));
  hoja['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: filas.length, c: columnas.length - 1 }) };

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, nombreHoja);
  await writeFile(ruta, XLSX.write(libro, { type: 'buffer', bookType: 'xlsx', compression: true }));
}
