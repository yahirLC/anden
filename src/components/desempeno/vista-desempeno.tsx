'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, PackageX, Truck, Factory } from 'lucide-react';
import { BorradoresCorreo } from '@/components/seguimiento/borrador-correo';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useDatos } from '@/lib/estado/datos-contexto';
import { borradorProveedor } from '@/lib/seguimiento/correos';
import { BarraMeta } from '@/components/comunes/barra-meta';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { COLUMNAS_PROVEEDORES, COLUMNAS_TRANSPORTISTAS, columnasOcsVencidas } from '@/lib/exportar/columnas';
import { exportarExcel, nombreArchivo } from '@/lib/exportar/excel';
import { Seccion } from '@/components/comunes/seccion';
import { RejillaCifras, TarjetaCifra } from '@/components/comunes/tarjeta-cifra';
import { Caja, TablaDatos, type Columna } from '@/components/comunes/tabla-datos';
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

  const peorProveedor = peorBajoMeta(proveedores, (p) => p.ocsRecibidas, (p) => p.tasaATiempo, METAS.cumplimientoProveedor);
  const peorTransportista = peorBajoMeta(transportistas, (t) => t.entregas, (t) => t.tasaCumplimiento, METAS.cumplimientoTransportista);
  const frenanPedido = vencidas.filter((oc) => oc.pedidoVenta).length;

  return (
    <>
      <Seccion titulo="Lo más importante" acciones={<BotonExportar alExportar={exportar} />}>
        <RejillaCifras>
          {peorProveedor ? (
            <TarjetaCifra
              tono="retraso"
              icono={Factory}
              cifra={formatearPorcentaje(peorProveedor.tasaATiempo!)}
              unidad="%"
              titulo={`de las OCs de ${peorProveedor.nombre} llegan a tiempo`}
              explicacion={`La meta es ${METAS.cumplimientoProveedor * 100} %.${peorProveedor.ocsVencidas > 0 ? ` Tiene ${peorProveedor.ocsVencidas} de las ${vencidas.length} OCs vencidas.` : ''}`}
            />
          ) : (
            <TarjetaCifra tono="ok" icono={Factory} cifra="Todos" titulo="los proveedores cumplen la meta" explicacion={`Meta de ${METAS.cumplimientoProveedor * 100} % de OCs a tiempo.`} />
          )}
          {peorTransportista ? (
            <TarjetaCifra
              tono="retraso"
              icono={Truck}
              cifra={formatearPorcentaje(peorTransportista.tasaCumplimiento!)}
              unidad="%"
              titulo={`de los viajes de ${peorTransportista.nombre} llegan en el tiempo planeado`}
              explicacion={`La meta es ${METAS.cumplimientoTransportista * 100} %.${peorTransportista.abiertas > 0 ? ` Lleva ${plural(peorTransportista.abiertas, 'entrega abierta', 'entregas abiertas')}.` : ''}`}
            />
          ) : (
            <TarjetaCifra tono="ok" icono={Truck} cifra="Todos" titulo="los transportistas cumplen la meta" explicacion={`Meta de ${METAS.cumplimientoTransportista * 100} % de viajes a tiempo.`} />
          )}
          <TarjetaCifra
            tono={vencidas.length > 0 ? 'retraso' : 'ok'}
            icono={PackageX}
            cifra={formatearEntero(vencidas.length)}
            titulo={vencidas.length === 1 ? 'orden de compra vencida' : 'órdenes de compra vencidas'}
            explicacion={vencidas.length === 0 ? 'Todo el material pactado ya llegó.' : `${plural(frenanPedido, 'frena', 'frenan')} un pedido de cliente. Están abajo, con su correo.`}
          />
        </RejillaCifras>
      </Seccion>

      <Seccion
        titulo="¿Qué proveedores entregan a tiempo?"
        ayuda={`Porcentaje de órdenes de compra que llegaron en la fecha pactada. La raya negra es la meta (${METAS.cumplimientoProveedor * 100} %).`}
      >
        <Caja><TablaDatos columnas={COLUMNAS_PROVEEDOR} filas={proveedores} clave={(p) => p.codigo} /></Caja>
      </Seccion>

      <Seccion
        titulo="¿Qué transportistas cumplen el tiempo de viaje?"
        ayuda="Solo se mide el viaje. Si la planta embarca tarde, no se le cuenta al transportista."
      >
        <Caja><TablaDatos columnas={COLUMNAS_TRANSPORTISTA} filas={transportistas} clave={(t) => t.codigo} /></Caja>
      </Seccion>

      <Seccion
        titulo="Órdenes de compra vencidas"
        ayuda="Material que ya debía haber llegado, de la más atrasada a la menos. Si tiene pedido, está frenando la entrega a un cliente."
      >
        <Caja>
          {vencidas.length === 0 ? (
            <p className="px-5 py-10 text-center text-[14px] text-acero">Ninguna orden de compra abierta pasó su fecha pactada.</p>
          ) : (
            <TablaDatos columnas={columnasVencidas(corte, setOcSeguimiento)} filas={vencidas} clave={(oc) => oc.documentoCompras} />
          )}
        </Caja>
      </Seccion>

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
    </>
  );
}

