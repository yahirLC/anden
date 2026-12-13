import type { ReactNode } from 'react';

export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="ancho-titulo text-[22px] leading-tight font-[650]">{titulo}</h1>
        {descripcion && <p className="mt-0.5 max-w-[72ch] text-[13px] text-acero">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}
