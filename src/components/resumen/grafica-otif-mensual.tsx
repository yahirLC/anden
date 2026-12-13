'use client';

import { useState } from 'react';
import { BarChart } from '@/components/tremor/bar-chart';
import { Panel } from '@/components/comunes/panel';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { causaPrincipal, type OtifMensual } from '@/lib/indicadores/otif';
import { METAS } from '@/lib/indicadores/metas';
import { formatearEntero, formatearPorcentaje, mesConAnio, nombreMes } from '@/lib/formato';

/** Meses con pocos pedidos no se eligen como "peor mes": su porcentaje es volátil. */
const PEDIDOS_MINIMOS_PARA_HALLAZGO = 10;

interface Barra {
  mes: string;
  clave: string;
  OTIF: number;
  pedidos: number;
  incumplidos: number;
  causa: string | null;
  esPeor: boolean;
}

export function GraficaOtifMensual({ mensual }: { mensual: OtifMensual[] }) {
  const [verTabla, setVerTabla] = useState(false);
  const peor = peorMes(mensual);
  const datos: Barra[] = mensual.map((m) => {
    const causa = causaPrincipal(m.incumplidos);
    return {
      mes: nombreMes(m.mes, 'corto'),
      clave: m.mes,
      OTIF: Math.round((m.medicion.tasaOtif ?? 0) * 1000) / 10,
      pedidos: m.medicion.pedidos,
      incumplidos: m.incumplidos.length,
      causa: causa ? `${causa.causa} (${formatearPorcentaje(causa.participacion).replace('.0', '')}%)` : null,
      esPeor: m.mes === peor?.mes,
    };
  });

  return (
    <Panel
      titulo="OTIF mensual vs meta"
      detalle="por mes de fecha prometida"
      acciones={
        <Button variant="ghost" size="sm" className="-my-1 h-7 px-2 text-xs text-cobalto" onClick={() => setVerTabla((v) => !v)} aria-pressed={verTabla}>
          {verTabla ? 'Ver gráfica' : 'Ver tabla'}
        </Button>
      }
    >
      {peor && <HallazgoPeorMes mes={peor} />}
      {verTabla ? (
        <TablaMensual datos={datos} />
      ) : (
        <div className="px-3 pt-3 pb-2">
          <BarChart
            className="h-56"
            data={datos}
            index="mes"
            categories={['OTIF']}
            colors={['cobalto']}
            minValue={0}
            maxValue={100}
            yAxisWidth={46}
            showLegend={false}
            valueFormatter={(v) => `${v}%`}
            referenceLines={[{ value: METAS.otif * 100, label: `Meta ${METAS.otif * 100}%` }]}
            barLabel={(d) => (d.esPeor ? `${formatearPorcentaje(d.OTIF / 100)}%` : null)}
            customTooltip={TooltipMes}
          />
        </div>
      )}
    </Panel>
  );
}

function peorMes(mensual: OtifMensual[]): OtifMensual | null {
  const candidatos = mensual.filter((m) => m.medicion.pedidos >= PEDIDOS_MINIMOS_PARA_HALLAZGO && m.medicion.tasaOtif !== null);
  const [peor] = [...candidatos].sort((a, b) => a.medicion.tasaOtif! - b.medicion.tasaOtif!);
  return peor && peor.medicion.tasaOtif! < METAS.otif ? peor : null;
}

/** El hallazgo se calcula, no se escribe a mano: cambia con los archivos que suba el usuario. */
function HallazgoPeorMes({ mes }: { mes: OtifMensual }) {
  const tasa = mes.medicion.tasaOtif!;
  const causa = causaPrincipal(mes.incumplidos);
  const nombre = nombreMes(mes.mes);
  return (
    <p className="border-b border-divisor px-4 py-2.5 text-[13px]">
      <strong className="font-semibold">{nombre[0].toUpperCase() + nombre.slice(1)}: {formatearPorcentaje(tasa)}%</strong>
      <span className="text-acero">, {((METAS.otif - tasa) * 100).toFixed(1)} pts bajo la meta. </span>
      {causa && (
        <span className="text-acero">
          El {formatearPorcentaje(causa.participacion).replace('.0', '')}% de sus incumplimientos con causa registrada fue por{' '}
          <span className="text-texto">{causa.causa.toLowerCase()}</span>.
        </span>
      )}
    </p>
  );
}

function TooltipMes({ active, payload }: { active: boolean | undefined; payload: { payload: Barra }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="min-w-48 rounded-[4px] border border-borde bg-white px-3 py-2 text-[12.5px]">
      <p className="mb-1 font-semibold">{mesConAnio(d.clave)}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
        <dt className="text-acero">OTIF</dt>
        <dd className="text-right font-medium tabular-nums">{formatearPorcentaje(d.OTIF / 100)}%</dd>
        <dt className="text-acero">Pedidos</dt>
        <dd className="text-right tabular-nums">{formatearEntero(d.pedidos)}</dd>
        <dt className="text-acero">Incumplidos</dt>
        <dd className="text-right tabular-nums">{formatearEntero(d.incumplidos)}</dd>
      </dl>
      {d.causa && <p className="mt-1.5 border-t border-divisor pt-1.5 text-acero">Causa principal: <span className="text-texto">{d.causa}</span></p>}
    </div>
  );
}

function TablaMensual({ datos }: { datos: Barra[] }) {
  return (
    <Table className="text-[13px]">
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Mes</TableHead>
          <TableHead className="text-right">Pedidos</TableHead>
          <TableHead className="text-right">OTIF</TableHead>
          <TableHead className="pr-4">Causa principal</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {datos.map((d) => (
          <TableRow key={d.clave}>
            <TableCell className="pl-4">{mesConAnio(d.clave)}</TableCell>
            <TableCell className="text-right">{formatearEntero(d.pedidos)}</TableCell>
            <TableCell className={d.OTIF < METAS.otif * 100 - 5 ? 'text-right font-semibold text-retraso' : 'text-right'}>{formatearPorcentaje(d.OTIF / 100)}%</TableCell>
            <TableCell className="pr-4 whitespace-normal text-acero">{d.causa ?? '—'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
