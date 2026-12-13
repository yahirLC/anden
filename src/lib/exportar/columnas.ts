import type { OrdenCompra } from '@/lib/datos/tipos';
import { diasVencida, type DesempenoProveedor, type DesempenoTransportista } from '@/lib/indicadores/desempeno';
import type { RenglonConciliacion } from '@/lib/indicadores/inventario';
import type { CausaPareto } from '@/lib/indicadores/pareto';
import { DESCRIPCION_MOTIVO_RECUENTO, motivoRecuento, type ResumenAlmacen } from '@/lib/indicadores/recuento';
import type { PedidoEvaluado, Semaforo } from '@/lib/riesgo/evaluar';
import type { ColumnaExcel } from './excel';

/** Columnas de cada exportación, en un solo lugar para mantenerlas iguales a lo que se ve en pantalla. */

const ESTADO: Record<Semaforo, string> = { retrasado: 'Retrasado', 'en-riesgo': 'En riesgo', 'en-tiempo': 'En tiempo' };

export const COLUMNAS_PEDIDOS: ColumnaExcel<PedidoEvaluado>[] = [
  { encabezado: 'Pedido', valor: (e) => e.pedido.documentoVentas },
  { encabezado: 'Estado', valor: (e) => ESTADO[e.semaforo] },
  { encabezado: 'Puntaje', valor: (e) => e.puntaje, formato: 'entero' },
  { encabezado: 'Holgura (días)', valor: (e) => e.holguraDias, formato: 'entero' },
  { encabezado: 'Cliente', valor: (e) => e.pedido.cliente, ancho: 28 },
  { encabezado: 'País', valor: (e) => e.pedido.pais },
  { encabezado: 'Material', valor: (e) => e.pedido.material },
  { encabezado: 'Descripción', valor: (e) => e.pedido.descripcion, ancho: 32 },
  { encabezado: 'Toneladas', valor: (e) => e.pedido.toneladasPedidas, formato: 'decimal' },
  { encabezado: 'Fecha solicitada', valor: (e) => e.pedido.fechaSolicitada, formato: 'fecha' },
  { encabezado: 'Fecha prometida', valor: (e) => e.pedido.fechaPrometida, formato: 'fecha' },
  { encabezado: 'Estatus SAP', valor: (e) => e.pedido.estatus },
  { encabezado: 'Entrega', valor: (e) => e.entrega?.entrega ?? null },
  { encabezado: 'Transportista', valor: (e) => e.entrega?.transportista ?? null, ancho: 26 },
  { encabezado: 'Motivos', valor: (e) => e.motivos.map((m) => `${m.titulo} (+${m.puntos}): ${m.evidencia}`).join(' | ') || null, ancho: 80 },
];

export const COLUMNAS_PROVEEDORES: ColumnaExcel<DesempenoProveedor>[] = [
  { encabezado: 'Proveedor', valor: (p) => p.nombre, ancho: 34 },
  { encabezado: 'Grupo de artículos', valor: (p) => p.grupoArticulos, ancho: 18 },
  { encabezado: 'OCs recibidas', valor: (p) => p.ocsRecibidas, formato: 'entero' },
  { encabezado: 'A tiempo', valor: (p) => p.recibidasATiempo, formato: 'entero' },
  { encabezado: '% a tiempo', valor: (p) => p.tasaATiempo, formato: 'porcentaje' },
  { encabezado: 'Retraso promedio (días)', valor: (p) => p.retrasoPromedioDias, formato: 'decimal' },
  { encabezado: 'OCs vencidas', valor: (p) => p.ocsVencidas, formato: 'entero' },
];

export const COLUMNAS_TRANSPORTISTAS: ColumnaExcel<DesempenoTransportista>[] = [
  { encabezado: 'Transportista', valor: (t) => t.nombre, ancho: 28 },
  { encabezado: 'Entregas concluidas', valor: (t) => t.entregas, formato: 'entero' },
  { encabezado: 'Cumplen tránsito', valor: (t) => t.cumplen, formato: 'entero' },
  { encabezado: '% cumplimiento', valor: (t) => t.tasaCumplimiento, formato: 'porcentaje' },
  { encabezado: 'Exceso promedio (días)', valor: (t) => t.retrasoPromedioDias, formato: 'decimal' },
  { encabezado: 'Entregas abiertas', valor: (t) => t.abiertas, formato: 'entero' },
];

