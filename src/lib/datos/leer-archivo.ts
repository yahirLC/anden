import * as XLSX from 'xlsx';
import { ESQUEMAS, TIPOS_ARCHIVO, type DefinicionColumna, type EsquemaArchivo } from './esquemas';
import { esVacio, interpretarClave, interpretarFecha, interpretarNumero, interpretarTexto, normalizarEncabezado } from './interpretar';
import type { ConjuntoDatos, TipoArchivo } from './tipos';

export const EXTENSIONES_ADMITIDAS = ['.xlsx', '.xls', '.csv'];
const TAMANO_MAXIMO_MB = 15;
/** Filas que se revisan buscando los encabezados: SAP a veces exporta títulos arriba. */
const FILAS_A_REVISAR_PARA_ENCABEZADO = 15;
/** Si más de esta fracción de filas trae errores, se rechaza el archivo completo. */
const MAXIMO_FILAS_CON_ERROR = 0.1;
const ERRORES_DE_FILA_A_MOSTRAR = 5;

export type ResultadoLectura =
  | { ok: true; tipo: TipoArchivo; nombreArchivo: string; filas: ConjuntoDatos[TipoArchivo]; advertencias: string[] }
  | { ok: false; tipo: TipoArchivo | null; nombreArchivo: string; errores: string[] };

/**
 * Lee un archivo, identifica a cuál de las cinco exportaciones corresponde y lo
 * convierte al modelo de datos. Nunca lanza excepciones: los problemas vuelven
 * como mensajes que se muestran tal cual al usuario.
 */
export async function leerArchivo(archivo: File): Promise<ResultadoLectura> {
  const nombreArchivo = archivo.name;
  const fallo = (errores: string[], tipo: TipoArchivo | null = null): ResultadoLectura => ({ ok: false, tipo, nombreArchivo, errores });

  const extension = nombreArchivo.slice(nombreArchivo.lastIndexOf('.')).toLowerCase();
  if (!EXTENSIONES_ADMITIDAS.includes(extension)) {
    return fallo([`No es un archivo de Excel. Sube un archivo ${EXTENSIONES_ADMITIDAS.join(', ')}.`]);
  }
  if (archivo.size > TAMANO_MAXIMO_MB * 1024 * 1024) {
    const megas = (archivo.size / 1024 / 1024).toFixed(0);
    return fallo([`Pesa ${megas} MB y el límite es ${TAMANO_MAXIMO_MB} MB. Exporta solo el periodo que necesitas.`]);
  }

  let matriz: unknown[][];
  try {
    matriz = leerPrimeraHoja(await archivo.arrayBuffer(), extension === '.csv');
  } catch {
    return fallo(['No se pudo leer el archivo. Ábrelo en Excel, guárdalo como .xlsx y vuelve a subirlo.']);
  }

  return interpretarMatriz(nombreArchivo, matriz);
}

