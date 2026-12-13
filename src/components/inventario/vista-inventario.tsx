'use client';

import { useMemo, useState } from 'react';
import { SearchX } from 'lucide-react';
import { BarraMeta } from '@/components/comunes/barra-meta';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { COLUMNAS_ALMACENES, COLUMNAS_CONCILIACION } from '@/lib/exportar/columnas';
import { exportarExcel, filtrosActivos, nombreArchivo } from '@/lib/exportar/excel';
import { EstadoVacio } from '@/components/comunes/estado-vacio';
import { Panel } from '@/components/comunes/panel';
import { Hallazgo, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import type { RenglonConciliacion } from '@/lib/indicadores/inventario';
import { METAS } from '@/lib/indicadores/metas';
import {
  CRITERIOS_RECUENTO, DESCRIPCION_MOTIVO_RECUENTO, concentracionDiferencias, motivoRecuento, type ResumenAlmacen,
} from '@/lib/indicadores/recuento';
import { formatearEntero, formatearPorcentaje, formatearToneladas, formatearUsd, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { FranjaInventario } from './franja-inventario';

type Alcance = 'recontar' | 'diferencias' | 'todos';
const ALCANCES: { valor: Alcance; etiqueta: string }[] = [
  { valor: 'recontar', etiqueta: 'A recontar' },
  { valor: 'diferencias', etiqueta: 'Con diferencia' },
  { valor: 'todos', etiqueta: 'Todos' },
];
const RENGLONES_CONCENTRACION = 10;

export function VistaInventario() {
  const analisis = useAnalisis();
  const [alcance, setAlcance] = useState<Alcance>('recontar');
  const [almacen, setAlmacen] = useState('');
  const inventario = analisis?.inventario;

  const visibles = useMemo(() => {
    if (!inventario) return [];
    return inventario.renglones
      .filter((r) => almacen === '' || r.almacen === almacen)
      .filter((r) => alcance === 'todos' || (alcance === 'diferencias' ? !r.cuadra : motivoRecuento(r) !== null))
      .sort(porImpacto);
  }, [inventario, almacen, alcance]);

  if (!inventario) return null;
  const nombreAlmacen = new Map(inventario.almacenes.map((a) => [a.almacen, a.nombre]));
  const concentracion = concentracionDiferencias(inventario.renglones, RENGLONES_CONCENTRACION);
  const corte = analisis!.corte;
  const exportar = () =>
    exportarExcel(
      nombreArchivo('Conciliación de inventario', corte),
      {
        vista: 'Conciliación de inventario',
        corte,
        filtros: filtrosActivos([
          ['Renglones', ALCANCES.find((a) => a.valor === alcance)!.etiqueta],
          ['Almacén', almacen],
        ]),
      },
      [
        { nombre: 'Materiales', columnas: COLUMNAS_CONCILIACION, filas: visibles },
        { nombre: 'Exactitud por almacén', columnas: COLUMNAS_ALMACENES, filas: inventario.almacenes },
      ],
    );

  return (
    <div className="grid grid-cols-1 gap-4">
      <FranjaInventario inventario={inventario} />

      <Panel titulo="Exactitud por almacén" detalle={`Renglones que cuadran dentro de ±1% · meta ${METAS.exactitudInventario * 100}%`}>
        <HallazgoAlmacen almacenes={inventario.almacenes} />
        <TablaDatos columnas={COLUMNAS_ALMACEN} filas={inventario.almacenes} clave={(a) => a.almacen} resaltar={(a) => a.almacen === almacen} />
      </Panel>

      <Panel
        titulo="Materiales a recontar"
        detalle={`Diferencia de ${formatearUsd(CRITERIOS_RECUENTO.valorMinimoUsd)} o ${CRITERIOS_RECUENTO.diferenciaRelativaMinima * 100}% o más, o material en una sola fuente`}
      >
        {concentracion && (
          <Hallazgo>
            Los {RENGLONES_CONCENTRACION} renglones con mayor diferencia concentran el{' '}
            <strong className="font-semibold text-texto">{formatearPorcentaje(concentracion.proporcion)}%</strong> del valor de todas las diferencias ({formatearUsd(concentracion.total)} en valor absoluto). Recontar esos primero.
          </Hallazgo>
        )}
        <div className="flex flex-wrap items-center gap-2 border-b border-divisor px-4 py-2.5">
          <div role="radiogroup" aria-label="Qué renglones mostrar" className="flex rounded-[3px] border border-borde">
            {ALCANCES.map(({ valor, etiqueta }) => (
              <button
                key={valor}
                role="radio"
                aria-checked={alcance === valor}
                onClick={() => setAlcance(valor)}
                className={cn(
                  'border-l border-borde px-3 py-1 text-[13px] first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalto',
                  alcance === valor ? 'bg-grafito text-white' : 'hover:bg-fondo',
                )}
              >
                {etiqueta}
              </button>
            ))}
          </div>
          <label>
            <span className="sr-only">Almacén</span>
            <select
              value={almacen}
              onChange={(e) => setAlmacen(e.target.value)}
              className={cn('h-8 rounded-[3px] border border-borde bg-white px-2 text-[13px] focus-visible:outline-2 focus-visible:outline-cobalto', almacen === '' && 'text-acero')}
            >
              <option value="">Todos los almacenes</option>
              {inventario.almacenes.map((a) => (
                <option key={a.almacen} value={a.almacen}>{a.almacen}{a.nombre ? ` · ${a.nombre}` : ''}</option>
              ))}
            </select>
          </label>
          <span className="ml-auto flex items-center gap-3 text-[12.5px] text-acero">
            {plural(visibles.length, 'renglón', 'renglones')}
            <BotonExportar alExportar={exportar} deshabilitado={visibles.length === 0} />
          </span>
        </div>
        {visibles.length === 0 ? (
          <EstadoVacio
            className="rounded-none border-0"
            icono={SearchX}
            titulo={alcance === 'recontar' ? 'Nada que recontar' : 'Sin renglones con este filtro'}
            descripcion={alcance === 'recontar' ? 'Ninguna diferencia de este almacén rebasa los criterios de recuento.' : 'Cambia el almacén o el tipo de renglones.'}
          />
        ) : (
          <TablaDatos columnas={columnasRenglon(nombreAlmacen)} filas={visibles} clave={(r) => `${r.material}|${r.almacen}`} />
        )}
      </Panel>
    </div>
  );
}

/** Primero lo que falta en una fuente; luego por valor absoluto de la diferencia. */
function porImpacto(a: RenglonConciliacion, b: RenglonConciliacion): number {
  const sinValor = (r: RenglonConciliacion) => (r.valorDiferencia === null && !r.cuadra ? 1 : 0);
  return sinValor(b) - sinValor(a) || Math.abs(b.valorDiferencia ?? 0) - Math.abs(a.valorDiferencia ?? 0);
}

const usdConColor = (valor: number) => (
  <span className={cn('whitespace-nowrap', valor < 0 && 'text-retraso')}>{valor === 0 ? '—' : formatearUsd(valor)}</span>
);

const COLUMNAS_ALMACEN: Columna<ResumenAlmacen>[] = [
  {
    encabezado: 'Almacén',
    celda: (a) => (
      <>
        <span className="font-semibold">{a.almacen}</span>
        {a.nombre && <span className="ml-2 text-acero">{a.nombre}</span>}
      </>
    ),
  },
  { encabezado: 'Renglones', alinear: 'derecha', celda: (a) => `${formatearEntero(a.cuadran)} de ${formatearEntero(a.renglones)}`, soloEscritorio: true },
  { encabezado: 'Exactitud', celda: (a) => <BarraMeta tasa={a.exactitud} meta={METAS.exactitudInventario} /> },
  { encabezado: 'Faltante', alinear: 'derecha', celda: (a) => usdConColor(a.faltanteUsd), soloEscritorio: true },
  { encabezado: 'Sobrante', alinear: 'derecha', celda: (a) => (a.sobranteUsd === 0 ? '—' : formatearUsd(a.sobranteUsd)), soloEscritorio: true },
  { encabezado: 'Neto', alinear: 'derecha', celda: (a) => <strong className="font-semibold">{usdConColor(a.netoUsd)}</strong> },
  { encabezado: 'A recontar', alinear: 'derecha', celda: (a) => formatearEntero(a.aRecontar) },
];

function cantidad(valor: number | null, unidad: string | null) {
  if (valor === null) return <span className="text-acero">No existe</span>;
  return unidad === 'TO' ? `${formatearToneladas(valor)} t` : `${formatearEntero(valor)} ${unidad ?? ''}`;
}

function columnasRenglon(nombreAlmacen: Map<string, string | null>): Columna<RenglonConciliacion>[] {
  return [
    { encabezado: 'Almacén', soloEscritorio: true, celda: (r) => <span title={nombreAlmacen.get(r.almacen) ?? undefined}>{r.almacen}</span> },
    {
      encabezado: 'Material',
      className: 'max-w-[150px] md:max-w-[300px]',
      celda: (r) => (
        <>
          <span className="block font-medium">{r.material}</span>
          <span className="ancho-condensado block truncate text-[12.5px] text-acero" title={r.textoBreve}>
            <span className="lg:hidden">{r.almacen} · </span>
            {r.textoBreve}
          </span>
        </>
      ),
    },
    { encabezado: 'Sistema', alinear: 'derecha', celda: (r) => cantidad(r.cantidadSistema, r.unidad), soloEscritorio: true },
    { encabezado: 'Físico', alinear: 'derecha', celda: (r) => (r.cantidadFisica === null ? <span className="text-acero">Sin conteo</span> : cantidad(r.cantidadFisica, r.unidad)), soloEscritorio: true },
    {
      encabezado: 'Diferencia',
      alinear: 'derecha',
      celda: (r) =>
        r.cantidadSistema === null || r.cantidadFisica === null ? '—' : (
          <>
            <span className="block">{r.diferencia > 0 ? '+' : r.diferencia < 0 ? '−' : ''}{cantidad(Math.abs(r.diferencia), r.unidad)}</span>
            {r.diferenciaRelativa !== null && <span className="block text-[12.5px] text-acero">{r.diferenciaRelativa > 0 ? '+' : r.diferenciaRelativa < 0 ? '−' : ''}{formatearPorcentaje(Math.abs(r.diferenciaRelativa))}%</span>}
          </>
        ),
    },
    {
      encabezado: 'Valor',
      alinear: 'derecha',
      celda: (r) =>
        r.valorDiferencia !== null ? usdConColor(Math.round(r.valorDiferencia))
          : <span className="text-acero">{r.cantidadSistema === null ? 'Sin precio' : '—'}</span>,
    },
    {
      encabezado: 'Motivo',
      soloEscritorio: true,
      className: 'text-[12.5px] text-acero',
      celda: (r) => {
        const motivo = motivoRecuento(r);
        return motivo ? DESCRIPCION_MOTIVO_RECUENTO[motivo] : r.cuadra ? 'Cuadra' : 'Diferencia menor';
      },
    },
  ];
}

function HallazgoAlmacen({ almacenes }: { almacenes: ResumenAlmacen[] }) {
  const [peor] = almacenes;
  if (!peor || peor.exactitud >= METAS.exactitudInventario) return <Hallazgo>Todos los almacenes cumplen la meta de exactitud.</Hallazgo>;
  const faltanteTotal = almacenes.reduce((suma, a) => suma + a.faltanteUsd, 0);
  const resto = almacenes.slice(1);
  const rango = resto.length > 0 ? `${formatearPorcentaje(Math.min(...resto.map((a) => a.exactitud)))}–${formatearPorcentaje(Math.max(...resto.map((a) => a.exactitud)))}%` : null;
  return (
    <Hallazgo>
      <strong className="font-semibold text-texto">{peor.almacen}{peor.nombre ? ` ${peor.nombre}` : ''}</strong>: {formatearPorcentaje(peor.exactitud)}% de exactitud
      {rango && <> (los demás, {rango})</>}
      {faltanteTotal < 0 && peor.faltanteUsd < 0 && <> y el {formatearPorcentaje(peor.faltanteUsd / faltanteTotal)}% del faltante en valor</>}.
    </Hallazgo>
  );
}
