/**
 * Genera los archivos de ejemplo de Andén en public/demo.
 *
 *   npm run datos:demo
 *
 * Los datos son ficticios y reproducibles (semilla fija). Imitan exportaciones
 * de SAP: VA05 (pedidos de venta), ME2N (órdenes de compra), VL06O (entregas),
 * MB52 (stock en sistema) y un conteo físico de inventario.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { Aleatorio } from './demo/aleatorio';
import { ALMACENES, CENTRO } from './demo/catalogos';
import { escribirLibro, type Columna } from './demo/excel';
import {
  FECHA_CORTE, PERFIL_CONTEO, generarInventario, generarOrdenesCompra, generarPedidosYEntregas,
  type Entrega, type OrdenCompra, type Pedido, type RenglonInventario,
} from './demo/generadores';
import { imprimirResumen } from './demo/resumen';

const SEMILLA = 20261211;
const SEMILLA_INVENTARIO = 20261131;
const CANTIDAD_PEDIDOS = 400;
const CANTIDAD_OC_INSUMOS = 90;
const CARPETA_SALIDA = path.join(process.cwd(), 'public', 'demo');

const columnasPedidos: Columna<Pedido>[] = [
  { encabezado: 'Documento ventas', valor: (p) => p.documentoVentas, ancho: 16 },
  { encabezado: 'Posición', valor: () => 10, ancho: 9 },
  { encabezado: 'Fecha documento', valor: (p) => p.fechaDocumento, ancho: 15, formato: 'fecha' },
  { encabezado: 'Solicitante', valor: (p) => p.cliente.codigo, ancho: 11 },
  { encabezado: 'Nombre solicitante', valor: (p) => p.cliente.nombre, ancho: 30 },
  { encabezado: 'País', valor: (p) => p.cliente.pais, ancho: 6 },
  { encabezado: 'Material', valor: (p) => p.producto.material, ancho: 10 },
  { encabezado: 'Descripción material', valor: (p) => p.producto.descripcion, ancho: 34 },
  { encabezado: 'Tipo producto', valor: (p) => p.producto.tipo, ancho: 12 },
  { encabezado: 'Diámetro', valor: (p) => p.producto.diametro, ancho: 9 },
  { encabezado: 'Grado', valor: (p) => p.producto.grado, ancho: 7 },
  { encabezado: 'Cantidad pedido (t)', valor: (p) => p.toneladasPedidas, ancho: 18, formato: 'toneladas' },
  { encabezado: 'Cantidad entregada (t)', valor: (p) => p.toneladasEntregadas, ancho: 20, formato: 'toneladas' },
  { encabezado: 'Valor neto', valor: (p) => Math.round(p.toneladasPedidas * p.producto.precioUsdTonelada * 100) / 100, ancho: 14, formato: 'importe' },
  { encabezado: 'Moneda', valor: () => 'USD', ancho: 8 },
  { encabezado: 'Fecha solicitada', valor: (p) => p.fechaSolicitada, ancho: 15, formato: 'fecha' },
  { encabezado: 'Fecha prometida', valor: (p) => p.fechaPrometida, ancho: 15, formato: 'fecha' },
  { encabezado: 'Fecha entrega real', valor: (p) => p.fechaEntregaReal, ancho: 17, formato: 'fecha' },
  { encabezado: 'Estatus', valor: (p) => p.estatus, ancho: 16 },
  { encabezado: 'Causa de retraso', valor: (p) => p.causaRetraso, ancho: 22 },
];

const columnasOrdenes: Columna<OrdenCompra>[] = [
  { encabezado: 'Documento compras', valor: (o) => o.documentoCompras, ancho: 17 },
  { encabezado: 'Posición', valor: () => 10, ancho: 9 },
  { encabezado: 'Fecha documento', valor: (o) => o.fechaDocumento, ancho: 15, formato: 'fecha' },
  { encabezado: 'Proveedor', valor: (o) => o.proveedor.codigo, ancho: 10 },
  { encabezado: 'Nombre proveedor', valor: (o) => o.proveedor.nombre, ancho: 38 },
  { encabezado: 'Material', valor: (o) => o.material, ancho: 10 },
  { encabezado: 'Texto breve', valor: (o) => o.textoBreve, ancho: 32 },
  { encabezado: 'Grupo de artículos', valor: (o) => o.grupoArticulos, ancho: 17 },
  { encabezado: 'Centro', valor: () => CENTRO, ancho: 8 },
  { encabezado: 'Cantidad pedido', valor: (o) => o.cantidadPedida, ancho: 15, formato: 'importe' },
  { encabezado: 'Cantidad recibida', valor: (o) => o.cantidadRecibida, ancho: 16, formato: 'importe' },
  { encabezado: 'Por entregar', valor: (o) => Math.round((o.cantidadPedida - o.cantidadRecibida) * 10) / 10, ancho: 13, formato: 'importe' },
  { encabezado: 'Unidad', valor: (o) => o.unidad, ancho: 8 },
  { encabezado: 'Precio neto', valor: (o) => o.precioNeto, ancho: 12, formato: 'importe' },
  { encabezado: 'Moneda', valor: () => 'USD', ancho: 8 },
  { encabezado: 'Fecha entrega pactada', valor: (o) => o.fechaPactada, ancho: 20, formato: 'fecha' },
  { encabezado: 'Fecha última recepción', valor: (o) => o.fechaUltimaRecepcion, ancho: 21, formato: 'fecha' },
  { encabezado: 'Imputación', valor: (o) => o.imputacion, ancho: 11 },
  { encabezado: 'Pedido de venta', valor: (o) => o.pedidoVenta?.documentoVentas ?? null, ancho: 15 },
];

const columnasEntregas: Columna<Entrega>[] = [
  { encabezado: 'Entrega', valor: (e) => e.entrega, ancho: 11 },
  { encabezado: 'Documento ventas', valor: (e) => e.pedido.documentoVentas, ancho: 16 },
  { encabezado: 'Solicitante', valor: (e) => e.pedido.cliente.codigo, ancho: 11 },
  { encabezado: 'Nombre solicitante', valor: (e) => e.pedido.cliente.nombre, ancho: 30 },
  { encabezado: 'Destino', valor: (e) => `${e.pedido.cliente.ciudad}, ${e.pedido.cliente.pais}`, ancho: 26 },
  { encabezado: 'Transportista', valor: (e) => e.transportista.codigo, ancho: 13 },
  { encabezado: 'Nombre transportista', valor: (e) => e.transportista.nombre, ancho: 26 },
  { encabezado: 'Cantidad (t)', valor: (e) => e.toneladas, ancho: 12, formato: 'toneladas' },
  { encabezado: 'Fecha plan. embarque', valor: (e) => e.fechaPlanEmbarque, ancho: 19, formato: 'fecha' },
  { encabezado: 'Fecha real embarque', valor: (e) => e.fechaRealEmbarque, ancho: 19, formato: 'fecha' },
  { encabezado: 'Fecha plan. entrega', valor: (e) => e.fechaPlanEntrega, ancho: 18, formato: 'fecha' },
  { encabezado: 'Fecha real entrega', valor: (e) => e.fechaRealEntrega, ancho: 18, formato: 'fecha' },
  { encabezado: 'Estatus', valor: (e) => e.estatus, ancho: 12 },
];

const columnasStockSistema: Columna<RenglonInventario>[] = [
  { encabezado: 'Material', valor: (r) => r.material, ancho: 10 },
  { encabezado: 'Texto breve', valor: (r) => r.textoBreve, ancho: 34 },
  { encabezado: 'Centro', valor: () => CENTRO, ancho: 8 },
  { encabezado: 'Almacén', valor: (r) => r.almacen, ancho: 9 },
  { encabezado: 'Denominación almacén', valor: (r) => ALMACENES[r.almacen], ancho: 26 },
  { encabezado: 'Libre utilización', valor: (r) => r.cantidadSistema, ancho: 16, formato: 'importe' },
  { encabezado: 'Unidad', valor: (r) => r.unidad, ancho: 8 },
  { encabezado: 'Valor libre utilización', valor: (r) => Math.round(r.cantidadSistema! * r.precioUnitario * 100) / 100, ancho: 21, formato: 'importe' },
  { encabezado: 'Moneda', valor: () => 'USD', ancho: 8 },
];

const DOCUMENTO_INVENTARIO: Record<RenglonInventario['almacen'], string> = {
  PT01: '100000451', PT02: '100000452', MP01: '100000453', IN01: '100000454',
};

const columnasConteoFisico: Columna<RenglonInventario>[] = [
  { encabezado: 'Documento inventario', valor: (r) => DOCUMENTO_INVENTARIO[r.almacen], ancho: 19 },
  { encabezado: 'Material', valor: (r) => r.material, ancho: 10 },
  { encabezado: 'Texto breve', valor: (r) => r.textoBreve, ancho: 34 },
  { encabezado: 'Centro', valor: () => CENTRO, ancho: 8 },
  { encabezado: 'Almacén', valor: (r) => r.almacen, ancho: 9 },
  { encabezado: 'Cantidad contada', valor: (r) => r.cantidadFisica, ancho: 16, formato: 'importe' },
  { encabezado: 'Unidad', valor: (r) => r.unidad, ancho: 8 },
  { encabezado: 'Fecha conteo', valor: (r) => PERFIL_CONTEO[r.almacen].fechaConteo, ancho: 13, formato: 'fecha' },
];

async function main() {
  const azar = new Aleatorio(SEMILLA);
  const { planes, pedidos, entregas } = generarPedidosYEntregas(azar, CANTIDAD_PEDIDOS);
  const ordenes = generarOrdenesCompra(azar, planes, CANTIDAD_OC_INSUMOS);
  // El inventario no depende de pedidos ni OCs: con su propia semilla, cambiar esos datos no lo altera.
  const inventario = generarInventario(new Aleatorio(SEMILLA_INVENTARIO));

  const porFolio = <T,>(folio: (e: T) => string) => (a: T, b: T) => folio(a).localeCompare(folio(b));

  await mkdir(CARPETA_SALIDA, { recursive: true });
  const salida = (archivo: string) => path.join(CARPETA_SALIDA, archivo);
  await escribirLibro(salida('pedidos_clientes.xlsx'), 'VA05', columnasPedidos, [...pedidos].sort(porFolio((p) => p.documentoVentas)));
  await escribirLibro(salida('ordenes_compra.xlsx'), 'ME2N', columnasOrdenes, [...ordenes].sort(porFolio((o) => o.documentoCompras)));
  await escribirLibro(salida('entregas.xlsx'), 'VL06O', columnasEntregas, [...entregas].sort(porFolio((e) => e.entrega)));
  await escribirLibro(salida('inventario_sistema.xlsx'), 'MB52', columnasStockSistema, inventario.filter((r) => r.cantidadSistema !== null));
  await escribirLibro(salida('inventario_fisico.xlsx'), 'Conteo', columnasConteoFisico, inventario.filter((r) => r.cantidadFisica !== null));

  console.log(`Archivos generados en ${path.relative(process.cwd(), CARPETA_SALIDA)} · corte ${FECHA_CORTE.toISOString().slice(0, 10)}`);
  imprimirResumen(pedidos, entregas, ordenes, inventario);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
