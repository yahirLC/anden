import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Tabla densa de solo lectura. Las columnas se describen una vez (encabezado,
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
  const clases = (c: Columna<T>) => cn('px-2.5 first:pl-4 last:pr-4', c.alinear === 'derecha' && 'text-right', c.soloEscritorio && 'hidden lg:table-cell', c.className);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead className="border-b border-borde">
          <tr>
            {columnas.map((c, i) => (
              <th key={i} className={cn('ancho-condensado h-9 text-left text-[12.5px] font-medium whitespace-nowrap text-acero', clases(c))}>{c.encabezado}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={clave(fila)} className={cn('border-b border-divisor last:border-b-0', resaltar?.(fila) && 'bg-marcador-tenue')}>
              {columnas.map((c, i) => (
                <td key={i} className={cn('h-11 py-1.5', clases(c))}>{c.celda(fila)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Frase con el hallazgo principal de un panel, calculada a partir de los datos. */
export function Hallazgo({ children }: { children: ReactNode }) {
  return <p className="border-b border-divisor px-4 py-2.5 text-[13px] text-acero">{children}</p>;
}
