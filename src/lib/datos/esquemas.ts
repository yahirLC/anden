import type { ConjuntoDatos, TipoArchivo } from './tipos';

/**
 * - clave: texto que se usa para cruzar archivos; se le quitan ceros a la
 *   izquierda porque SAP a veces exporta 0011001001 y a veces 11001001.
 */
export type TipoColumna = 'texto' | 'clave' | 'numero' | 'fecha';

export interface DefinicionColumna<T> {
  campo: keyof T & string;
  /** Encabezado tal como sale en la exportación de ejemplo. */
  encabezado: string;
  /** Otros nombres con los que SAP o un layout propio puede exportar la columna. */
  alias?: string[];
  tipo: TipoColumna;
  /** Si es false, el archivo es válido aunque no traiga la columna. */
  obligatoria: boolean;
  /** Si es true, la celda puede venir vacía (p. ej. fecha de entrega de un pedido abierto). */
  admiteVacio?: boolean;
}

export interface EsquemaArchivo<T> {
  tipo: TipoArchivo;
  nombre: string;
  transaccion: string;
  descripcion: string;
  archivoEjemplo: string;
  columnas: DefinicionColumna<T>[];
}

type Fila<K extends TipoArchivo> = ConjuntoDatos[K][number];

const pedidos: EsquemaArchivo<Fila<'pedidos'>> = {
  tipo: 'pedidos',
  nombre: 'Pedidos de clientes',
  transaccion: 'VA05',
  descripcion: 'Pedidos de venta con fechas solicitada, prometida y real.',
  archivoEjemplo: '/demo/pedidos_clientes.xlsx',
  columnas: [
    { campo: 'documentoVentas', encabezado: 'Documento ventas', alias: ['Documento de ventas', 'Doc. ventas', 'Pedido', 'Pedido de venta'], tipo: 'clave', obligatoria: true },
    { campo: 'fechaDocumento', encabezado: 'Fecha documento', alias: ['Fecha doc.', 'Fe.documento', 'Creado el'], tipo: 'fecha', obligatoria: true },
    { campo: 'clienteCodigo', encabezado: 'Solicitante', alias: ['Cliente', 'Código cliente'], tipo: 'clave', obligatoria: true },
    { campo: 'cliente', encabezado: 'Nombre solicitante', alias: ['Nombre cliente', 'Nombre 1'], tipo: 'texto', obligatoria: true },
    { campo: 'pais', encabezado: 'País', alias: ['Clave de país'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'material', encabezado: 'Material', tipo: 'clave', obligatoria: true },
    { campo: 'descripcion', encabezado: 'Descripción material', alias: ['Denominación', 'Texto breve', 'Descripción'], tipo: 'texto', obligatoria: true },
    { campo: 'tipoProducto', encabezado: 'Tipo producto', alias: ['Familia', 'Línea de producto'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'diametro', encabezado: 'Diámetro', alias: ['Diametro exterior', 'OD'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'grado', encabezado: 'Grado', alias: ['Grado de acero'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'toneladasPedidas', encabezado: 'Cantidad pedido (t)', alias: ['Cantidad pedido', 'Cantidad de pedido', 'Cantidad'], tipo: 'numero', obligatoria: true },
    { campo: 'toneladasEntregadas', encabezado: 'Cantidad entregada (t)', alias: ['Cantidad entregada', 'Ctd. entregada'], tipo: 'numero', obligatoria: true, admiteVacio: true },
    { campo: 'valorNeto', encabezado: 'Valor neto', tipo: 'numero', obligatoria: false, admiteVacio: true },
    { campo: 'moneda', encabezado: 'Moneda', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'fechaSolicitada', encabezado: 'Fecha solicitada', alias: ['Fe.entrega solicitada', 'Fecha de entrega solicitada'], tipo: 'fecha', obligatoria: true },
    { campo: 'fechaPrometida', encabezado: 'Fecha prometida', alias: ['Fecha confirmada', 'Fe.entrega confirmada'], tipo: 'fecha', obligatoria: true },
    { campo: 'fechaEntregaReal', encabezado: 'Fecha entrega real', alias: ['Fecha de entrega real', 'Fecha SM'], tipo: 'fecha', obligatoria: true, admiteVacio: true },
    { campo: 'estatus', encabezado: 'Estatus', alias: ['Status global', 'Estado'], tipo: 'texto', obligatoria: true },
    { campo: 'causaRetraso', encabezado: 'Causa de retraso', alias: ['Motivo de retraso', 'Causa'], tipo: 'texto', obligatoria: false, admiteVacio: true },
  ],
};

const ordenesCompra: EsquemaArchivo<Fila<'ordenesCompra'>> = {
  tipo: 'ordenesCompra',
  nombre: 'Órdenes de compra',
  transaccion: 'ME2N',
  descripcion: 'OCs de materia prima e insumos: fecha pactada contra recepción.',
  archivoEjemplo: '/demo/ordenes_compra.xlsx',
  columnas: [
    { campo: 'documentoCompras', encabezado: 'Documento compras', alias: ['Documento de compras', 'Pedido de compras', 'OC'], tipo: 'clave', obligatoria: true },
    { campo: 'fechaDocumento', encabezado: 'Fecha documento', alias: ['Fecha doc.'], tipo: 'fecha', obligatoria: false, admiteVacio: true },
    { campo: 'proveedorCodigo', encabezado: 'Proveedor', alias: ['Acreedor'], tipo: 'clave', obligatoria: true },
    { campo: 'proveedor', encabezado: 'Nombre proveedor', alias: ['Nombre del proveedor', 'Nombre acreedor'], tipo: 'texto', obligatoria: true },
    { campo: 'material', encabezado: 'Material', tipo: 'clave', obligatoria: true },
    { campo: 'textoBreve', encabezado: 'Texto breve', alias: ['Descripción'], tipo: 'texto', obligatoria: true },
    { campo: 'grupoArticulos', encabezado: 'Grupo de artículos', alias: ['Grupo artículos'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'cantidadPedida', encabezado: 'Cantidad pedido', alias: ['Cantidad de pedido', 'Cantidad'], tipo: 'numero', obligatoria: true },
    { campo: 'cantidadRecibida', encabezado: 'Cantidad recibida', alias: ['Ctd. recibida'], tipo: 'numero', obligatoria: true, admiteVacio: true },
    { campo: 'porEntregar', encabezado: 'Por entregar', alias: ['Por entregar (cantidad)', 'Cantidad pendiente'], tipo: 'numero', obligatoria: true, admiteVacio: true },
    { campo: 'unidad', encabezado: 'Unidad', alias: ['UM', 'Unidad de medida'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'precioNeto', encabezado: 'Precio neto', tipo: 'numero', obligatoria: false, admiteVacio: true },
    { campo: 'moneda', encabezado: 'Moneda', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'fechaPactada', encabezado: 'Fecha entrega pactada', alias: ['Fecha de entrega', 'Fe.entrega'], tipo: 'fecha', obligatoria: true },
    { campo: 'fechaUltimaRecepcion', encabezado: 'Fecha última recepción', alias: ['Fecha última EM', 'Fecha de recepción'], tipo: 'fecha', obligatoria: true, admiteVacio: true },
    { campo: 'imputacion', encabezado: 'Imputación', alias: ['Tipo de imputación'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'pedidoVenta', encabezado: 'Pedido de venta', alias: ['Pedido cliente', 'Documento ventas'], tipo: 'clave', obligatoria: false, admiteVacio: true },
  ],
};

const entregas: EsquemaArchivo<Fila<'entregas'>> = {
  tipo: 'entregas',
  nombre: 'Entregas',
  transaccion: 'VL06O',
  descripcion: 'Embarques por pedido: transportista y fechas plan contra real.',
  archivoEjemplo: '/demo/entregas.xlsx',
  columnas: [
    { campo: 'entrega', encabezado: 'Entrega', tipo: 'clave', obligatoria: true },
    { campo: 'documentoVentas', encabezado: 'Documento ventas', alias: ['Documento de ventas', 'Pedido'], tipo: 'clave', obligatoria: true },
    { campo: 'cliente', encabezado: 'Nombre solicitante', alias: ['Nombre cliente'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'destino', encabezado: 'Destino', alias: ['Lugar de destino'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'transportistaCodigo', encabezado: 'Transportista', alias: ['Agente de transportes'], tipo: 'clave', obligatoria: true },
    { campo: 'transportista', encabezado: 'Nombre transportista', alias: ['Nombre agente de transportes'], tipo: 'texto', obligatoria: true },
    { campo: 'toneladas', encabezado: 'Cantidad (t)', alias: ['Cantidad', 'Peso neto'], tipo: 'numero', obligatoria: true },
    { campo: 'fechaPlanEmbarque', encabezado: 'Fecha plan. embarque', alias: ['Fecha planificada de embarque', 'Fe.SM planificada'], tipo: 'fecha', obligatoria: true },
    { campo: 'fechaRealEmbarque', encabezado: 'Fecha real embarque', alias: ['Fecha SM real'], tipo: 'fecha', obligatoria: true, admiteVacio: true },
    { campo: 'fechaPlanEntrega', encabezado: 'Fecha plan. entrega', alias: ['Fecha de entrega'], tipo: 'fecha', obligatoria: true },
    { campo: 'fechaRealEntrega', encabezado: 'Fecha real entrega', alias: ['Fecha de entrega real'], tipo: 'fecha', obligatoria: true, admiteVacio: true },
    { campo: 'estatus', encabezado: 'Estatus', alias: ['Status', 'Estado'], tipo: 'texto', obligatoria: true },
  ],
};

const stockSistema: EsquemaArchivo<Fila<'stockSistema'>> = {
  tipo: 'stockSistema',
  nombre: 'Inventario en sistema',
  transaccion: 'MB52',
  descripcion: 'Stock libre utilización y su valor por material y almacén.',
  archivoEjemplo: '/demo/inventario_sistema.xlsx',
  columnas: [
    { campo: 'material', encabezado: 'Material', tipo: 'clave', obligatoria: true },
    { campo: 'textoBreve', encabezado: 'Texto breve', alias: ['Texto breve de material', 'Descripción'], tipo: 'texto', obligatoria: true },
    { campo: 'centro', encabezado: 'Centro', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'almacen', encabezado: 'Almacén', alias: ['Alm.'], tipo: 'texto', obligatoria: true },
    { campo: 'denominacionAlmacen', encabezado: 'Denominación almacén', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'cantidad', encabezado: 'Libre utilización', alias: ['Libre utiliz.', 'Stock libre'], tipo: 'numero', obligatoria: true },
    { campo: 'unidad', encabezado: 'Unidad', alias: ['UMB', 'Unidad medida base'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'valor', encabezado: 'Valor libre utilización', alias: ['Valor libre utiliz.', 'Valor'], tipo: 'numero', obligatoria: true },
    { campo: 'moneda', encabezado: 'Moneda', tipo: 'texto', obligatoria: false, admiteVacio: true },
  ],
};

const conteoFisico: EsquemaArchivo<Fila<'conteoFisico'>> = {
  tipo: 'conteoFisico',
  nombre: 'Conteo físico',
  transaccion: 'Conteo',
  descripcion: 'Cantidad contada por material y almacén.',
  archivoEjemplo: '/demo/inventario_fisico.xlsx',
  columnas: [
    { campo: 'documentoInventario', encabezado: 'Documento inventario', alias: ['Doc. inventario'], tipo: 'clave', obligatoria: false, admiteVacio: true },
    { campo: 'material', encabezado: 'Material', tipo: 'clave', obligatoria: true },
    { campo: 'textoBreve', encabezado: 'Texto breve', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'centro', encabezado: 'Centro', tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'almacen', encabezado: 'Almacén', alias: ['Alm.'], tipo: 'texto', obligatoria: true },
    { campo: 'cantidadContada', encabezado: 'Cantidad contada', alias: ['Cantidad recuento', 'Conteo'], tipo: 'numero', obligatoria: true },
    { campo: 'unidad', encabezado: 'Unidad', alias: ['UM'], tipo: 'texto', obligatoria: false, admiteVacio: true },
    { campo: 'fechaConteo', encabezado: 'Fecha conteo', alias: ['Fecha de recuento'], tipo: 'fecha', obligatoria: false, admiteVacio: true },
  ],
};

/** Orden en que se muestran en la pantalla de carga. */
export const ESQUEMAS = { pedidos, ordenesCompra, entregas, stockSistema, conteoFisico } as const;

export const TIPOS_ARCHIVO = Object.keys(ESQUEMAS) as TipoArchivo[];

export type EsquemaDe<K extends TipoArchivo> = EsquemaArchivo<Fila<K>>;
