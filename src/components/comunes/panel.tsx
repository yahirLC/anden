import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Tarjeta con borde de 1 px y un encabezado: título arriba y, debajo, cómo leerla. */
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
    <section className={cn('min-w-0 rounded-[6px] border border-borde bg-white', className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b border-borde px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-[16px] leading-snug font-semibold">{titulo}</h2>
          {detalle && <p className="mt-0.5 text-[13.5px] leading-snug text-acero">{detalle}</p>}
        </div>
        {acciones}
      </header>
      {children}
    </section>
  );
}
