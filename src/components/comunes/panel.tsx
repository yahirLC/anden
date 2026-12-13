import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Contenedor con borde de 1 px y encabezado: la unidad básica de las vistas. */
export function Panel({
  titulo,
  detalle,
  acciones,
  children,
  className,
}: {
  titulo: ReactNode;
  detalle?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('min-w-0 rounded-[4px] border border-borde bg-white', className)}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-borde px-4 py-3">
        <h2 className="text-[14.5px] font-semibold">
          {titulo}
          {detalle && <span className="ml-2 text-[12.5px] font-normal text-acero">{detalle}</span>}
        </h2>
        {acciones}
      </header>
      {children}
    </section>
  );
}
