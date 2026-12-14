'use client';

import { useRef, useState, type DragEvent } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EXTENSIONES_ADMITIDAS } from '@/lib/datos/leer-archivo';
import { useDatos } from '@/lib/estado/datos-contexto';
import { cn } from '@/lib/utils';

/** Arrastrar y soltar o seleccionar. Acepta los cinco archivos a la vez; cada uno se identifica por su contenido. */
export function ZonaArchivos() {
  const { cargarArchivos, procesando } = useDatos();
  const selector = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const recibir = (lista: FileList | null) => {
    if (lista && lista.length > 0) void cargarArchivos(Array.from(lista));
  };

  const alSoltar = (evento: DragEvent) => {
    evento.preventDefault();
    setArrastrando(false);
    recibir(evento.dataTransfer.files);
  };

  return (
    <section
      aria-label="Subir archivos propios"
      onDragOver={(e) => {
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={alSoltar}
      className={cn(
        'flex flex-col justify-center rounded-md border border-dashed border-borde bg-card px-6 py-6 transition-colors',
        arrastrando && 'border-marcador bg-marcador-tenue',
      )}
    >
      <h2 className="text-[14.5px] font-semibold">Tus exportaciones de SAP</h2>
      <p className="mt-1 max-w-[56ch] text-sm text-acero">
        Arrastra aquí los archivos o selecciónalos. Puedes subir los cinco a la vez: cada uno se identifica por sus columnas, no por su nombre.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => selector.current?.click()} disabled={procesando}>
          {procesando ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
          {procesando ? 'Leyendo archivos…' : 'Seleccionar archivos'}
        </Button>
        <span className="text-xs text-acero">{EXTENSIONES_ADMITIDAS.join(', ')} · hasta 15 MB cada uno</span>
      </div>
      <input
        ref={selector}
        type="file"
        multiple
        accept={EXTENSIONES_ADMITIDAS.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          recibir(e.target.files);
          e.target.value = ''; // permite volver a subir el mismo archivo después de corregirlo
        }}
      />
    </section>
  );
}
