'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { analizar, type Analisis } from '@/lib/analisis/analizar';
import { useDatos } from './datos-contexto';

const Contexto = createContext<Analisis | null>(null);

/**
 * Calcula el análisis una sola vez por conjunto de datos y lo comparte con la
 * navegación y las vistas. Se recalcula solo cuando cambian los archivos o el corte.
 */
export function ProveedorAnalisis({ children }: { children: ReactNode }) {
  const { datos, fechaCorte } = useDatos();
  const analisis = useMemo(() => (fechaCorte ? analizar(datos, fechaCorte) : null), [datos, fechaCorte]);
  return <Contexto.Provider value={analisis}>{children}</Contexto.Provider>;
}

/** null mientras no hay datos cargados. */
export function useAnalisis(): Analisis | null {
  return useContext(Contexto);
}
