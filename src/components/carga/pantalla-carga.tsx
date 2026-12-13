'use client';

import Link from 'next/link';
import { Check, Loader2 } from 'lucide-react';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { Button } from '@/components/ui/button';
import { FECHA_CORTE_EJEMPLO } from '@/lib/datos/ejemplo';
import { useDatos } from '@/lib/estado/datos-contexto';
import { formatearFecha } from '@/lib/formato';
import { ListaArchivos } from './lista-archivos';
import { ZonaArchivos } from './zona-archivos';

export function PantallaCarga() {
  const { listo, fuente, datos, rechazados, procesando, usarDatosEjemplo, limpiarTodo, descartarRechazados } = useDatos();
  if (!listo) return null;

  return (
    <>
      <EncabezadoPagina
        titulo="Datos de trabajo"
        descripcion="Andén cruza cinco exportaciones de SAP. Se procesan en tu navegador: los archivos no salen de tu equipo."
        acciones={
          <>
            {fuente && (
              <Button variant="outline" onClick={limpiarTodo}>
                Quitar todos
              </Button>
            )}
            {datos.pedidos && (
              <Button asChild>
                <Link href="/">Ver resumen</Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="rounded-md border border-borde bg-card px-6 py-6">
          <h2 className="text-[14.5px] font-semibold">Datos de ejemplo</h2>
          <p className="mt-1 text-sm text-acero">
            400 pedidos de 12 clientes ficticios, de junio a diciembre de 2026, con sus órdenes de compra, entregas y conteo de inventario. Corte al{' '}
            {formatearFecha(FECHA_CORTE_EJEMPLO)}.
          </p>
          <div className="mt-4">
            {fuente === 'ejemplo' ? (
              <p className="flex items-center gap-2 text-sm font-medium text-ok">
                <Check className="size-4" aria-hidden /> En uso
              </p>
            ) : (
              <Button onClick={usarDatosEjemplo} disabled={procesando}>
                {procesando && <Loader2 className="animate-spin" aria-hidden />}
                Usar datos de ejemplo
              </Button>
            )}
            {fuente === 'propios' && <p className="mt-2 text-xs text-acero">Reemplaza los archivos que subiste.</p>}
          </div>
        </section>

        <ZonaArchivos />
      </div>

      {rechazados.length > 0 && (
        <section className="mt-4 rounded-md border border-retraso/40 bg-card px-4 py-3" aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-retraso">
              {rechazados.length === 1 ? 'Un archivo no se reconoció' : `${rechazados.length} archivos no se reconocieron`}
            </h2>
            <Button variant="ghost" size="sm" onClick={descartarRechazados}>
              Descartar aviso
            </Button>
          </div>
          <ul className="mt-1 space-y-2 text-sm">
            {rechazados.map((r, i) => (
              <li key={`${r.nombreArchivo}-${i}`}>
                <p className="font-medium">{r.nombreArchivo}</p>
                {r.errores.map((e) => (
                  <p key={e} className="text-acero">{e}</p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-4">
        <ListaArchivos />
      </div>
    </>
  );
}
