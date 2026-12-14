import Link from 'next/link';
import type { Analisis } from '@/lib/analisis/analizar';
import { estadoContraMeta, type EstadoContraMeta } from '@/lib/indicadores/contra-meta';
import { METAS } from '@/lib/indicadores/metas';
import { formatearEntero, formatearPorcentaje } from '@/lib/formato';
import { cn } from '@/lib/utils';

const ESTADO: Record<EstadoContraMeta, { texto: string; fondo: string; barra: string }> = {
  cumple: { texto: 'Cumple la meta', fondo: 'bg-ok/12 text-ok', barra: 'bg-ok' },
  cerca: { texto: 'Cerca de la meta', fondo: 'bg-riesgo/15 text-texto', barra: 'bg-riesgo' },
  bajo: { texto: 'Bajo la meta', fondo: 'bg-retraso/12 text-retraso', barra: 'bg-retraso' },
};

interface Indicador {
  nombre: string;
  significado: string;
  tasa: number;
  meta: number;
  respaldo: string;
}

/**
 * Cuatro indicadores, cada uno con su nombre, qué significa en palabras, el
 * valor grande, si cumple la meta y cuánto falta.
 */
export function IndicadoresMeta({ analisis }: { analisis: Analisis }) {
  const indicadores: Indicador[] = [];
  const g = analisis.cumplimiento?.global;
  if (g && g.tasaOtif !== null && g.tasaATiempo !== null && g.tasaCompleto !== null) {
    indicadores.push(
      { nombre: 'OTIF', significado: 'Pedidos entregados a tiempo y completos', tasa: g.tasaOtif, meta: METAS.otif, respaldo: `${formatearEntero(g.otif)} de ${formatearEntero(g.pedidos)} pedidos` },
      { nombre: 'A tiempo', significado: 'Llegaron en o antes de la fecha prometida', tasa: g.tasaATiempo, meta: METAS.aTiempo, respaldo: `${formatearEntero(g.aTiempo)} de ${formatearEntero(g.pedidos)} pedidos` },
      { nombre: 'Completos', significado: 'Se entregó al menos el 98 % de lo pedido', tasa: g.tasaCompleto, meta: METAS.completo, respaldo: `${formatearEntero(g.completos)} de ${formatearEntero(g.pedidos)} pedidos` },
    );
  }
  const exactitud = analisis.inventario?.exactitud;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {indicadores.map((i) => <TarjetaIndicador key={i.nombre} {...i} />)}
      {exactitud && exactitud.tasa !== null ? (
        <TarjetaIndicador
          nombre="Exactitud de inventario"
          significado="Materiales donde lo contado coincide con SAP"
          tasa={exactitud.tasa}
          meta={METAS.exactitudInventario}
          respaldo={`${formatearEntero(exactitud.cuadran)} de ${formatearEntero(exactitud.total)} materiales`}
        />
      ) : (
        <div className="rounded-[6px] border border-dashed border-borde bg-white p-5">
          <p className="text-[16px] font-semibold">Exactitud de inventario</p>
          <p className="mt-1 text-[14px] text-acero">
            Falta el inventario en sistema (MB52) y el conteo físico. <Link href="/datos" className="enlace">Cargar archivos</Link>
          </p>
        </div>
      )}
    </div>
  );
}

function TarjetaIndicador({ nombre, significado, tasa, meta, respaldo }: Indicador) {
  const estado = estadoContraMeta(tasa, meta);
  const { texto, fondo, barra } = ESTADO[estado];
  const faltan = (meta - tasa) * 100;
  const metaTexto = formatearPorcentaje(meta).replace('.0', '');

  return (
    <div className="flex flex-col rounded-[6px] border border-borde bg-white p-5">
      <p className="text-[16px] leading-tight font-semibold">{nombre}</p>
      <p className="mt-1 text-[13.5px] leading-snug text-acero">{significado}</p>
      <p className="mt-3 ancho-cifra text-[40px] leading-none [font-variant-numeric:proportional-nums]">
        {formatearPorcentaje(tasa)}
        <small className="ml-0.5 text-[20px] font-medium text-acero">%</small>
      </p>
      <span className={cn('mt-3 inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold', fondo)}>{texto}</span>
      <div className="relative mt-4 h-2 rounded-full bg-divisor" role="presentation">
        <span className={cn('absolute inset-y-0 left-0 rounded-full', barra)} style={{ width: `${Math.min(1, tasa) * 100}%` }} />
        <span className="absolute -top-1 h-4 w-0.5 bg-texto" style={{ left: `${meta * 100}%` }} />
      </div>
      <p className="mt-2 flex justify-between gap-2 text-[13px] text-acero">
        <span>Meta {metaTexto} %</span>
        <span className={cn(estado !== 'cumple' && 'font-medium text-texto')}>{estado === 'cumple' ? respaldo : `Faltan ${faltan.toFixed(1)} puntos`}</span>
      </p>
    </div>
  );
}
