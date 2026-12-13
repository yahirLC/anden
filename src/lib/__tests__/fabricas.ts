import type { Entrega, OrdenCompra, Pedido } from '@/lib/datos/tipos';

/** Fábricas de datos mínimos para pruebas: solo se especifica lo que importa al caso. */

export const dia = (anio: number, mes: number, d: number) => new Date(Date.UTC(anio, mes - 1, d));
export const CORTE = dia(2026, 12, 11);

export function pedido(cambios: Partial<Pedido> = {}): Pedido {
  return {
    documentoVentas: '11009001',
    fechaDocumento: dia(2026, 10, 1),
    clienteCodigo: '100201',
    cliente: 'Petrolera Golfo Norte',
    pais: 'MX',
    material: '300101',
    descripcion: 'CASING 9-5/8" L80 BTC R3',
    tipoProducto: 'Casing',
    diametro: '9-5/8"',
    grado: 'L80',
    toneladasPedidas: 240,
    toneladasEntregadas: 0,
    valorNeto: null,
    moneda: 'USD',
    fechaSolicitada: dia(2026, 12, 20),
    fechaPrometida: dia(2026, 12, 20),
    fechaEntregaReal: null,
    estatus: 'En proceso',
    causaRetraso: null,
    ...cambios,
  };
}

export function ordenCompra(cambios: Partial<OrdenCompra> = {}): OrdenCompra {
  return {
    documentoCompras: '4500012345',
    fechaDocumento: dia(2026, 10, 15),
    proveedorCodigo: '200101',
    proveedor: 'Laminados Cerro Prieto',
    material: '100105',
    textoBreve: 'BOBINA HRC 11.99 MM 5CT L80',
    grupoArticulos: 'Materia prima',
    cantidadPedida: 254.4,
    cantidadRecibida: 0,
    porEntregar: 254.4,
    unidad: 'TO',
    precioNeto: 905,
    moneda: 'USD',
    fechaPactada: dia(2026, 12, 1),
    fechaUltimaRecepcion: null,
    imputacion: 'E',
    pedidoVenta: '11009001',
    ...cambios,
  };
}

export function entrega(cambios: Partial<Entrega> = {}): Entrega {
  return {
    entrega: '80049001',
    documentoVentas: '11009001',
    cliente: 'Petrolera Golfo Norte',
    destino: 'Villahermosa, MX',
    transportistaCodigo: '400302',
    transportista: 'Autotransportes Ruta 57',
    toneladas: 240,
    fechaPlanEmbarque: dia(2026, 12, 18),
    fechaRealEmbarque: null,
    fechaPlanEntrega: dia(2026, 12, 20),
    fechaRealEntrega: null,
    estatus: 'Planificada',
    ...cambios,
  };
}
