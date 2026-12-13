'use client';

import { ESQUEMAS, TIPOS_ARCHIVO } from '@/lib/datos/esquemas';
import { useDatos } from '@/lib/estado/datos-contexto';
import { formatearFecha, plural } from '@/lib/formato';

/** Marcador temporal mientras se construyen las vistas en las siguientes fases. */
export function VistaPendiente({ fase }: { fase: number }) {
  const { datos, fechaCorte } = useDatos();
  return (
    <section className="rounded-md border border-borde bg-card px-6 py-6 text-sm">
      <p className="font-medium">Esta vista se construye en la fase {fase}.</p>
      <p className="mt-1 text-acero">Datos disponibles al corte del {formatearFecha(fechaCorte!)}:</p>
      <ul className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {TIPOS_ARCHIVO.filter((tipo) => datos[tipo]).map((tipo) => (
          <li key={tipo}>
            {ESQUEMAS[tipo].nombre}: <span className="font-medium">{plural(datos[tipo]!.length, 'registro')}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