/** Separado de leerArchivo para poder probarlo sin un File del navegador. */
export function interpretarMatriz(nombreArchivo: string, matriz: unknown[][]): ResultadoLectura {
  const fallo = (errores: string[], tipo: TipoArchivo | null = null): ResultadoLectura => ({ ok: false, tipo, nombreArchivo, errores });

  const indiceEncabezado = encontrarFilaEncabezado(matriz);
  if (indiceEncabezado === null) {
    return fallo(['El archivo no tiene filas con datos.']);
  }
  const encabezados = matriz[indiceEncabezado].map((celda) => (esVacio(celda) ? '' : interpretarTexto(celda)));
  const esquema = identificarEsquema(encabezados);
  if (!esquema) {
    const encontrados = encabezados.filter(Boolean).slice(0, 8).join(', ');
    return fallo([
      'No corresponde a ninguna de las cinco exportaciones (VA05, ME2N, VL06O, MB52 o conteo físico).',
      `Encabezados encontrados: ${encontrados || 'ninguno'}.`,
    ]);
  }

  const posiciones = ubicarColumnas(esquema, encabezados);
  const faltantes = esquema.columnas.filter((c) => c.obligatoria && posiciones.get(c.campo) === undefined);
  if (faltantes.length > 0) {
    return fallo(
      [
        faltantes.length === 1
          ? `Falta la columna obligatoria: ${faltantes[0].encabezado}.`
          : `Faltan columnas obligatorias: ${faltantes.map((c) => c.encabezado).join(', ')}.`,
        `${faltantes.length === 1 ? 'Agrégala' : 'Agrégalas'} al layout de la exportación o renombra el encabezado como aparece aquí.`,
      ],
      esquema.tipo,
    );
  }

  const filasDatos = matriz.slice(indiceEncabezado + 1);
  const filas: Record<string, unknown>[] = [];
  const erroresDeFila: string[] = [];
  let filasConError = 0;

  filasDatos.forEach((celdas, desplazamiento) => {
    if (celdas.every(esVacio)) return;
    const numeroFilaExcel = indiceEncabezado + desplazamiento + 2;
    const { fila, errores } = convertirFila(esquema, posiciones, celdas, numeroFilaExcel);
    if (errores.length > 0) {
      filasConError++;
      erroresDeFila.push(...errores);
    } else {
      filas.push(fila);
    }
  });

  const totalFilas = filas.length + filasConError;
  if (totalFilas === 0) {
    return fallo(['Tiene encabezados pero ninguna fila con datos.'], esquema.tipo);
  }
  const detalleErrores = resumirErrores(erroresDeFila);
  if (filasConError / totalFilas > MAXIMO_FILAS_CON_ERROR) {
    return fallo([`${filasConError} de ${totalFilas} filas tienen datos que no se pueden leer.`, ...detalleErrores], esquema.tipo);
  }

  const advertencias: string[] = [];
  if (filasConError > 0) {
    advertencias.push(`Se omitieron ${filasConError} ${filasConError === 1 ? 'fila' : 'filas'} con datos que no se pueden leer.`, ...detalleErrores);
  }
  const duplicados = contarDuplicados(esquema.tipo, filas);
  if (duplicados > 0) {
    advertencias.push(`${duplicados} ${duplicados === 1 ? 'documento aparece' : 'documentos aparecen'} más de una vez; se conserva la primera fila.`);
  }

  return {
    ok: true,
    tipo: esquema.tipo,
    nombreArchivo,
    filas: quitarDuplicados(esquema.tipo, filas) as unknown as ConjuntoDatos[TipoArchivo],
    advertencias,
  };
}

// ── Pasos internos ──────────────────────────────────────────────────────────

function leerPrimeraHoja(contenido: ArrayBuffer, esCsv: boolean): unknown[][] {
  const libro = esCsv
    ? // En CSV se leen los valores como texto: así "04.06.2026" no se interpreta como mes/día.
      XLSX.read(decodificarTexto(contenido), { type: 'string', raw: true, dense: true })
    : XLSX.read(contenido, { type: 'array', cellDates: true, UTC: true, dense: true });
  const hoja = libro.Sheets[libro.SheetNames[0]];
  return XLSX.utils.sheet_to_json<unknown[]>(hoja, { header: 1, raw: true, defval: null, blankrows: false });
}

/** SAP exporta CSV en UTF-8 o en Windows-1252 según la configuración; se prueba UTF-8 primero. */
function decodificarTexto(contenido: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(contenido);
  } catch {
    return new TextDecoder('windows-1252').decode(contenido);
  }
}

const TODOS_LOS_ENCABEZADOS = new Set(
  TIPOS_ARCHIVO.flatMap((tipo) =>
    (ESQUEMAS[tipo].columnas as DefinicionColumna<unknown>[]).flatMap((c) => [c.encabezado, ...(c.alias ?? [])].map(normalizarEncabezado)),
  ),
);

/** La fila de encabezados es la que más nombres de columna conocidos contiene. */
function encontrarFilaEncabezado(matriz: unknown[][]): number | null {
  let mejorIndice = -1;
  let mejorCoincidencias = 0;
  const limite = Math.min(matriz.length, FILAS_A_REVISAR_PARA_ENCABEZADO);
  for (let indice = 0; indice < limite; indice++) {
    const coincidencias = matriz[indice].filter((c) => !esVacio(c) && TODOS_LOS_ENCABEZADOS.has(normalizarEncabezado(String(c)))).length;
    if (coincidencias > mejorCoincidencias) {
      mejorIndice = indice;
      mejorCoincidencias = coincidencias;
    }
  }
  if (mejorIndice >= 0) return mejorIndice;
  // Sin encabezados conocidos: se toma la primera fila no vacía para poder reportar cuáles trae.
  const primeraConDatos = matriz.findIndex((fila) => fila.some((c) => !esVacio(c)));
  return primeraConDatos >= 0 ? primeraConDatos : null;
}

type EsquemaGenerico = EsquemaArchivo<Record<string, unknown>>;