export function columnasOcsVencidas(corte: Date): ColumnaExcel<OrdenCompra>[] {
  return [
    { encabezado: 'OC', valor: (oc) => oc.documentoCompras },
    { encabezado: 'Proveedor', valor: (oc) => oc.proveedor, ancho: 34 },
    { encabezado: 'Material', valor: (oc) => oc.material },
    { encabezado: 'Texto breve', valor: (oc) => oc.textoBreve, ancho: 32 },
    { encabezado: 'Fecha pactada', valor: (oc) => oc.fechaPactada, formato: 'fecha' },
    { encabezado: 'Días de atraso', valor: (oc) => diasVencida(oc, corte), formato: 'entero' },
    { encabezado: 'Por entregar', valor: (oc) => oc.porEntregar, formato: 'decimal' },
    { encabezado: 'Unidad', valor: (oc) => oc.unidad },
    { encabezado: 'Pedido de venta', valor: (oc) => oc.pedidoVenta },
  ];
}

export const COLUMNAS_ALMACENES: ColumnaExcel<ResumenAlmacen>[] = [
  { encabezado: 'Almacén', valor: (a) => a.almacen },
  { encabezado: 'Denominación', valor: (a) => a.nombre, ancho: 28 },
  { encabezado: 'Renglones', valor: (a) => a.renglones, formato: 'entero' },
  { encabezado: 'Cuadran', valor: (a) => a.cuadran, formato: 'entero' },
  { encabezado: 'Exactitud', valor: (a) => a.exactitud, formato: 'porcentaje' },
  { encabezado: 'Faltante USD', valor: (a) => a.faltanteUsd, formato: 'usd' },
  { encabezado: 'Sobrante USD', valor: (a) => a.sobranteUsd, formato: 'usd' },
  { encabezado: 'Neto USD', valor: (a) => a.netoUsd, formato: 'usd' },
  { encabezado: 'A recontar', valor: (a) => a.aRecontar, formato: 'entero' },
];

export const COLUMNAS_CONCILIACION: ColumnaExcel<RenglonConciliacion>[] = [
  { encabezado: 'Almacén', valor: (r) => r.almacen },
  { encabezado: 'Material', valor: (r) => r.material },
  { encabezado: 'Texto breve', valor: (r) => r.textoBreve, ancho: 32 },
  { encabezado: 'Unidad', valor: (r) => r.unidad },
  { encabezado: 'Cantidad sistema', valor: (r) => r.cantidadSistema, formato: 'decimal' },
  { encabezado: 'Cantidad física', valor: (r) => r.cantidadFisica, formato: 'decimal' },
  { encabezado: 'Diferencia', valor: (r) => (r.cantidadSistema === null || r.cantidadFisica === null ? null : r.diferencia), formato: 'decimal' },
  { encabezado: 'Diferencia %', valor: (r) => r.diferenciaRelativa, formato: 'porcentaje' },
  { encabezado: 'Valor diferencia USD', valor: (r) => (r.valorDiferencia === null ? null : Math.round(r.valorDiferencia)), formato: 'usd' },
  { encabezado: 'Cuadra', valor: (r) => (r.cuadra ? 'Sí' : 'No') },
  {
    encabezado: 'Motivo de recuento',
    valor: (r) => {
      const motivo = motivoRecuento(r);
      return motivo ? DESCRIPCION_MOTIVO_RECUENTO[motivo] : null;
    },
    ancho: 36,
  },
];

export const COLUMNAS_PARETO: ColumnaExcel<CausaPareto>[] = [
  { encabezado: 'Causa', valor: (c) => c.causa, ancho: 26 },
  { encabezado: 'Pedidos', valor: (c) => c.pedidos, formato: 'entero' },
  { encabezado: 'Participación', valor: (c) => c.participacion, formato: 'porcentaje' },
  { encabezado: 'Acumulado', valor: (c) => c.acumulado, formato: 'porcentaje' },
  { encabezado: 'Vital (80/20)', valor: (c) => (c.vital ? 'Sí' : 'No') },
  { encabezado: 'Toneladas', valor: (c) => c.toneladas, formato: 'decimal' },
  { encabezado: 'Retraso promedio (días)', valor: (c) => c.retrasoPromedioDias, formato: 'decimal' },
];
