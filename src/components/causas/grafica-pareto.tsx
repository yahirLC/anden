'use client';

import { Bar, CartesianGrid, Cell, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CORTE_PARETO, type CausaPareto } from '@/lib/indicadores/pareto';
import { formatearPorcentaje, plural } from '@/lib/formato';

/**
 * Pareto con un solo eje (0–100%): la barra es la participación de cada causa
 * y la línea el acumulado. Así no hace falta un segundo eje de conteo.
 * Las causas vitales van en tono oscuro; las demás, en gris claro.
 */
export function GraficaPareto({ causas }: { causas: CausaPareto[] }) {
  const datos = causas.map((c) => ({ ...c, barra: c.participacion * 100, linea: c.acumulado * 100 }));
  const ultimaVital = causas.filter((c) => c.vital).at(-1);

  return (
    <div className="h-80 w-full px-2 pt-5 pb-1" role="img" aria-label={`Pareto de causas: ${causas.map((c) => `${c.causa} ${formatearPorcentaje(c.participacion)}%`).join(', ')}`}>
      <ResponsiveContainer>
        <ComposedChart data={datos} margin={{ top: 18, right: 16, bottom: 4, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} className="stroke-divisor" strokeWidth={1} />
          <XAxis dataKey="causa" tickLine={false} axisLine={false} interval={0} height={44} tick={<EtiquetaCausa />} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} width={52} tick={{ className: 'fill-acero text-[13px]' }} />
          <Tooltip cursor={{ className: 'fill-marcador-tenue' }} content={<TooltipCausa />} isAnimationActive={false} />
          <ReferenceLine
            y={CORTE_PARETO * 100}
            stroke="var(--acero)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            label={{ value: `${CORTE_PARETO * 100}%`, position: 'insideTopRight', className: 'fill-acero text-xs' }}
          />
          <Bar dataKey="barra" maxBarSize={56} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {datos.map((d) => (
              <Cell key={d.causa} fill={d.vital ? 'var(--tinta)' : 'var(--borde)'} />
            ))}
            <LabelList dataKey="barra" content={EtiquetaBarra} />
          </Bar>
          <Line
            dataKey="linea"
            type="linear"
            stroke="var(--texto)"
            strokeWidth={2}
            isAnimationActive={false}
            dot={{ r: 4, fill: 'var(--texto)', stroke: 'white', strokeWidth: 2 }}
            activeDot={false}
          >
            {/* Solo se etiqueta el acumulado donde termina el grupo vital: es el número que importa. */}
            <LabelList
              dataKey="linea"
              position="right"
              offset={8}
              className="fill-texto text-[13px] font-semibold"
              content={(props) => {
                const { x, y, index } = props as { x: number; y: number; index: number };
                if (datos[index]?.causa !== ultimaVital?.causa) return null;
                return <text x={x - 6} y={y - 10} textAnchor="end" className="fill-texto text-[13px] font-semibold">Acumulado {formatearPorcentaje(datos[index].acumulado)}%</text>;
              }}
            />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * En barras altas la cifra va adentro, en blanco, para no chocar con el punto
 * del acumulado que cae justo en la parte superior de la barra.
 */
function EtiquetaBarra(props: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: number | string }) {
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const ancho = Number(props.width ?? 0);
  const alto = Number(props.height ?? 0);
  const texto = `${formatearPorcentaje(Number(props.value ?? 0) / 100)}%`;
  const adentro = alto > 24;
  return (
    <text x={x + ancho / 2} y={adentro ? y + 15 : y - 6} textAnchor="middle" className={adentro ? 'fill-white text-[13px] font-medium' : 'fill-texto text-[13px]'}>
      {texto}
    </text>
  );
}

/** Divide la causa en dos renglones para que quepa debajo de su barra. */
function EtiquetaCausa(props: { x?: number; y?: number; payload?: { value: string } }) {
  const { x = 0, y = 0, payload } = props;
  const palabras = (payload?.value ?? '').split(' ');
  const mitad = Math.ceil(palabras.length / 2);
  const renglones = palabras.length > 2 ? [palabras.slice(0, mitad).join(' '), palabras.slice(mitad).join(' ')] : [palabras.join(' ')];
  return (
    <text x={x} y={y + 12} textAnchor="middle" className="fill-texto text-[13px]">
      {renglones.map((r, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : 14}>{r}</tspan>
      ))}
    </text>
  );
}

function TooltipCausa({ active, payload }: { active?: boolean; payload?: { payload: CausaPareto }[] }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="min-w-52 rounded-[4px] border border-borde bg-white px-3 py-2 text-[12.5px]">
      <p className="mb-1 font-semibold">{c.causa}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
        <dt className="text-acero">Pedidos tarde</dt>
        <dd className="text-right tabular-nums">{plural(c.pedidos, 'pedido')}</dd>
        <dt className="text-acero">Participación</dt>
        <dd className="text-right tabular-nums">{formatearPorcentaje(c.participacion)}%</dd>
        <dt className="text-acero">Acumulado</dt>
        <dd className="text-right tabular-nums">{formatearPorcentaje(c.acumulado)}%</dd>
        {c.retrasoPromedioDias !== null && (
          <>
            <dt className="text-acero">Retraso prom.</dt>
            <dd className="text-right tabular-nums">{c.retrasoPromedioDias.toFixed(1)} d</dd>
          </>
        )}
      </dl>
    </div>
  );
}

/** Versión para pantallas angostas: una fila por causa con su barra y el acumulado. */
export function ListaPareto({ causas }: { causas: CausaPareto[] }) {
  return (
    <ol className="px-5 py-3">
      {causas.map((c) => (
        <li key={c.causa} className="py-2 text-[14.5px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className={c.vital ? 'font-medium' : 'text-acero'}>{c.causa}</span>
            <span className="tabular-nums">
              {formatearPorcentaje(c.participacion)}%<span className="ml-2 text-[13px] text-acero">acum. {formatearPorcentaje(c.acumulado)}%</span>
            </span>
          </div>
          <div className="relative mt-1.5 h-2.5 rounded-full bg-divisor overflow-hidden" aria-hidden>
            <span className={c.vital ? 'absolute inset-y-0 left-0 bg-tinta' : 'absolute inset-y-0 left-0 bg-borde'} style={{ width: `${c.participacion * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
