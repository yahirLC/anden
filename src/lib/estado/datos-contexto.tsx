'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { descargarArchivosEjemplo, FECHA_CORTE_EJEMPLO } from '@/lib/datos/ejemplo';
import { TIPOS_ARCHIVO } from '@/lib/datos/esquemas';
import { leerArchivo } from '@/lib/datos/leer-archivo';
import type { ConjuntoDatos, TipoArchivo } from '@/lib/datos/tipos';

export type EstadoArchivo =
  | { estado: 'pendiente' }
  | { estado: 'leyendo'; nombreArchivo: string }
  | { estado: 'cargado'; nombreArchivo: string; filas: number; advertencias: string[] }
  | { estado: 'error'; nombreArchivo: string; errores: string[] };

export interface ArchivoRechazado {
  nombreArchivo: string;
  errores: string[];
}

export type FuenteDatos = 'ejemplo' | 'propios';

interface EstadoDatos {
  datos: Partial<ConjuntoDatos>;
  archivos: Record<TipoArchivo, EstadoArchivo>;
  /** Archivos que no corresponden a ninguna de las cinco exportaciones. */
  rechazados: ArchivoRechazado[];
  fuente: FuenteDatos | null;
  /** "Hoy" para calcular vencimientos y holguras. */
  fechaCorte: Date | null;
}

interface ContextoDatos extends EstadoDatos {
  /** false mientras se recupera la sesión guardada; evita mostrar el estado vacío por un instante. */
  listo: boolean;
  procesando: boolean;
  usarDatosEjemplo: () => Promise<void>;
  cargarArchivos: (archivos: File[]) => Promise<void>;
  quitarArchivo: (tipo: TipoArchivo) => void;
  descartarRechazados: () => void;
  limpiarTodo: () => void;
}

const CLAVE_SESION = 'anden:datos:v1';

const archivosPendientes = () =>
  Object.fromEntries(TIPOS_ARCHIVO.map((tipo) => [tipo, { estado: 'pendiente' }])) as Record<TipoArchivo, EstadoArchivo>;

/** Función y no constante: cada estado nuevo debe tener sus propios objetos y arreglos. */
const estadoInicial = (): EstadoDatos => ({
  datos: {},
  archivos: archivosPendientes(),
  rechazados: [],
  fuente: null,
  fechaCorte: null,
});

const Contexto = createContext<ContextoDatos | null>(null);

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoDatos>(estadoInicial);
  const [listo, setListo] = useState(false);
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    // Recuperar la sesión guardada es una sincronización con un sistema externo (sessionStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEstado(leerSesion() ?? estadoInicial());
    setListo(true);
  }, []);

  useEffect(() => {
    if (listo) guardarSesion(estado);
  }, [estado, listo]);

  /** Lee los archivos y los incorpora. Si cambia la fuente (ejemplo ↔ propios) empieza de cero. */
  const incorporar = useCallback(async (archivos: File[], fuente: FuenteDatos, fechaCorte: Date) => {
    setProcesando(true);
    const resultados = await Promise.all(archivos.map(leerArchivo));

    setEstado((anterior) => {
      const reemplazar = anterior.fuente !== fuente;
      const siguiente: EstadoDatos = reemplazar
        ? { ...estadoInicial(), fuente, fechaCorte }
        : { ...anterior, datos: { ...anterior.datos }, archivos: { ...anterior.archivos }, rechazados: [...anterior.rechazados] };

      for (const resultado of resultados) {
        if (resultado.tipo === null) {
          siguiente.rechazados.push({ nombreArchivo: resultado.nombreArchivo, errores: resultado.errores });
        } else if (resultado.ok) {
          (siguiente.datos as Record<TipoArchivo, unknown>)[resultado.tipo] = resultado.filas;
          siguiente.archivos[resultado.tipo] = {
            estado: 'cargado',
            nombreArchivo: resultado.nombreArchivo,
            filas: resultado.filas.length,
            advertencias: resultado.advertencias,
          };
        } else {
          delete siguiente.datos[resultado.tipo];
          siguiente.archivos[resultado.tipo] = { estado: 'error', nombreArchivo: resultado.nombreArchivo, errores: resultado.errores };
        }
      }
      return siguiente;
    });
    setProcesando(false);
  }, []);

  const usarDatosEjemplo = useCallback(async () => {
    setProcesando(true);
    try {
      await incorporar(await descargarArchivosEjemplo(), 'ejemplo', FECHA_CORTE_EJEMPLO);
    } catch {
      setEstado((anterior) => ({
        ...anterior,
        rechazados: [...anterior.rechazados, { nombreArchivo: 'Datos de ejemplo', errores: ['No se pudieron descargar. Revisa tu conexión y vuelve a intentar.'] }],
      }));
      setProcesando(false);
    }
  }, [incorporar]);

  const cargarArchivos = useCallback((archivos: File[]) => incorporar(archivos, 'propios', hoyUtc()), [incorporar]);

  const quitarArchivo = useCallback((tipo: TipoArchivo) => {
    setEstado((anterior) => {
      const datos = { ...anterior.datos };
      delete datos[tipo];
      const archivos = { ...anterior.archivos, [tipo]: { estado: 'pendiente' } satisfies EstadoArchivo };
      const quedaAlgo = Object.values(archivos).some((a) => a.estado !== 'pendiente');
      return quedaAlgo ? { ...anterior, datos, archivos } : { ...estadoInicial(), rechazados: anterior.rechazados };
    });
  }, []);

  const descartarRechazados = useCallback(() => setEstado((anterior) => ({ ...anterior, rechazados: [] })), []);
  const limpiarTodo = useCallback(() => setEstado(estadoInicial()), []);

  const valor = useMemo<ContextoDatos>(
    () => ({ ...estado, listo, procesando, usarDatosEjemplo, cargarArchivos, quitarArchivo, descartarRechazados, limpiarTodo }),
    [estado, listo, procesando, usarDatosEjemplo, cargarArchivos, quitarArchivo, descartarRechazados, limpiarTodo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDatos(): ContextoDatos {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useDatos debe usarse dentro de <ProveedorDatos>.');
  return contexto;
}

/** Indica si ya están cargados todos los archivos que necesita una vista. */
export function tieneArchivos(datos: Partial<ConjuntoDatos>, tipos: readonly TipoArchivo[]): boolean {
  return tipos.every((tipo) => datos[tipo] !== undefined);
}

// ── Persistencia en la sesión del navegador ─────────────────────────────────

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function leerSesion(): EstadoDatos | null {
  try {
    const guardado = sessionStorage.getItem(CLAVE_SESION);
    if (!guardado) return null;
    // Las fechas se guardan como texto ISO; se reconstruyen como Date al leer.
    return JSON.parse(guardado, (_clave, valor) => (typeof valor === 'string' && FECHA_ISO.test(valor) ? new Date(valor) : valor));
  } catch {
    return null;
  }
}

function guardarSesion(estado: EstadoDatos) {
  try {
    if (estado.fuente === null && estado.rechazados.length === 0) sessionStorage.removeItem(CLAVE_SESION);
    else sessionStorage.setItem(CLAVE_SESION, JSON.stringify(estado));
  } catch {
    // Sin espacio en sessionStorage: los datos siguen en memoria hasta recargar la página.
  }
}

function hoyUtc(): Date {
  const ahora = new Date();
  return new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));
}