const COLUMNAS_PROVEEDOR: Columna<DesempenoProveedor>[] = [
  {
    encabezado: 'Proveedor',
    celda: (p) => (
      <>
        <span className="block font-medium">{p.nombre}</span>
        {p.grupoArticulos && <span className="block text-[13px] text-acero">{p.grupoArticulos}</span>}
      </>
    ),
  },
  { encabezado: 'OCs recibidas', alinear: 'derecha', celda: (p) => formatearEntero(p.ocsRecibidas), soloEscritorio: true },
  { encabezado: 'Llegan a tiempo', celda: (p) => <BarraMeta tasa={p.tasaATiempo} meta={METAS.cumplimientoProveedor} /> },
  { encabezado: 'Días tarde (prom.)', alinear: 'derecha', celda: (p) => dias(p.retrasoPromedioDias), soloEscritorio: true },
  { encabezado: 'OCs vencidas', alinear: 'derecha', celda: (p) => (p.ocsVencidas > 0 ? <span className="font-semibold">{p.ocsVencidas}</span> : <span className="text-acero">0</span>) },
];

const COLUMNAS_TRANSPORTISTA: Columna<DesempenoTransportista>[] = [
  { encabezado: 'Transportista', celda: (t) => <span className="font-medium">{t.nombre}</span> },
  { encabezado: 'Entregas', alinear: 'derecha', celda: (t) => formatearEntero(t.entregas), soloEscritorio: true },
  { encabezado: 'Llegan a tiempo', celda: (t) => <BarraMeta tasa={t.tasaCumplimiento} meta={METAS.cumplimientoTransportista} /> },
  { encabezado: 'Días tarde (prom.)', alinear: 'derecha', className: 'whitespace-nowrap', celda: (t) => dias(t.retrasoPromedioDias), soloEscritorio: true },
  { encabezado: 'En camino', alinear: 'derecha', celda: (t) => formatearEntero(t.abiertas), soloEscritorio: true },
];

function columnasVencidas(corte: Date, alRedactar: (oc: OrdenCompra) => void): Columna<OrdenCompra>[] {
  return [
    {
      encabezado: 'OC',
      celda: (oc) => (
        <>
          <span className="block font-semibold">{oc.documentoCompras}</span>
          <span className="block text-[13px] text-acero">{oc.proveedor}</span>
        </>
      ),
    },
    { encabezado: 'Material', className: 'ancho-condensado max-w-[220px] truncate', celda: (oc) => <span title={oc.textoBreve}>{oc.textoBreve}</span>, soloEscritorio: true },
    { encabezado: 'Debía llegar', alinear: 'derecha', celda: (oc) => formatearFechaCorta(oc.fechaPactada) },
    { encabezado: 'Atraso', alinear: 'derecha', celda: (oc) => <span className="font-semibold whitespace-nowrap text-retraso">{plural(diasVencida(oc, corte), 'día', 'días')}</span> },
    { encabezado: 'Pendiente', alinear: 'derecha', soloEscritorio: true, celda: (oc) => `${oc.unidad === 'TO' ? formatearToneladas(oc.porEntregar) : formatearEntero(oc.porEntregar)} ${oc.unidad === 'TO' ? 't' : (oc.unidad ?? '')}` },
    {
      encabezado: 'Frena el pedido',
      celda: (oc) =>
        oc.pedidoVenta ? (
          <Link href={`/pedidos?pedido=${oc.pedidoVenta}`} className="enlace">{oc.pedidoVenta}</Link>
        ) : (
          <span className="text-acero">Ninguno (stock)</span>
        ),
    },
    {
      encabezado: 'Correo',
      celda: (oc) => (
        <button
          onClick={() => alRedactar(oc)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap enlace focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta"
          aria-label={`Redactar correo a ${oc.proveedor} por la OC ${oc.documentoCompras}`}
        >
          <Mail className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Redactar</span>
        </button>
      ),
    },
  ];
}

/** El de peor cumplimiento bajo la meta, si tiene historial suficiente para señalarlo. */
function peorBajoMeta<T>(lista: T[], historial: (e: T) => number, tasa: (e: T) => number | null, meta: number): T | undefined {
  return lista.find((e) => historial(e) >= MINIMO_PARA_HALLAZGO && tasa(e) !== null && tasa(e)! < meta);
}
