import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Pantalla sin contenido: dice qué falta y ofrece la acción para resolverlo. */
export function EstadoVacio({ icono: Icono, titulo, descripcion, acciones, className }: { icono: LucideIcon; titulo: string; descripcion: ReactNode; acciones?: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-md border border-borde bg-card px-6 py-8 md:px-8 md:py-10', className)}>
      <Icono className="mb-4 size-6 text-acero" strokeWidth={1.5} aria-hidden />
      <h2 className="ancho-titulo text-lg font-semibold">{titulo}</h2>
      <div className="mt-1.5 max-w-[60ch] text-sm text-acero">{descripcion}</div>
      {acciones && <div className="mt-5 flex flex-wrap gap-2">{acciones}</div>}
    </section>
  );
}
