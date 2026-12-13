'use client';

import { useState } from 'react';
import { ChevronDown, Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ESQUEMAS, TIPOS_ARCHIVO, type EsquemaArchivo } from '@/lib/datos/esquemas';
import type { TipoArchivo } from '@/lib/datos/tipos';
import { useDatos, type EstadoArchivo } from '@/lib/estado/datos-contexto';
import { plural } from '@/lib/formato';
import { vistasQueUsan } from '@/lib/secciones';
import { cn } from '@/lib/utils';

/** Color de la franja de estado, el mismo lenguaje que el semáforo de pedidos. */
function colorFranja(archivo: EstadoArchivo): string {
  switch (archivo.estado) {
    case 'pendiente': return 'bg-borde';
    case 'leyendo': return 'bg-cobalto';
    case 'cargado': return archivo.advertencias.length > 0 ? 'bg-riesgo' : 'bg-ok';
    case 'error': return 'bg-retraso';
  }
}

function textoEstado(archivo: EstadoArchivo): { texto: string; clase: string } {
  switch (archivo.estado) {
    case 'pendiente': return { texto: 'Sin cargar', clase: 'text-acero' };
    case 'leyendo': return { texto: 'Leyendo…', clase: 'text-acero' };
    case 'cargado':
      return archivo.advertencias.length > 0
        ? { texto: `${plural(archivo.filas, 'fila')} · con avisos`, clase: 'font-medium text-texto' }
        : { texto: plural(archivo.filas, 'fila'), clase: 'text-texto' };
    case 'error': return { texto: 'No se cargó', clase: 'text-retraso' };
  }
}

export function ListaArchivos() {
  const { archivos } = useDatos();
  return (
    <section className="rounded-md border border-borde bg-card">
      <div className="flex items-baseline justify-between border-b border-borde px-4 py-3">
        <h2 className="text-[14.5px] font-semibold">Archivos</h2>
        <span className="text-xs text-acero">
          {Object.values(archivos).filter((a) => a.estado === 'cargado').length} de {TIPOS_ARCHIVO.length} cargados
        </span>
      </div>
      <ul>
        {TIPOS_ARCHIVO.map((tipo) => (
          <FilaArchivo key={tipo} tipo={tipo} archivo={archivos[tipo]} />
        ))}
      </ul>
    </section>
  );
}

function FilaArchivo({ tipo, archivo }: { tipo: TipoArchivo; archivo: EstadoArchivo }) {
  const { quitarArchivo } = useDatos();
  const esquema = ESQUEMAS[tipo] as unknown as EsquemaArchivo<unknown>;
  const [abierta, setAbierta] = useState(false);
  const estado = textoEstado(archivo);
  const mensajes = archivo.estado === 'error' ? archivo.errores : archivo.estado === 'cargado' ? archivo.advertencias : [];
  // Los errores se muestran siempre; los avisos y las columnas, al expandir.
  const mostrarDetalle = abierta || archivo.estado === 'error';
  const idDetalle = `detalle-${tipo}`;

  return (
    <li className="grid grid-cols-[5px_minmax(0,1fr)] border-b border-divisor last:border-b-0">
      <span className={cn('block', colorFranja(archivo))} aria-hidden />
      <div className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="min-w-0 flex-1 basis-56">
            <p className="font-medium">
              {esquema.nombre} <span className="font-normal text-acero">· {esquema.transaccion}</span>
            </p>
            <p className="text-xs text-acero">Necesario para: {vistasQueUsan(tipo).join(', ')}</p>
          </div>
          <div className="min-w-0 basis-48 text-sm">
            <p className={estado.clase}>{estado.texto}</p>
            {'nombreArchivo' in archivo && <p className="truncate text-xs text-acero" title={archivo.nombreArchivo}>{archivo.nombreArchivo}</p>}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setAbierta((a) => !a)} aria-expanded={mostrarDetalle} aria-controls={idDetalle}>
              Columnas
              <ChevronDown className={cn('transition-transform', mostrarDetalle && 'rotate-180')} aria-hidden />
            </Button>
            {archivo.estado === 'cargado' || archivo.estado === 'error' ? (
              <Button variant="ghost" size="icon-sm" onClick={() => quitarArchivo(tipo)} aria-label={`Quitar ${esquema.nombre.toLowerCase()}`} title="Quitar">
                <X aria-hidden />
              </Button>
            ) : (
              <Button variant="ghost" size="icon-sm" asChild title="Descargar archivo de ejemplo">
                <a href={esquema.archivoEjemplo} download aria-label={`Descargar ejemplo de ${esquema.nombre.toLowerCase()}`}>
                  <Download aria-hidden />
                </a>
              </Button>
            )}
          </div>
        </div>

        {mostrarDetalle && (
          <div id={idDetalle} className="mt-3 space-y-3 text-sm">
            {mensajes.length > 0 && (
              <ul className={cn('space-y-0.5 border-l-2 pl-3', archivo.estado === 'error' ? 'border-retraso' : 'border-riesgo')}>
                {mensajes.map((mensaje) => (
                  <li key={mensaje}>{mensaje}</li>
                ))}
              </ul>
            )}
            <ColumnasEsperadas esquema={esquema} />
          </div>
        )}
      </div>
    </li>
  );
}

function ColumnasEsperadas({ esquema }: { esquema: EsquemaArchivo<unknown> }) {
  const obligatorias = esquema.columnas.filter((c) => c.obligatoria);
  const opcionales = esquema.columnas.filter((c) => !c.obligatoria);
  return (
    <div className="grid gap-3 text-xs sm:grid-cols-2">
      <div>
        <p className="mb-1 text-acero">Columnas obligatorias</p>
        <p className="leading-relaxed">{obligatorias.map((c) => c.encabezado).join(' · ')}</p>
      </div>
      <div>
        <p className="mb-1 text-acero">Opcionales</p>
        <p className="leading-relaxed">{opcionales.map((c) => c.encabezado).join(' · ')}</p>
      </div>
      <p className="text-acero sm:col-span-2">
        {esquema.descripcion}{' '}
        <a href={esquema.archivoEjemplo} download className="text-cobalto underline-offset-2 hover:underline">
          Descargar el archivo de ejemplo
        </a>{' '}
        para ver el formato.
      </p>
    </div>
  );
}
