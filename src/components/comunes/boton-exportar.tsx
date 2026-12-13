'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Botón de exportación con estado de carga y mensaje si falla. */
export function BotonExportar({ alExportar, deshabilitado = false }: { alExportar: () => Promise<void>; deshabilitado?: boolean }) {
  const [estado, setEstado] = useState<'listo' | 'exportando' | 'error'>('listo');

  async function exportar() {
    setEstado('exportando');
    try {
      await alExportar();
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      {estado === 'error' && <span className="text-xs text-retraso">No se pudo generar el archivo. Intenta de nuevo.</span>}
      <Button size="sm" onClick={exportar} disabled={deshabilitado || estado === 'exportando'}>
        {estado === 'exportando' ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
        Exportar a Excel
      </Button>
    </span>
  );
}
