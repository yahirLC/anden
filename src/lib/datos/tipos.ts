/**
 * Modelo de datos de Andén. Cada tipo corresponde a una exportación de SAP
 * ya validada y convertida: fechas como Date (UTC), cantidades como number.
 */

export interface Pedido {
  documentoVentas: string;
  fechaDocumento: Date;
  clienteCodigo: string;
  cliente: string;
  pais: string | null;
  material: string;
  descripcion: string;
  tipoProducto: string | null;
  diametro: string | null;
  grado: string | null;
  toneladasPedidas: number;
  toneladasEntregadas: number;
  valorNeto: number | null;
  moneda: string | null;
  fechaSolicitada: Date;
  fechaPrometida: Date;
  fechaEntregaReal: Date | null;
  estatus: string;
  causaRetraso: string | null;
}

export interface OrdenCompra {
  documentoCompras: string;
  fechaDocumento: Date | null;
  proveedorCodigo: string;
  proveedor: string;
  material: string;
  textoBreve: string;
  grupoArticulos: string | null;
  cantidadPedida: number;
  cantidadRecibida: number;
  porEntregar: number;
  unidad: string | null;
  precioNeto: number | null;
  moneda: string | null;
  fechaPactada: Date;
  fechaUltimaRecepcion: Date | null;
  imputacion: string | null;
  /** Pedido de venta al que está imputada la OC (imputación "E"). */
  pedidoVenta: string | null;
}

export interface Entrega {
  entrega: string;
  documentoVentas: string;
  cliente: string | null;
  destino: string | null;
  transportistaCodigo: string;
  transportista: string;
  toneladas: number;
  fechaPlanEmbarque: Date;
  fechaRealEmbarque: Date | null;
  fechaPlanEntrega: Date;
  fechaRealEntrega: Date | null;
  estatus: string;
}

export interface StockSistema {
  material: string;
  textoBreve: string;
  centro: string | null;
  almacen: string;
  denominacionAlmacen: string | null;
  cantidad: number;
  unidad: string | null;
  valor: number;
  moneda: string | null;
}

export interface ConteoFisico {
  documentoInventario: string | null;
  material: string;
  textoBreve: string | null;
  centro: string | null;
  almacen: string;
  cantidadContada: number;
  unidad: string | null;
  fechaConteo: Date | null;
}

/** Los cinco archivos que alimentan la torre de control. */
export interface ConjuntoDatos {
  pedidos: Pedido[];
  ordenesCompra: OrdenCompra[];
  entregas: Entrega[];
  stockSistema: StockSistema[];
  conteoFisico: ConteoFisico[];
}

export type TipoArchivo = keyof ConjuntoDatos;