function nombresDe<T>(columna: DefinicionColumna<T>): string[] {
  return [columna.encabezado, ...(columna.alias ?? [])].map(normalizarEncabezado);
}

/** Elige el esquema con mayor proporción de columnas obligatorias presentes (mínimo 60%). */
function identificarEsquema(encabezados: string[]): EsquemaGenerico | null {
  const presentes = new Set(encabezados.map(normalizarEncabezado));
  let mejor: { esquema: EsquemaGenerico; proporcion: number } | null = null;

  for (const tipo of TIPOS_ARCHIVO) {
    const esquema = ESQUEMAS[tipo] as unknown as EsquemaGenerico;
    const obligatorias = esquema.columnas.filter((c) => c.obligatoria);
    const encontradas = obligatorias.filter((c) => nombresDe(c).some((n) => presentes.has(n))).length;
    const proporcion = encontradas / obligatorias.length;
    if (!mejor || proporcion > mejor.proporcion) mejor = { esquema, proporcion };
  }
  return mejor && mejor.proporcion >= 0.6 ? mejor.esquema : null;
}

function ubicarColumnas(esquema: EsquemaGenerico, encabezados: string[]): Map<string, number> {
  const normalizados = encabezados.map(normalizarEncabezado);
  const posiciones = new Map<string, number>();
  for (const columna of esquema.columnas) {
    // Primero el encabezado exacto, luego los alias, para no confundir columnas parecidas.
    for (const nombre of nombresDe(columna)) {
      const indice = normalizados.indexOf(nombre);
      if (indice >= 0 && ![...posiciones.values()].includes(indice)) {
        posiciones.set(columna.campo, indice);
        break;
      }
    }
  }
  return posiciones;
}

function convertirFila(esquema: EsquemaGenerico, posiciones: Map<string, number>, celdas: unknown[], numeroFila: number) {
  const fila: Record<string, unknown> = {};
  const errores: string[] = [];

  for (const columna of esquema.columnas) {
    const indice = posiciones.get(columna.campo);
    const crudo = indice === undefined ? null : celdas[indice];

    if (esVacio(crudo)) {
      if (columna.obligatoria && !columna.admiteVacio) {
        errores.push(`Fila ${numeroFila}, "${columna.encabezado}": está vacía.`);
      }
      // Cantidades vacías cuentan como cero (p. ej. nada entregado todavía).
      fila[columna.campo] = columna.tipo === 'numero' && columna.obligatoria ? 0 : null;
      continue;
    }

    const valor = convertirCelda(columna.tipo, crudo);
    if (valor === null) {
      const tipoEsperado = columna.tipo === 'fecha' ? 'una fecha válida' : 'un número';
      errores.push(`Fila ${numeroFila}, "${columna.encabezado}": "${interpretarTexto(crudo)}" no es ${tipoEsperado}.`);
    }
    fila[columna.campo] = valor;
  }
  return { fila, errores };
}

function convertirCelda(tipo: DefinicionColumna<unknown>['tipo'], crudo: unknown) {
  switch (tipo) {
    case 'texto': return interpretarTexto(crudo);
    case 'clave': return interpretarClave(crudo);
    case 'numero': return interpretarNumero(crudo);
    case 'fecha': return interpretarFecha(crudo);
  }
}

function resumirErrores(errores: string[]): string[] {
  if (errores.length <= ERRORES_DE_FILA_A_MOSTRAR) return errores;
  return [...errores.slice(0, ERRORES_DE_FILA_A_MOSTRAR), `Y ${errores.length - ERRORES_DE_FILA_A_MOSTRAR} errores más.`];
}

/** Campo que identifica un documento único; el inventario se identifica por material + almacén. */
const CLAVE_UNICA: Record<TipoArchivo, (fila: Record<string, unknown>) => string> = {
  pedidos: (f) => String(f.documentoVentas),
  ordenesCompra: (f) => String(f.documentoCompras),
  entregas: (f) => String(f.entrega),
  stockSistema: (f) => `${f.material}|${f.almacen}`,
  conteoFisico: (f) => `${f.material}|${f.almacen}`,
};

function contarDuplicados(tipo: TipoArchivo, filas: Record<string, unknown>[]): number {
  const claves = filas.map(CLAVE_UNICA[tipo]);
  return claves.length - new Set(claves).size;
}

function quitarDuplicados(tipo: TipoArchivo, filas: Record<string, unknown>[]) {
  const vistas = new Set<string>();
  return filas.filter((fila) => {
    const clave = CLAVE_UNICA[tipo](fila);
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });
}
