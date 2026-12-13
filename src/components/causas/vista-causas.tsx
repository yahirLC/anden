'use client';

import { useMemo, useState } from 'react';
import { CircleDot } from 'lucide-react';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { Panel } from '@/components/comunes/panel';
import { COLUMNAS_PARETO } from '@/lib/exportar/columnas';
import { exportarExcel, filtrosActivos, nombreArchivo } from '@/lib/exportar/excel';
import { Hallazgo, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
import { Button } from '@/components/ui/button';
import { useDatos } from '@/lib/estado/datos-contexto';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { claveMes } from '@/lib/fechas';
import { CORTE_PARETO, paretoCausas, type CausaPareto } from '@/lib/indicadores/pareto';
import { enumerar, formatearEntero, formatearPorcentaje, formatearToneladas, mesConAnio, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { GraficaPareto, ListaPareto } from './grafica-pareto';

/**
 * Dónde actuar sobre cada causa. Son propuestas de mejora continua para
 * discutir con las áreas, no reglas del sistema.
 */
const ACCION_SUGERIDA: Record<string, string> = {
  'Falta de materia prima': 'Seguimiento semanal de OCs de bobina y segundo proveedor para los grados críticos.',
  Transportista: 'Revisar las rutas del transportista con peor tránsito y acordar penalización por incumplimiento.',
  'Capacidad de planta': 'Validar la carga de planta antes de confirmar la fecha prometida.',
  Documentación: 'Lista de verificación de certificados y pedimentos antes de embarcar exportaciones.',
  Calidad: 'Liberación de calidad antes de programar el embarque.',
  'Cambio del cliente': 'Registrar cada cambio con nueva fecha acordada para no medirlo como falla propia.',
};

export function VistaCausas() {
  const analisis = useAnalisis();
  const pedidos = useDatos().datos.pedidos;
  const [mes, setMes] = useState('');
  const [verTabla, setVerTabla] = useState(false);

  const meses = useMemo(
    () => [...new Set((pedidos ?? []).filter((p) => p.causaRetraso).map((p) => claveMes(p.fechaPrometida)))].sort(),
    [pedidos],
  );
  const causas = useMemo(() => {
    if (!analisis?.cumplimiento) return [];
    if (mes === '' || !pedidos) return analisis.cumplimiento.pareto;
    return paretoCausas(pedidos.filter((p) => claveMes(p.fechaPrometida) === mes));
  }, [analisis, pedidos, mes]);

  if (!analisis?.cumplimiento) return null;
  const total = causas.reduce((s, c) => s + c.pedidos, 0);
  const vitales = causas.filter((c) => c.vital);
  const exportar = () =>
    exportarExcel(
      nombreArchivo('Causas de retraso', analisis.corte),
      { vista: 'Causas de retraso', corte: analisis.corte, filtros: filtrosActivos([['Periodo', mes ? mesConAnio(mes) : null]]) },
      [{ nombre: 'Pareto', columnas: COLUMNAS_PARETO, filas: causas }],
    );

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label>
          <span className="sr-only">Periodo</span>
          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="h-8 rounded-[3px] border border-borde bg-white px-2 text-[13px] focus-visible:outline-2 focus-visible:outline-cobalto"
          >
            <option value="">Todo el periodo</option>
            {meses.map((m) => <option key={m} value={m}>{mesConAnio(m)}</option>)}
          </select>
        </label>
        <span className="text-[12.5px] text-acero">Base: {plural(total, 'pedido entregado tarde', 'pedidos entregados tarde')} con causa registrada</span>
        <span className="ml-auto">
          <BotonExportar alExportar={exportar} deshabilitado={causas.length === 0} />
        </span>
      </div>

      <Panel
        titulo="Pareto de causas de retraso"
        detalle={`Pocas vitales hasta el ${CORTE_PARETO * 100}% acumulado`}
        acciones={
          causas.length > 0 && (
            <Button variant="ghost" size="sm" className="-my-1 h-7 px-2 text-xs text-cobalto" onClick={() => setVerTabla((v) => !v)} aria-pressed={verTabla}>
              {verTabla ? 'Ver gráfica' : 'Ver tabla'}
            </Button>
          )
        }
      >
        {causas.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-acero">No hay pedidos con causa de retraso registrada en este periodo.</p>
        ) : (
          <>
            <Hallazgo>
              <strong className="font-semibold text-texto">
                {vitales.length} de {causas.length} causas explican el {formatearPorcentaje(vitales.at(-1)!.acumulado)}% de los pedidos tarde
              </strong>
              : {enumerar(vitales.map((c) => c.causa.toLowerCase()))}. Son las primeras a atacar.
            </Hallazgo>
            {verTabla ? (
              <TablaDatos columnas={COLUMNAS} filas={causas} clave={(c) => c.causa} />
            ) : (
              <>
                <div className="hidden sm:block"><GraficaPareto causas={causas} /></div>
                <div className="sm:hidden"><ListaPareto causas={causas} /></div>
              </>
            )}
            {!verTabla && (
              <p className="flex flex-wrap gap-x-5 gap-y-1 border-t border-divisor px-4 py-2 text-xs text-acero">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[1px] bg-cobalto" aria-hidden />Pocas vitales</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[1px] bg-borde" aria-hidden />Muchas triviales</span>
                <span className="hidden items-center gap-1.5 sm:inline-flex"><span className="h-0.5 w-4 bg-texto" aria-hidden />% acumulado</span>
              </p>
            )}
          </>
        )}
      </Panel>

      {causas.length > 0 && (
        <Panel titulo="Dónde actuar" detalle="Causas en orden de impacto">
          <TablaDatos columnas={COLUMNAS_ACCION} filas={causas} clave={(c) => c.causa} />
        </Panel>
      )}
    </div>
  );
}

