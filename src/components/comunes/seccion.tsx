import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Un bloque de la página con un título que dice de qué trata y, si hace falta,
 * una línea que explica cómo leerlo. Separa por espacio, no por bordes.
 */
export function Seccion({ titulo, ayuda, acciones, children, className }: {
  titulo: string;
  ayuda?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('mb-10 min-w-0', className)}>
      <header className="mb-3.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="ancho-titulo text-[19px] leading-tight font-[650]">{titulo}</h2>
          {ayuda && <p className="mt-1 text-[14px] leading-snug text-acero">{ayuda}</p>}
        </div>
        {acciones}
      </header>
      {children}
    </section>
  );
}
