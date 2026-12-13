import { formatearDias } from '@/lib/formato';
import type { Semaforo } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';
import { SEMAFORO } from './estado-semaforo';

/** Con 30 días o más de holgura la barra queda casi vacía: el pedido no apremia. */
const DIAS_ESCALA = 30;

/**
 * Días del corte a la fecha prometida. La barra se llena conforme se acerca la
 * fecha (urgencia), y queda llena cuando ya pasó.
 */
export function BarraHolgura({ dias, semaforo, ocultarBarraEnCelular = false }: { dias: number; semaforo: Semaforo; ocultarBarraEnCelular?: boolean }) {
  const urgencia = dias < 0 ? 1 : Math.max(0.06, 1 - dias / DIAS_ESCALA);
  return (
    <span className="inline-flex items-center justify-end gap-2" title={dias < 0 ? `${Math.abs(dias)} días de retraso` : `${dias} días para la fecha prometida`}>
      <span className={cn('min-w-[3.25rem] text-right tabular-nums', dias < 0 && 'font-semibold text-retraso')}>{formatearDias(dias)}</span>
      <span className={cn('relative h-1.5 w-16 bg-divisor', ocultarBarraEnCelular && 'hidden sm:block')} aria-hidden>
        <span className={cn('absolute inset-y-0 left-0', SEMAFORO[semaforo].fondo)} style={{ width: `${urgencia * 100}%` }} />
      </span>
    </span>
  );
}
