import type { ReactNode } from 'react';
import type { Analisis } from '@/lib/analisis/analizar';
import { estadoContraMeta } from '@/lib/indicadores/contra-meta';
import { METAS } from '@/lib/indicadores/metas';
import { motivoRecuento } from '@/lib/indicadores/recuento';
import { formatearEntero, formatearPorcentaje, formatearUsd, formatearUsdCompacto, usdCompacto } from '@/lib/formato';
import { cn } from '@/lib/utils';

/** Cifras globales de la conciliación: exactitud, valor neto y cuánto hay que recontar. */
export function FranjaInventario({ inventario }: { inventario: NonNullable<Analisis['inventario']> }) {
  const { renglones, exactitud, almacenes } = inventario;
  const neto = almacenes.reduce((s, a) => s + a.netoUsd, 0);
  const faltante = almacenes.reduce((s, a) => s + a.faltanteUsd, 0);
  const sobrante = almacenes.reduce((s, a) => s + a.sobranteUsd, 0);
  const aRecontar = renglones.filter((r) => motivoRecuento(r) !== null).length;
  const tasa = exactitud.tasa ?? 0;
  const estado = estadoContraMeta(tasa, METAS.exactitudInventario);

  return (
    <section aria-label="Cifras de la conciliación" className="grid grid-cols-2 rounded-[4px] border border-borde bg-white lg:grid-cols-4">
      <Celda etiqueta="Exactitud" valor={formatearPorcentaje(tasa)} unidad="%" pie={`${formatearEntero(exactitud.cuadran)} de ${formatearEntero(exactitud.total)} renglones · meta ${METAS.exactitudInventario * 100}%`}>
        <div className="relative mt-2 h-1 bg-divisor">
          <span className={cn('absolute inset-y-0 left-0', { cumple: 'bg-ok', cerca: 'bg-riesgo', bajo: 'bg-retraso' }[estado])} style={{ width: `${tasa * 100}%` }} />
          <span className="absolute -top-[3px] h-2.5 w-0.5 bg-texto" style={{ left: `${METAS.exactitudInventario * 100}%` }} />
        </div>
      </Celda>
      <Celda etiqueta="Diferencia neta" {...enCifra(neto)} pie={`${formatearUsd(neto)} · físico − sistema`} negativo={neto < 0} />
      <Celda etiqueta="Faltante / sobrante" {...enCifra(faltante)} pie={`Sobrante ${formatearUsdCompacto(sobrante)}`} negativo={faltante < 0} />
      <Celda etiqueta="A recontar" valor={formatearEntero(aRecontar)} pie={`de ${formatearEntero(renglones.length)} renglones conciliados`} />
    </section>
  );
}

const enCifra = (valor: number) => {
  const { cifra, unidad } = usdCompacto(valor);
  return { valor: cifra, unidad };
};

function Celda({ etiqueta, valor, unidad, pie, negativo = false, children }: { etiqueta: string; valor: string; unidad?: string; pie: string; negativo?: boolean; children?: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-l border-borde px-4 pt-3.5 pb-3 [&:nth-child(odd)]:border-l-0 [&:nth-child(n+3)]:border-b-0 lg:border-b-0 lg:[&:nth-child(odd)]:border-l lg:first:border-l-0">
      <p className="text-[12.5px] text-acero">{etiqueta}</p>
      <p className={cn('ancho-cifra text-[22px] sm:text-[26px] leading-[1.2] tracking-[-0.01em] [font-variant-numeric:proportional-nums]', negativo && 'text-retraso')}>
        {valor}
        {unidad && <small className={cn('text-sm font-medium whitespace-nowrap text-acero', unidad.length > 1 ? 'ml-1' : 'ml-px')}>{unidad}</small>}
      </p>
      {children}
      <p className="mt-1.5 text-xs text-acero">{pie}</p>
    </div>
  );
}
