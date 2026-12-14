'use client';

import { useMemo, useState } from 'react';
import { ClipboardList, PackageMinus, SearchX, Target, Warehouse } from 'lucide-react';
import { BarraMeta } from '@/components/comunes/barra-meta';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { COLUMNAS_ALMACENES, COLUMNAS_CONCILIACION } from '@/lib/exportar/columnas';
import { exportarExcel, filtrosActivos, nombreArchivo } from '@/lib/exportar/excel';
import { EstadoVacio } from '@/components/comunes/estado-vacio';
import { Seccion } from '@/components/comunes/seccion';
import { RejillaCifras, TarjetaCifra } from '@/components/comunes/tarjeta-cifra';
import { Caja, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
import { estadoContraMeta } from '@/lib/indicadores/contra-meta';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import type { RenglonConciliacion } from '@/lib/indicadores/inventario';
import { METAS } from '@/lib/indicadores/metas';
import {
  CRITERIOS_RECUENTO, DESCRIPCION_MOTIVO_RECUENTO, concentracionDiferencias, motivoRecuento, type ResumenAlmacen,
} from '@/lib/indicadores/recuento';
import { formatearEntero, formatearPorcentaje, formatearToneladas, formatearUsd, plural, usdCompacto } from '@/lib/formato';
import { cn } from '@/lib/utils';

type Alcance = 'recontar' | 'diferencias' | 'todos';
const ALCANCES: { valor: Alcance; etiqueta: string }[] = [
  { valor: 'recontar', etiqueta: 'Por recontar' },
  { valor: 'diferencias', etiqueta: 'Con diferencia' },
  { valor: 'todos', etiqueta: 'Todos' },
];
const RENGLONES_CONCENTRACION = 10;
const TONO_META = { cumple: 'ok', cerca: 'riesgo', bajo: 'retraso' } as const;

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

  const tasa = inventario.exactitud.tasa ?? 0;
  const neto = inventario.almacenes.reduce((suma, a) => suma + a.netoUsd, 0);
  const faltanteTotal = inventario.almacenes.reduce((suma, a) => suma + a.faltanteUsd, 0);
  const aRecontar = inventario.renglones.filter((r) => motivoRecuento(r) !== null).length;
  const [peor] = inventario.almacenes;
  const peorBajoMeta = peor && peor.exactitud < METAS.exactitudInventario ? peor : null;
  const netoCompacto = usdCompacto(neto);

  return (
    <>
      <Seccion titulo="Lo más importante">
        <RejillaCifras columnas={4}>
          <TarjetaCifra
            tono={TONO_META[estadoContraMeta(tasa, METAS.exactitudInventario)]}
            icono={Target}
            cifra={formatearPorcentaje(tasa)}
            unidad="%"
            titulo="de los materiales cuadran"
            explicacion={`${formatearEntero(inventario.exactitud.cuadran)} de ${formatearEntero(inventario.exactitud.total)} coinciden con SAP. La meta es ${METAS.exactitudInventario * 100} %.`}
          />
          <TarjetaCifra
            tono={neto < 0 ? 'retraso' : 'neutro'}
            icono={PackageMinus}
            cifra={netoCompacto.cifra}
            unidad={netoCompacto.unidad}
            titulo={neto < 0 ? 'faltan en piso contra SAP' : 'de diferencia neta'}
            explicacion="Valor de lo contado menos lo que dice el sistema, todos los almacenes."
          />
          {peorBajoMeta ? (
            <TarjetaCifra
              tono="retraso"
              icono={Warehouse}
              cifra={formatearPorcentaje(peorBajoMeta.exactitud)}
              unidad="%"
              titulo={`cuadra el almacén ${peorBajoMeta.almacen}${peorBajoMeta.nombre ? ` (${peorBajoMeta.nombre})` : ''}`}
              explicacion={faltanteTotal < 0 && peorBajoMeta.faltanteUsd < 0 ? `Es el peor y tiene el ${formatearPorcentaje(peorBajoMeta.faltanteUsd / faltanteTotal)} % de todo el faltante.` : 'Es el almacén con menor exactitud.'}
            />
          ) : (
            <TarjetaCifra tono="ok" icono={Warehouse} cifra="Todos" titulo="los almacenes cumplen la meta" explicacion={`Meta de ${METAS.exactitudInventario * 100} % de exactitud.`} />
          )}
          <TarjetaCifra
            tono={aRecontar > 0 ? 'riesgo' : 'ok'}
            icono={ClipboardList}
            cifra={formatearEntero(aRecontar)}
            titulo={aRecontar === 1 ? 'material por recontar' : 'materiales por recontar'}
            explicacion={concentracion ? `Los primeros ${RENGLONES_CONCENTRACION} suman el ${formatearPorcentaje(concentracion.proporcion)} % del valor de las diferencias.` : 'Están en la lista de abajo.'}
          />
        </RejillaCifras>
      </Seccion>

      <Seccion
        titulo="¿Qué almacén cuadra mejor?"
        ayuda={`Porcentaje de materiales donde lo contado coincide con SAP. La raya negra es la meta (${METAS.exactitudInventario * 100} %). En rojo, lo que falta en piso.`}
      >
        <Caja>
          <TablaDatos columnas={COLUMNAS_ALMACEN} filas={inventario.almacenes} clave={(a) => a.almacen} resaltar={(a) => a.almacen === almacen} />
        </Caja>
      </Seccion>

      <Seccion
        titulo="Materiales para volver a contar"
        ayuda={`Se recuenta si la diferencia vale ${formatearUsd(CRITERIOS_RECUENTO.valorMinimoUsd)} o más, si es de ${CRITERIOS_RECUENTO.diferenciaRelativaMinima * 100} % o más, o si el material solo aparece en una de las dos fuentes.`}
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Qué materiales mostrar" className="flex overflow-hidden rounded-[6px] border border-borde bg-white">
            {ALCANCES.map(({ valor, etiqueta }) => (
              <button
                key={valor}
                role="radio"
                aria-checked={alcance === valor}
                onClick={() => setAlcance(valor)}
                className={cn(
                  'border-l border-borde px-3.5 py-2 text-[14.5px] first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tinta',
                  alcance === valor ? 'bg-grafito text-white' : 'hover:bg-divisor/60',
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
              className={cn('h-10 rounded-[6px] border border-borde bg-white px-3 text-[14.5px] focus-visible:outline-2 focus-visible:outline-tinta', almacen === '' && 'text-acero')}
            >
              <option value="">Todos los almacenes</option>
              {inventario.almacenes.map((a) => (
                <option key={a.almacen} value={a.almacen}>{a.almacen}{a.nombre ? ` · ${a.nombre}` : ''}</option>
              ))}
            </select>
          </label>
          <span className="ml-auto flex items-center gap-3 text-[14px] text-acero">
            {plural(visibles.length, 'material', 'materiales')}
            <BotonExportar alExportar={exportar} deshabilitado={visibles.length === 0} />
          </span>
        </div>
        {visibles.length === 0 ? (
          <EstadoVacio
            icono={SearchX}
            titulo={alcance === 'recontar' ? 'Nada que recontar' : 'Sin materiales con este filtro'}
            descripcion={alcance === 'recontar' ? 'Ninguna diferencia de este almacén rebasa los criterios de recuento.' : 'Cambia el almacén o el tipo de materiales.'}
          />
        ) : (
          <Caja>
            <TablaDatos columnas={columnasRenglon(nombreAlmacen)} filas={visibles} clave={(r) => `${r.material}|${r.almacen}`} />
          </Caja>
        )}
      </Seccion>
    </>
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
        <span className="block font-medium">{a.almacen}</span>
        {a.nombre && <span className="block text-[13px] text-acero">{a.nombre}</span>}
      </>
    ),
  },
  { encabezado: 'Materiales que cuadran', alinear: 'derecha', celda: (a) => `${formatearEntero(a.cuadran)} de ${formatearEntero(a.renglones)}`, soloEscritorio: true },
  { encabezado: 'Cuadran', celda: (a) => <BarraMeta tasa={a.exactitud} meta={METAS.exactitudInventario} /> },
  { encabezado: 'Falta en piso', alinear: 'derecha', celda: (a) => usdConColor(a.faltanteUsd), soloEscritorio: true },
  { encabezado: 'Sobra en piso', alinear: 'derecha', celda: (a) => (a.sobranteUsd === 0 ? '—' : formatearUsd(a.sobranteUsd)), soloEscritorio: true },
  { encabezado: 'Diferencia neta', alinear: 'derecha', celda: (a) => <strong className="font-semibold">{usdConColor(a.netoUsd)}</strong> },
  { encabezado: 'Por recontar', alinear: 'derecha', celda: (a) => formatearEntero(a.aRecontar), soloEscritorio: true },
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
          <span className="block truncate text-[13px] text-acero" title={r.textoBreve}>
            <span className="lg:hidden">{r.almacen} · </span>
            {r.textoBreve}
          </span>
        </>
      ),
    },
    { encabezado: 'En SAP', alinear: 'derecha', celda: (r) => cantidad(r.cantidadSistema, r.unidad), soloEscritorio: true },
    { encabezado: 'Contado', alinear: 'derecha', celda: (r) => (r.cantidadFisica === null ? <span className="text-acero">Sin conteo</span> : cantidad(r.cantidadFisica, r.unidad)), soloEscritorio: true },
    {
      encabezado: 'Diferencia',
      alinear: 'derecha',
      celda: (r) =>
        r.cantidadSistema === null || r.cantidadFisica === null ? '—' : (
          <>
            <span className="block">{r.diferencia > 0 ? '+' : r.diferencia < 0 ? '−' : ''}{cantidad(Math.abs(r.diferencia), r.unidad)}</span>
            {r.diferenciaRelativa !== null && <span className="block text-[13px] text-acero">{r.diferenciaRelativa > 0 ? '+' : r.diferenciaRelativa < 0 ? '−' : ''}{formatearPorcentaje(Math.abs(r.diferenciaRelativa))}%</span>}
          </>
        ),
    },
    {
      encabezado: 'Valor (USD)',
      alinear: 'derecha',
      celda: (r) =>
        r.valorDiferencia !== null ? usdConColor(Math.round(r.valorDiferencia))
          : <span className="text-acero">{r.cantidadSistema === null ? 'Sin precio' : '—'}</span>,
    },
    {
      encabezado: 'Por qué',
      soloEscritorio: true,
      className: 'text-[13px] text-acero',
      celda: (r) => {
        const motivo = motivoRecuento(r);
        return motivo ? DESCRIPCION_MOTIVO_RECUENTO[motivo] : r.cuadra ? 'Cuadra' : 'Diferencia menor';
      },
    },
  ];
}
