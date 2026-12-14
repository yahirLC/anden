import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Tabla de solo lectura. Las columnas se describen una vez (encabezado,
 * alineación, celda) y la tabla se encarga del estilo común.
 */
export interface Columna<T> {
  encabezado: ReactNode;
  celda: (fila: T) => ReactNode;
  alinear?: 'izquierda' | 'derecha';
  className?: string;
  /** Oculta la columna en pantallas chicas. */
  soloEscritorio?: boolean;
}

export function TablaDatos<T>({ columnas, filas, clave, resaltar }: { columnas: Columna<T>[]; filas: T[]; clave: (fila: T) => string; resaltar?: (fila: T) => boolean }) {
  const clases = (c: Columna<T>) => cn('px-3 first:pl-5 last:pr-5', c.alinear === 'derecha' && 'text-right', c.soloEscritorio && 'hidden lg:table-cell', c.className);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[14px]">
        <thead className="border-b border-borde bg-divisor/50">
          <tr>
            {columnas.map((c, i) => (
              <th key={i} className={cn('h-10 text-left text-[13px] font-medium whitespace-nowrap text-acero', clases(c))}>{c.encabezado}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={clave(fila)} className={cn('border-b border-divisor last:border-b-0', resaltar?.(fila) && 'bg-marcador-tenue')}>
              {columnas.map((c, i) => (
                <td key={i} className={cn('h-13 py-2', clases(c))}>{c.celda(fila)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Contenedor con borde para una tabla o gráfica dentro de una sección. */
export function Caja({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('min-w-0 overflow-hidden rounded-[6px] border border-borde bg-white', className)}>{children}</div>;
}
