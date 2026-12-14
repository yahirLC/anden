import { estadoContraMeta } from '@/lib/indicadores/contra-meta';
import { formatearPorcentaje } from '@/lib/formato';
import { cn } from '@/lib/utils';

const COLOR = { cumple: 'bg-ok', cerca: 'bg-riesgo', bajo: 'bg-retraso' } as const;

/**
 * Porcentaje con barra y marca de meta, para tablas. El texto lleva la cifra;
 * la barra solo ayuda a comparar renglones de un vistazo.
 */
export function BarraMeta({ tasa, meta }: { tasa: number | null; meta: number }) {
  if (tasa === null) return <span className="text-acero">Sin historial</span>;
  const estado = estadoContraMeta(tasa, meta);
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={cn('w-12 text-right tabular-nums', estado === 'bajo' && 'font-semibold text-retraso')}>{formatearPorcentaje(tasa)}%</span>
      <span className="relative hidden h-2 w-28 rounded-full bg-divisor sm:block" aria-hidden>
        <span className={cn('absolute inset-y-0 left-0 rounded-full', COLOR[estado])} style={{ width: `${tasa * 100}%` }} />
        <span className="absolute -top-[3px] h-3.5 w-0.5 bg-texto" style={{ left: `${meta * 100}%` }} />
      </span>
    </span>
  );
}
