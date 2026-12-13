'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { BorradoresCorreo } from '@/components/seguimiento/borrador-correo';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useDatos } from '@/lib/estado/datos-contexto';
import { borradorProveedor } from '@/lib/seguimiento/correos';
import { BarraMeta } from '@/components/comunes/barra-meta';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { COLUMNAS_PROVEEDORES, COLUMNAS_TRANSPORTISTAS, columnasOcsVencidas } from '@/lib/exportar/columnas';
import { exportarExcel, nombreArchivo } from '@/lib/exportar/excel';
import { Panel } from '@/components/comunes/panel';
import { Hallazgo, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
import type { OrdenCompra } from '@/lib/datos/tipos';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { diasVencida, type DesempenoProveedor, type DesempenoTransportista } from '@/lib/indicadores/desempeno';
import { METAS } from '@/lib/indicadores/metas';
import { formatearEntero, formatearFechaCorta, formatearPorcentaje, formatearToneladas, plural } from '@/lib/formato';

/** Con menos historial el porcentaje no es confiable para señalar a nadie. */
const MINIMO_PARA_HALLAZGO = 5;

const dias = (valor: number | null) => (valor === null ? '—' : `${valor.toFixed(1)} d`);
const porTasa = <T,>(tasa: (e: T) => number | null) => (a: T, b: T) => (tasa(a) ?? 2) - (tasa(b) ?? 2);

export function VistaDesempeno() {
  const analisis = useAnalisis();
  const pedidos = useDatos().datos.pedidos;
  const [ocSeguimiento, setOcSeguimiento] = useState<OrdenCompra | null>(null);
  if (!analisis?.compras || !analisis.transporte) return null;
  const { compras, transporte, corte } = analisis;

  const proveedores = [...compras.proveedores].sort(porTasa((p) => p.tasaATiempo));
  const transportistas = [...transporte.transportistas].sort(porTasa((t) => t.tasaCumplimiento));
  const vencidas = [...compras.vencidas].sort((a, b) => diasVencida(b, corte) - diasVencida(a, corte));
  const exportar = () =>
    exportarExcel(nombreArchivo('Proveedores y transportistas', corte), { vista: 'Proveedores y transportistas', corte, filtros: [] }, [
      { nombre: 'Proveedores', columnas: COLUMNAS_PROVEEDORES, filas: proveedores },
      { nombre: 'Transportistas', columnas: COLUMNAS_TRANSPORTISTAS, filas: transportistas },
      { nombre: 'OCs vencidas', columnas: columnasOcsVencidas(corte), filas: vencidas },
    ]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="-mt-1 flex justify-end">
        <BotonExportar alExportar={exportar} />
      </div>
      <Panel titulo="Cumplimiento de proveedores" detalle={`OCs recibidas en o antes de la fecha pactada · meta ${METAS.cumplimientoProveedor * 100}%`}>
        <HallazgoProveedor proveedores={proveedores} totalVencidas={compras.vencidas.length} />
        <TablaDatos columnas={COLUMNAS_PROVEEDOR} filas={proveedores} clave={(p) => p.codigo} />
      </Panel>

      <Panel titulo="Cumplimiento de transportistas" detalle={`Tránsito real vs planeado · meta ${METAS.cumplimientoTransportista * 100}%`}>
        <HallazgoTransportista transportistas={transportistas} />
        <TablaDatos columnas={COLUMNAS_TRANSPORTISTA} filas={transportistas} clave={(t) => t.codigo} />
      </Panel>

      <Panel titulo="OCs vencidas al corte" detalle={`${plural(vencidas.length, 'OC')} con saldo y fecha pactada vencida`}>
        {vencidas.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-acero">Ninguna OC abierta pasó su fecha pactada.</p>
        ) : (
          <TablaDatos columnas={columnasVencidas(corte, setOcSeguimiento)} filas={vencidas} clave={(oc) => oc.documentoCompras} />
        )}
      </Panel>

      <Sheet open={ocSeguimiento !== null} onOpenChange={(abierto) => !abierto && setOcSeguimiento(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto border-borde bg-white p-0 sm:max-w-[520px]">
          {ocSeguimiento && (
            <>
              <SheetHeader className="gap-1 border-b border-borde px-5 pt-5 pb-4">
                <SheetTitle className="ancho-titulo text-lg font-[650]">Seguimiento de OC {ocSeguimiento.documentoCompras}</SheetTitle>
                <SheetDescription className="text-[13px] text-acero">{ocSeguimiento.proveedor} · vencida {diasVencida(ocSeguimiento, corte)} días</SheetDescription>
              </SheetHeader>
              <div className="px-5 py-4">
                <BorradoresCorreo
                  key={ocSeguimiento.documentoCompras}
                  borradores={[borradorProveedor(ocSeguimiento, pedidos?.find((p) => p.documentoVentas === ocSeguimiento.pedidoVenta) ?? null, corte)]}
                />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

const COLUMNAS_PROVEEDOR: Columna<DesempenoProveedor>[] = [
  {
    encabezado: 'Proveedor',
    celda: (p) => (
      <>
        <span className="block">{p.nombre}</span>
        {p.grupoArticulos && <span className="block text-[12.5px] text-acero">{p.grupoArticulos}</span>}
      </>
    ),
  },
  { encabezado: 'OCs recibidas', alinear: 'derecha', celda: (p) => formatearEntero(p.ocsRecibidas), soloEscritorio: true },
  { encabezado: 'A tiempo', celda: (p) => <BarraMeta tasa={p.tasaATiempo} meta={METAS.cumplimientoProveedor} /> },
  { encabezado: 'Retraso prom.', alinear: 'derecha', celda: (p) => dias(p.retrasoPromedioDias) },
  { encabezado: 'Vencidas', alinear: 'derecha', celda: (p) => (p.ocsVencidas > 0 ? <span className="font-semibold">{p.ocsVencidas}</span> : <span className="text-acero">0</span>) },
];

const COLUMNAS_TRANSPORTISTA: Columna<DesempenoTransportista>[] = [
  { encabezado: 'Transportista', celda: (t) => t.nombre },
  { encabezado: 'Entregas', alinear: 'derecha', celda: (t) => formatearEntero(t.entregas), soloEscritorio: true },
  { encabezado: 'Cumple tránsito', celda: (t) => <BarraMeta tasa={t.tasaCumplimiento} meta={METAS.cumplimientoTransportista} /> },
  { encabezado: 'Exceso prom.', alinear: 'derecha', className: 'whitespace-nowrap', celda: (t) => dias(t.retrasoPromedioDias) },
  { encabezado: 'Abiertas', alinear: 'derecha', celda: (t) => formatearEntero(t.abiertas), soloEscritorio: true },
];

function columnasVencidas(corte: Date, alRedactar: (oc: OrdenCompra) => void): Columna<OrdenCompra>[] {
  return [
    {
      encabezado: 'OC',
      celda: (oc) => (
        <>
          <span className="block font-semibold">{oc.documentoCompras}</span>
          <span className="block text-[12.5px] text-acero">{oc.proveedor}</span>
        </>
      ),
    },
    { encabezado: 'Material', className: 'ancho-condensado max-w-[220px] truncate', celda: (oc) => <span title={oc.textoBreve}>{oc.textoBreve}</span>, soloEscritorio: true },
    { encabezado: 'Pactada', alinear: 'derecha', celda: (oc) => formatearFechaCorta(oc.fechaPactada) },
    { encabezado: 'Atraso', alinear: 'derecha', celda: (oc) => <span className="font-semibold text-retraso">{diasVencida(oc, corte)} d</span> },
    { encabezado: 'Pendiente', alinear: 'derecha', soloEscritorio: true, celda: (oc) => `${oc.unidad === 'TO' ? formatearToneladas(oc.porEntregar) : formatearEntero(oc.porEntregar)} ${oc.unidad === 'TO' ? 't' : (oc.unidad ?? '')}` },
    {
      encabezado: 'Pedido',
      celda: (oc) =>
        oc.pedidoVenta ? (
          <Link href={`/pedidos?pedido=${oc.pedidoVenta}`} className="text-cobalto underline-offset-2 hover:underline">{oc.pedidoVenta}</Link>
        ) : (
          <span className="text-acero">Almacén</span>
        ),
    },
    {
      encabezado: <span className="sr-only">Seguimiento</span>,
      celda: (oc) => (
        <button
          onClick={() => alRedactar(oc)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-cobalto hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalto"
          aria-label={`Redactar correo a ${oc.proveedor} por la OC ${oc.documentoCompras}`}
        >
          <Mail className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Redactar</span>
        </button>
      ),
    },
  ];
}

function HallazgoProveedor({ proveedores, totalVencidas }: { proveedores: DesempenoProveedor[]; totalVencidas: number }) {
  const peor = proveedores.find((p) => p.ocsRecibidas >= MINIMO_PARA_HALLAZGO && p.tasaATiempo !== null && p.tasaATiempo < METAS.cumplimientoProveedor);
  if (!peor) return <Hallazgo>Todos los proveedores con historial suficiente cumplen la meta.</Hallazgo>;
  return (
    <Hallazgo>
      <strong className="font-semibold text-texto">{peor.nombre}</strong> entregó a tiempo el {formatearPorcentaje(peor.tasaATiempo!)}% de sus OCs
      {peor.retrasoPromedioDias !== null && <>, con {peor.retrasoPromedioDias.toFixed(1)} días de retraso promedio cuando llega tarde</>}
      {peor.ocsVencidas > 0 && <>. Tiene {peor.ocsVencidas} de las {totalVencidas} OCs vencidas al corte</>}.
    </Hallazgo>
  );
}

function HallazgoTransportista({ transportistas }: { transportistas: DesempenoTransportista[] }) {
  const peor = transportistas.find((t) => t.entregas >= MINIMO_PARA_HALLAZGO && t.tasaCumplimiento !== null && t.tasaCumplimiento < METAS.cumplimientoTransportista);
  if (!peor) return <Hallazgo>Todos los transportistas con historial suficiente cumplen la meta de tránsito.</Hallazgo>;
  return (
    <Hallazgo>
      <strong className="font-semibold text-texto">{peor.nombre}</strong> cumplió el tránsito en el {formatearPorcentaje(peor.tasaCumplimiento!)}% de sus entregas
      {peor.abiertas > 0 && <> y tiene {plural(peor.abiertas, 'entrega abierta', 'entregas abiertas')}</>}.
    </Hallazgo>
  );
}
