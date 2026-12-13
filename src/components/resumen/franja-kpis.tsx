import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Analisis } from '@/lib/analisis/analizar';
import { estadoContraMeta, type EstadoContraMeta } from '@/lib/indicadores/contra-meta';
import { METAS } from '@/lib/indicadores/metas';
import { formatearEntero, formatearPorcentaje } from '@/lib/formato';
import { cn } from '@/lib/utils';

const COLOR_ESTADO: Record<EstadoContraMeta, string> = { cumple: 'bg-ok', cerca: 'bg-riesgo', bajo: 'bg-retraso' };

interface Indicador {
  etiqueta: string;
  valor: string;
  unidad?: string;
  /** Proporción 0–1 que llena el medidor. */
  medidor: number;
  estado: EstadoContraMeta;
  meta?: number;
  pieIzquierdo: ReactNode;
  pieDerecho: ReactNode;
}

/**
 * Los cinco indicadores en una sola franja. Cada uno con su medidor y la marca
 * de la meta, para leer de un vistazo qué tan lejos está.
 */
export function FranjaKpis({ analisis }: { analisis: Analisis }) {
  const { cumplimiento, inventario, compras } = analisis;
  const celdas: ReactNode[] = [];

  if (cumplimiento) {
    const { global } = cumplimiento;
    const porcentaje = (tasa: number | null, meta: number, etiqueta: string, cumplen: number): Indicador | null =>
      tasa === null ? null : {
        etiqueta,
        valor: formatearPorcentaje(tasa),
        unidad: '%',
        medidor: tasa,
        estado: estadoContraMeta(tasa, meta),
        meta,
        pieIzquierdo: `Meta ${formatearPorcentaje(meta).replace('.0', '')}%`,
        pieDerecho: <BrechaMeta valor={tasa} meta={meta} respaldo={`${formatearEntero(cumplen)} de ${formatearEntero(global.pedidos)}`} />,
      };
    for (const indicador of [
      porcentaje(global.tasaOtif, METAS.otif, 'OTIF', global.otif),
      porcentaje(global.tasaATiempo, METAS.aTiempo, 'Entregado a tiempo', global.aTiempo),
      porcentaje(global.tasaCompleto, METAS.completo, 'Entregado completo', global.completos),
    ]) {
      celdas.push(indicador ? <CeldaIndicador key={indicador.etiqueta} {...indicador} /> : null);
    }
  }

  if (inventario && inventario.exactitud.tasa !== null) {
    const { tasa, cuadran, total } = inventario.exactitud;
    celdas.push(
      <CeldaIndicador
        key="exactitud"
        etiqueta="Exactitud de inventario"
        valor={formatearPorcentaje(tasa)}
        unidad="%"
        medidor={tasa}
        estado={estadoContraMeta(tasa, METAS.exactitudInventario)}
        meta={METAS.exactitudInventario}
        pieIzquierdo={`Meta ${formatearPorcentaje(METAS.exactitudInventario).replace('.0', '')}%`}
        pieDerecho={`${formatearEntero(cuadran)} de ${formatearEntero(total)} renglones`}
      />,
    );
  } else {
    celdas.push(<CeldaSinDatos key="exactitud" etiqueta="Exactitud de inventario" falta="inventario en sistema (MB52) y conteo físico" />);
  }

  if (compras) {
    const vencidas = compras.vencidas.length;
    const proporcion = compras.abiertas > 0 ? vencidas / compras.abiertas : 0;
    celdas.push(
      <CeldaIndicador
        key="ocs"
        etiqueta="OCs vencidas"
        valor={formatearEntero(vencidas)}
        medidor={proporcion}
        estado={vencidas === 0 ? 'cumple' : proporcion <= 0.1 ? 'cerca' : 'bajo'}
        pieIzquierdo={`de ${formatearEntero(compras.abiertas)} abiertas`}
        pieDerecho={compras.principalVencidas ? `${compras.principalVencidas.ocs} de ${compras.principalVencidas.proveedor}` : 'Sin atrasos'}
      />,
    );
  } else {
    celdas.push(<CeldaSinDatos key="ocs" etiqueta="OCs vencidas" falta="órdenes de compra (ME2N)" />);
  }

  return (
    <section aria-label="Indicadores" className="mb-4 grid grid-cols-2 rounded-[4px] border border-borde bg-white sm:grid-cols-3 xl:grid-cols-5">
      {celdas}
    </section>
  );
}

const CLASE_CELDA = 'min-w-0 last:col-span-2 sm:last:col-span-1 border-b border-l border-borde px-4 pt-3.5 pb-3 [&:nth-child(2n+1)]:border-l-0 sm:[&:nth-child(2n+1)]:border-l sm:[&:nth-child(3n+1)]:border-l-0 xl:border-b-0 xl:[&:nth-child(3n+1)]:border-l xl:first:border-l-0';

function CeldaIndicador({ etiqueta, valor, unidad, medidor, estado, meta, pieIzquierdo, pieDerecho }: Indicador) {
  return (
    <div className={CLASE_CELDA}>
      <p className="text-[12.5px] text-acero">{etiqueta}</p>
      {/* Cifras proporcionales en el número grande: los tabulares dejan huecos en tamaños grandes. */}
      <p className="ancho-cifra text-[30px] leading-[1.15] tracking-[-0.01em] [font-variant-numeric:proportional-nums]">
        {valor}
        {unidad && <small className="ml-px text-base font-medium text-acero">{unidad}</small>}
      </p>
      <div className="relative mt-2 h-1 rounded-[1px] bg-divisor" role="presentation">
        <span className={cn('absolute inset-y-0 left-0 rounded-[1px]', COLOR_ESTADO[estado])} style={{ width: `${Math.min(1, medidor) * 100}%` }} />
        {meta !== undefined && <span className="absolute -top-[3px] h-2.5 w-0.5 bg-texto" style={{ left: `${meta * 100}%` }} title={`Meta ${formatearPorcentaje(meta)}%`} />}
      </div>
      <p className="mt-1.5 flex justify-between gap-2 text-xs text-acero">
        <span className="whitespace-nowrap">{pieIzquierdo}</span>
        <span className="truncate text-right" title={typeof pieDerecho === 'string' ? pieDerecho : undefined}>{pieDerecho}</span>
      </p>
    </div>
  );
}

function CeldaSinDatos({ etiqueta, falta }: { etiqueta: string; falta: string }) {
  return (
    <div className={CLASE_CELDA}>
      <p className="text-[12.5px] text-acero">{etiqueta}</p>
      <p className="ancho-cifra text-[30px] leading-[1.15] text-borde">—</p>
      <p className="mt-2 text-xs text-acero">
        Falta {falta}.{' '}
        <Link href="/datos" className="text-cobalto underline-offset-2 hover:underline">Cargar</Link>
      </p>
    </div>
  );
}

/** Debajo de la meta muestra la brecha en puntos; si cumple, el respaldo (n de N). */
function BrechaMeta({ valor, meta, respaldo }: { valor: number; meta: number; respaldo: string }) {
  if (valor >= meta) return <>{respaldo}</>;
  const puntos = (meta - valor) * 100;
  return <span className={cn(estadoContraMeta(valor, meta) === 'bajo' && 'text-retraso')}>−{puntos.toFixed(1)} pts</span>;
}
