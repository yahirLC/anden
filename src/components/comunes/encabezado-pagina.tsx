import type { ReactNode } from 'react';

/** Título de la página y, debajo, en una frase, para qué sirve. */
export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="ancho-titulo text-[26px] leading-tight font-[680] sm:text-[30px]">{titulo}</h1>
        {descripcion && <p className="mt-1.5 max-w-[68ch] text-[15px] leading-snug text-acero">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}
