'use client';

import { useMemo, useState } from 'react';
import { CircleDot, ListChecks } from 'lucide-react';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { Seccion } from '@/components/comunes/seccion';
import { RejillaCifras, TarjetaCifra } from '@/components/comunes/tarjeta-cifra';
import { COLUMNAS_PARETO } from '@/lib/exportar/columnas';
import { exportarExcel, filtrosActivos, nombreArchivo } from '@/lib/exportar/excel';
import { Caja, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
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

  const selector = (
    <label className="flex items-center gap-2 text-[14px] text-acero">
      Periodo
      <select
        value={mes}
        onChange={(e) => setMes(e.target.value)}
        className="h-10 rounded-[6px] border border-borde bg-white px-3 text-[14.5px] text-texto focus-visible:outline-2 focus-visible:outline-tinta"
      >
        <option value="">Todo el periodo</option>
        {meses.map((m) => <option key={m} value={m}>{mesConAnio(m)}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <Seccion
        titulo="Lo más importante"
        acciones={<span className="flex flex-wrap items-center gap-3">{selector}<BotonExportar alExportar={exportar} deshabilitado={causas.length === 0} /></span>}
      >
        {causas.length === 0 ? (
          <p className="rounded-[6px] border border-borde bg-white px-5 py-10 text-center text-[14px] text-acero">No hay pedidos con causa de retraso registrada en este periodo.</p>
        ) : (
          <RejillaCifras>
            <TarjetaCifra
              tono="neutro"
              icono={ListChecks}
              cifra={formatearPorcentaje(vitales.at(-1)!.acumulado)}
              unidad="%"
              titulo={`de los pedidos tarde se explican con ${vitales.length === 1 ? 'una causa' : `${vitales.length} causas`}`}
              explicacion={`${capitalizar(enumerar(vitales.map((c) => c.causa.toLowerCase())))}. Son las primeras a atacar.`}
            />
            <TarjetaCifra
              tono="retraso"
              icono={CircleDot}
              cifra={formatearPorcentaje(causas[0].participacion)}
              unidad="%"
              titulo={`de los retrasos son por ${causas[0].causa.toLowerCase()}`}
              explicacion={`${plural(causas[0].pedidos, 'pedido')} tarde${causas[0].retrasoPromedioDias !== null ? `, con ${causas[0].retrasoPromedioDias.toFixed(1)} días de retraso en promedio` : ''}.`}
            />
            <TarjetaCifra
              tono="neutro"
              icono={ListChecks}
              cifra={formatearEntero(total)}
              titulo="pedidos entregados tarde"
              explicacion={mes ? `En ${mesConAnio(mes)}, con causa registrada.` : 'En todo el periodo, con causa registrada.'}
            />
          </RejillaCifras>
        )}
      </Seccion>

      {causas.length > 0 && (
        <Seccion
          titulo="¿Por qué se retrasan los pedidos?"
          ayuda={`Cada barra es una causa, de la que más pesa a la que menos. En oscuro, las pocas que juntas llegan al ${CORTE_PARETO * 100} %.`}
          acciones={
            <Button variant="outline" size="sm" className="h-9 text-[14px]" onClick={() => setVerTabla((v) => !v)} aria-pressed={verTabla}>
              {verTabla ? 'Ver gráfica' : 'Ver tabla'}
            </Button>
          }
        >
          <Caja>
            {verTabla ? (
              <TablaDatos columnas={COLUMNAS} filas={causas} clave={(c) => c.causa} />
            ) : (
              <>
                <div className="hidden sm:block"><GraficaPareto causas={causas} /></div>
                <div className="sm:hidden"><ListaPareto causas={causas} /></div>
                <p className="flex flex-wrap gap-x-5 gap-y-1 border-t border-divisor px-5 py-2.5 text-[13px] text-acero">
                  <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[2px] bg-tinta" aria-hidden />Pocas vitales: atacar primero</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[2px] bg-borde" aria-hidden />Muchas triviales</span>
                  <span className="hidden items-center gap-1.5 sm:inline-flex"><span className="h-0.5 w-4 bg-texto" aria-hidden />% acumulado</span>
                </p>
              </>
            )}
          </Caja>
        </Seccion>
      )}

      {causas.length > 0 && (
        <Seccion titulo="Qué hacer con cada causa" ayuda="Propuestas para revisar con cada área, en orden de impacto.">
          <Caja><TablaDatos columnas={COLUMNAS_ACCION} filas={causas} clave={(c) => c.causa} /></Caja>
        </Seccion>
      )}
    </>
  );
}

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const NombreCausa = ({ c }: { c: CausaPareto }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <CircleDot className={cn('size-3.5 shrink-0', c.vital ? 'text-tinta' : 'text-borde')} aria-hidden />
    <span className={cn(c.vital && 'font-medium')}>{c.causa}</span>
    {c.vital && <span className="sr-only">(vital)</span>}
  </span>
);

const COLUMNAS: Columna<CausaPareto>[] = [
  { encabezado: 'Causa', celda: (c) => <NombreCausa c={c} /> },
  { encabezado: 'Pedidos', alinear: 'derecha', celda: (c) => formatearEntero(c.pedidos) },
  { encabezado: '% del total', alinear: 'derecha', celda: (c) => `${formatearPorcentaje(c.participacion)}%` },
  { encabezado: 'Acumulado', alinear: 'derecha', celda: (c) => `${formatearPorcentaje(c.acumulado)}%` },
  { encabezado: 'Toneladas', alinear: 'derecha', celda: (c) => formatearToneladas(c.toneladas), soloEscritorio: true },
  { encabezado: 'Días tarde (prom.)', alinear: 'derecha', celda: (c) => (c.retrasoPromedioDias === null ? '—' : `${c.retrasoPromedioDias.toFixed(1)} d`), soloEscritorio: true },
];

const accion = (c: CausaPareto) => ACCION_SUGERIDA[c.causa] ?? 'Analizar los pedidos de esta causa con el área responsable.';

const COLUMNAS_ACCION: Columna<CausaPareto>[] = [
  {
    encabezado: 'Causa',
    className: 'lg:whitespace-nowrap',
    celda: (c) => (
      <>
        <NombreCausa c={c} />
        <span className="mt-0.5 block pl-5.5 text-[13px] text-acero lg:hidden">{accion(c)}</span>
      </>
    ),
  },
  { encabezado: 'Pedidos tarde', alinear: 'derecha', celda: (c) => formatearEntero(c.pedidos), soloEscritorio: true },
  { encabezado: 'Qué hacer', className: 'min-w-56', soloEscritorio: true, celda: accion },
];
