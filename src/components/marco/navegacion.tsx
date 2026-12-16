'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Database } from 'lucide-react';
import { LogoLinkedin } from '@/components/comunes/logo-linkedin';
import { formatearFecha } from '@/lib/formato';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { useDatos } from '@/lib/estado/datos-contexto';
import { AUTOR } from '@/lib/autor';
import { SECCIONES } from '@/lib/secciones';
import { cn } from '@/lib/utils';

/** Contenido del sidebar; se reutiliza en el menú deslizable del celular. */
export function Navegacion({ alNavegar }: { alNavegar?: () => void }) {
  const ruta = usePathname();
  const riesgo = useAnalisis()?.riesgo;
  const requierenAtencion = riesgo ? riesgo.conteo.retrasado + riesgo.conteo['en-riesgo'] : 0;

  return (
    <div className="flex h-full flex-col py-5">
      <div className="px-5 pb-6">
        <Link href="/" onClick={alNavegar} className="flex items-baseline gap-2 focus-visible:outline-2 focus-visible:outline-tinta">
          <span className="ancho-marca text-xl text-white">Andén</span>
          <span className="text-xs text-grafito-tenue">Torre de control</span>
        </Link>
        <p className="mt-1 text-xs text-grafito-tenue">
          por{' '}
          {AUTOR.linkedin ? (
            <a
              href={AUTOR.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-grafito-texto transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-tinta"
            >
              {AUTOR.nombre}
              <LogoLinkedin className="size-3" />
              <span className="sr-only"> (LinkedIn, se abre en otra pestaña)</span>
            </a>
          ) : (
            <span className="text-grafito-texto">{AUTOR.nombre}</span>
          )}
        </p>
      </div>

      <nav aria-label="Secciones">
        <ul>
          {SECCIONES.map(({ ruta: destino, titulo, icono: Icono }) => {
            const activa = ruta === destino;
            return (
              <li key={destino}>
                <Link
                  href={destino}
                  onClick={alNavegar}
                  aria-current={activa ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 border-l-[3px] border-transparent py-2.5 pr-4 pl-[17px] text-[13.5px] text-grafito-texto transition-colors hover:bg-grafito-activo hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta',
                    activa && 'border-marcador-claro bg-grafito-activo text-white',
                  )}
                >
                  <Icono className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                  {titulo}
                  {destino === '/pedidos' && requierenAtencion > 0 && (
                    <span
                      className="ml-auto rounded-[3px] bg-grafito-linea px-1.5 text-xs tabular-nums text-white"
                      title={`${requierenAtencion} pedidos retrasados o en riesgo`}
                    >
                      {requierenAtencion}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <FuenteActiva activa={ruta === '/datos'} alNavegar={alNavegar} />
      {AUTOR.linkedin && (
        <a
          href={AUTOR.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center gap-2 px-5 text-xs text-grafito-tenue transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-tinta"
        >
          <LogoLinkedin className="size-3.5" />
          LinkedIn de {AUTOR.nombre}
        </a>
      )}
    </div>
  );
}

function FuenteActiva({ activa, alNavegar }: { activa: boolean; alNavegar?: () => void }) {
  const { fuente, fechaCorte, archivos, listo } = useDatos();
  const cargados = Object.values(archivos).filter((a) => a.estado === 'cargado').length;

  return (
    <Link
      href="/datos"
      onClick={alNavegar}
      aria-current={activa ? 'page' : undefined}
      className={cn(
        'mt-auto block border-t border-grafito-linea px-5 pt-4 text-xs transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-tinta',
        activa ? 'text-white' : 'text-grafito-tenue',
      )}
    >
      <span className="flex items-center gap-2 font-medium text-grafito-texto">
        <Database className="size-3.5" strokeWidth={1.75} aria-hidden />
        Datos de trabajo
      </span>
      {listo && (
        <span className="mt-1 block">
          {fuente === null
            ? 'Sin datos cargados'
            : `${fuente === 'ejemplo' ? 'Datos de ejemplo' : 'Archivos propios'} · ${cargados} de 5 · corte ${formatearFecha(fechaCorte!)}`}
        </span>
      )}
    </Link>
  );
}
