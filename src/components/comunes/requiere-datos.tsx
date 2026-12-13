'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { FileSpreadsheet, FileWarning, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ESQUEMAS } from '@/lib/datos/esquemas';
import type { TipoArchivo } from '@/lib/datos/tipos';
import { tieneArchivos, useDatos } from '@/lib/estado/datos-contexto';
import { EstadoVacio } from './estado-vacio';

/**
 * Muestra la vista solo cuando están cargados los archivos que necesita.
 * Si no, explica qué falta y cómo resolverlo.
 */
export function RequiereDatos({ archivos, children }: { archivos: TipoArchivo[]; children: ReactNode }) {
  const { listo, datos, fuente, procesando, usarDatosEjemplo } = useDatos();

  if (!listo) return null;
  if (tieneArchivos(datos, archivos)) return <>{children}</>;

  if (fuente === null) {
    return (
      <EstadoVacio
        icono={FileSpreadsheet}
        titulo="Todavía no hay datos cargados"
        descripcion="Usa los datos de ejemplo para recorrer la herramienta, o sube tus exportaciones de SAP (VA05, ME2N, VL06O, MB52 y conteo físico). Los archivos se procesan en tu navegador y no salen de tu equipo."
        acciones={
          <>
            <Button onClick={usarDatosEjemplo} disabled={procesando}>
              {procesando && <Loader2 className="animate-spin" aria-hidden />}
              Usar datos de ejemplo
            </Button>
            <Button variant="outline" asChild>
              <Link href="/datos">Subir mis archivos</Link>
            </Button>
          </>
        }
      />
    );
  }

  const faltantes = archivos.filter((tipo) => datos[tipo] === undefined).map((tipo) => ESQUEMAS[tipo]);
  return (
    <EstadoVacio
      icono={FileWarning}
      titulo={faltantes.length === 1 ? `Falta el archivo de ${faltantes[0].nombre.toLowerCase()}` : 'Faltan archivos para esta vista'}
      descripcion={
        <>
          Esta vista necesita {faltantes.map((e, i) => (
            <span key={e.tipo}>
              {i > 0 && (i === faltantes.length - 1 ? ' y ' : ', ')}
              <strong className="font-medium text-texto">{e.nombre}</strong> ({e.transaccion})
            </span>
          ))}
          . {faltantes.length === 1 ? 'Súbelo' : 'Súbelos'} en Datos de trabajo; los archivos que ya cargaste se conservan.
        </>
      }
      acciones={
        <Button asChild>
          <Link href="/datos">Ir a Datos de trabajo</Link>
        </Button>
      }
    />
  );
}
