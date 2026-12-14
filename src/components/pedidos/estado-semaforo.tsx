import { CircleCheck, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { Semaforo } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';

/**
 * Cada estado lleva ícono y texto además del color: el ámbar y el verde se
 * confunden con daltonismo, y el ámbar no tiene contraste suficiente como texto.
 */
export const SEMAFORO: Record<Semaforo, { etiqueta: string; icono: LucideIcon; fondo: string; trazo: string; borde: string }> = {
  retrasado: { etiqueta: 'Retrasado', icono: OctagonAlert, fondo: 'bg-retraso', trazo: 'text-retraso', borde: 'border-t-retraso' },
  'en-riesgo': { etiqueta: 'En riesgo', icono: TriangleAlert, fondo: 'bg-riesgo', trazo: 'text-riesgo', borde: 'border-t-riesgo' },
  'en-tiempo': { etiqueta: 'En tiempo', icono: CircleCheck, fondo: 'bg-ok', trazo: 'text-ok', borde: 'border-t-ok' },
};

export const ORDEN_SEMAFORO: Semaforo[] = ['retrasado', 'en-riesgo', 'en-tiempo'];

export function EstadoSemaforo({ semaforo, className }: { semaforo: Semaforo; className?: string }) {
  const { etiqueta, icono: Icono, trazo } = SEMAFORO[semaforo];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[12.5px] whitespace-nowrap text-texto', className)}>
      <Icono className={cn('size-3.5 shrink-0', trazo)} strokeWidth={2} aria-hidden />
      {etiqueta}
    </span>
  );
}
