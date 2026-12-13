/**
 * Metas y tolerancias de la operación. Están juntas a propósito: son decisiones
 * de negocio, no de código, y deben poder revisarse en un solo lugar.
 */
export const METAS = {
  otif: 0.95,
  aTiempo: 0.96,
  completo: 0.98,
  exactitudInventario: 0.98,
  cumplimientoProveedor: 0.9,
  cumplimientoTransportista: 0.9,
} as const;

/** Un pedido cuenta como completo si se entregó al menos el 98% de lo pedido (tolerancia de báscula y corte). */
export const TOLERANCIA_COMPLETO = 0.02;

/** Un material cuadra si el conteo físico difiere del sistema en 1% o menos. */
export const TOLERANCIA_EXACTITUD = 0.01;