const NombreCausa = ({ c }: { c: CausaPareto }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <CircleDot className={cn('size-3.5 shrink-0', c.vital ? 'text-cobalto' : 'text-borde')} aria-hidden />
    <span className={cn(c.vital && 'font-medium')}>{c.causa}</span>
    {c.vital && <span className="sr-only">(vital)</span>}
  </span>
);

const COLUMNAS: Columna<CausaPareto>[] = [
  { encabezado: 'Causa', celda: (c) => <NombreCausa c={c} /> },
  { encabezado: 'Pedidos', alinear: 'derecha', celda: (c) => formatearEntero(c.pedidos) },
  { encabezado: '%', alinear: 'derecha', celda: (c) => `${formatearPorcentaje(c.participacion)}%` },
  { encabezado: 'Acumulado', alinear: 'derecha', celda: (c) => `${formatearPorcentaje(c.acumulado)}%` },
  { encabezado: 'Toneladas', alinear: 'derecha', celda: (c) => formatearToneladas(c.toneladas), soloEscritorio: true },
  { encabezado: 'Retraso prom.', alinear: 'derecha', celda: (c) => (c.retrasoPromedioDias === null ? '—' : `${c.retrasoPromedioDias.toFixed(1)} d`), soloEscritorio: true },
];

const accion = (c: CausaPareto) => ACCION_SUGERIDA[c.causa] ?? 'Analizar los pedidos de esta causa con el área responsable.';

const COLUMNAS_ACCION: Columna<CausaPareto>[] = [
  {
    encabezado: 'Causa',
    className: 'lg:whitespace-nowrap',
    celda: (c) => (
      <>
        <NombreCausa c={c} />
        <span className="mt-0.5 block pl-5.5 text-[12.5px] text-acero lg:hidden">{accion(c)}</span>
      </>
    ),
  },
  { encabezado: 'Pedidos', alinear: 'derecha', celda: (c) => formatearEntero(c.pedidos), soloEscritorio: true },
  { encabezado: 'Acción sugerida', className: 'min-w-56 text-acero', soloEscritorio: true, celda: accion },
];
