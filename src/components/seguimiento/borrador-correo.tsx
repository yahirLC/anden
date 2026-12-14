'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { textoParaCopiar, type Borrador, type Destinatario } from '@/lib/seguimiento/correos';
import { cn } from '@/lib/utils';

const ETIQUETA: Record<Destinatario, string> = { cliente: 'Cliente', proveedor: 'Proveedor', transportista: 'Transportista' };

/**
 * Borradores de correo con pestañas por destinatario. Asunto y cuerpo se
 * pueden editar antes de copiar; las ediciones se conservan al cambiar de pestaña.
 */
export function BorradoresCorreo({ borradores }: { borradores: Borrador[] }) {
  const [activo, setActivo] = useState(0);
  const [ediciones, setEdiciones] = useState<Record<number, Borrador>>({});
  const borrador = ediciones[activo] ?? borradores[activo];
  if (!borrador) return null;
  const editar = (cambio: Partial<Borrador>) => setEdiciones((e) => ({ ...e, [activo]: { ...borrador, ...cambio } }));

  return (
    <div className="text-[14px]">
      {borradores.length > 1 && (
        <div role="tablist" aria-label="Destinatario" className="mb-3 flex border-b border-borde">
          {borradores.map((b, i) => (
            <button
              key={b.destinatario}
              role="tab"
              aria-selected={i === activo}
              onClick={() => setActivo(i)}
              className={cn(
                '-mb-px border-b-2 px-3 py-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta',
                i === activo ? 'border-marcador font-medium text-texto' : 'border-transparent text-acero hover:text-texto',
              )}
            >
              {ETIQUETA[b.destinatario]}
            </button>
          ))}
        </div>
      )}

      <p className="mb-2 text-acero">
        Para: <span className="text-texto">{borrador.para}</span>
      </p>
      <label className="mb-2 block">
        <span className="mb-1 block text-[13px] text-acero">Asunto</span>
        <input
          value={borrador.asunto}
          onChange={(e) => editar({ asunto: e.target.value })}
          className="h-8 w-full rounded-[3px] border border-borde bg-white px-2 focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-tinta"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] text-acero">Mensaje</span>
        <textarea
          value={borrador.cuerpo}
          onChange={(e) => editar({ cuerpo: e.target.value })}
          rows={12}
          className="w-full resize-y rounded-[3px] border border-borde bg-white px-2.5 py-2 leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-tinta"
        />
      </label>

      <div className="mt-2 flex flex-wrap gap-2">
        <BotonCopiar key={activo} texto={textoParaCopiar(borrador)} />
        <Button variant="outline" size="sm" asChild>
          <a href={`mailto:?subject=${encodeURIComponent(borrador.asunto)}&body=${encodeURIComponent(borrador.cuerpo)}`}>
            <Mail aria-hidden />
            Abrir en mi correo
          </a>
        </Button>
      </div>
    </div>
  );
}

function BotonCopiar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<'listo' | 'copiado' | 'error'>('listo');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado('copiado');
    } catch {
      setEstado('error');
    }
    setTimeout(() => setEstado('listo'), 2000);
  }

  return (
    <Button size="sm" onClick={copiar} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={estado}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.12 }}
          className="inline-flex items-center gap-1.5"
        >
          {estado === 'copiado' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {estado === 'copiado' ? 'Copiado' : estado === 'error' ? 'No se pudo copiar: selecciona el texto' : 'Copiar correo'}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
