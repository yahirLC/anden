import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatearToneladas } from '@/lib/formato';
import { motivoPrincipal, type PedidoEvaluado } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';
import { SEMAFORO } from './estado-semaforo';

/**
 * Un pedido en una línea que se lee de izquierda a derecha: quién es el
 * cliente, por qué preocupa y cuánto tiempo queda. El color de la franja y el
 * ícono dicen el estado; los demás datos están en el detalle.
 */
export function FilaPedido({ evaluado, seleccionado = false, compacta = false, href, alSeleccionar }: {
  evaluado: PedidoEvaluado;
  seleccionado?: boolean;
  /** En espacios angostos el motivo va debajo del cliente, no en su propia columna. */
  compacta?: boolean;
  href?: string;
  alSeleccionar?: (documento: string) => void;
}) {
  const { pedido, semaforo, holguraDias } = evaluado;
  const motivo = motivoPrincipal(evaluado);
  const { icono: Icono, trazo, fondo, etiqueta } = SEMAFORO[semaforo];
  const clase = cn(
    'group grid w-full grid-cols-[6px_minmax(0,1fr)_auto] items-center gap-x-4 pr-4 text-left transition-colors hover:bg-fondo focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta',
    !compacta && 'md:grid-cols-[6px_minmax(0,1.1fr)_minmax(0,1fr)_auto]',
    seleccionado && 'bg-marcador-tenue hover:bg-marcador-tenue',
  );
  const motivoTexto = motivo ? motivo.titulo : 'Sin señales de riesgo';

  const contenido = (
    <>
      <span className={cn('self-stretch', fondo)} aria-hidden />
      <span className="min-w-0 py-3">
        <span className="block truncate text-[15.5px] leading-snug font-semibold">{pedido.cliente}</span>
        <span className="mt-0.5 block truncate text-[13px] text-acero">
          Pedido {pedido.documentoVentas} · {pedido.descripcion} · {formatearToneladas(pedido.toneladasPedidas)} t
        </span>
        <span className={cn('mt-1.5 flex items-center gap-1.5 text-[13.5px]', !compacta && 'md:hidden')}>
          <Icono className={cn('size-4 shrink-0', trazo)} strokeWidth={2.2} aria-hidden />
          <span className="truncate">{motivoTexto}</span>
        </span>
      </span>
      <span className={cn('hidden min-w-0 items-center gap-2 text-[14px]', !compacta && 'md:flex')}>
        <Icono className={cn('size-4 shrink-0', trazo)} strokeWidth={2.2} aria-hidden />
        <span className={cn('truncate', !motivo && 'text-acero')}>{motivoTexto}</span>
      </span>
      <span className="flex items-center gap-3">
        <TiempoRestante dias={holguraDias} />
        <ChevronRight className="size-4 text-acero transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="sr-only">{etiqueta}</span>
    </>
  );

  const etiquetaAccesible = `Ver detalle del pedido ${pedido.documentoVentas}`;
  return href ? (
    <Link href={href} className={clase} aria-label={etiquetaAccesible}>{contenido}</Link>
  ) : (
    <button type="button" onClick={() => alSeleccionar?.(pedido.documentoVentas)} className={clase} aria-label={etiquetaAccesible}>{contenido}</button>
  );
}

/** "11 días de retraso" o "5 días para la entrega": el número grande, la explicación debajo. */
export function TiempoRestante({ dias }: { dias: number }) {
  const tarde = dias < 0;
  const n = Math.abs(dias);
  return (
    <span className="w-[92px] text-right leading-tight">
      <span className={cn('block ancho-cifra text-[18px]', tarde && 'text-retraso')}>{dias === 0 ? 'Hoy' : `${n} ${n === 1 ? 'día' : 'días'}`}</span>
      <span className="block text-[12px] text-acero">{tarde ? 'de retraso' : dias === 0 ? 'se entrega' : 'para la entrega'}</span>
    </span>
  );
}
