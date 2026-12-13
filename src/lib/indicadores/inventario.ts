import type { ConteoFisico, StockSistema } from '@/lib/datos/tipos';
import { TOLERANCIA_EXACTITUD } from './metas';

export interface RenglonConciliacion {
  material: string;
  textoBreve: string;
  almacen: string;
  unidad: string | null;
  /** null = el material no existe en esa fuente. */
  cantidadSistema: number | null;
  cantidadFisica: number | null;
  /** Físico − sistema. Negativo = faltante. */
  diferencia: number;
  /** Diferencia relativa al sistema; null si el sistema no lo tiene o está en cero. */
  diferenciaRelativa: number | null;
  precioUnitario: number | null;
  valorDiferencia: number | null;
  cuadra: boolean;
}

/**
 * Cruza stock en sistema (MB52) con conteo físico por material + almacén.
 * Un material que solo aparece en una de las dos fuentes nunca cuadra.
 */
export function conciliarInventario(stock: readonly StockSistema[], conteo: readonly ConteoFisico[]): RenglonConciliacion[] {
  const clave = (material: string, almacen: string) => `${material}|${almacen}`;
  const conteoPorClave = new Map(conteo.map((c) => [clave(c.material, c.almacen), c]));
  const renglones: RenglonConciliacion[] = [];

  for (const s of stock) {
    const c = conteoPorClave.get(clave(s.material, s.almacen));
    conteoPorClave.delete(clave(s.material, s.almacen));
    const precio = s.cantidad !== 0 ? s.valor / s.cantidad : null;
    renglones.push(construirRenglon(s.material, s.textoBreve, s.almacen, s.unidad, s.cantidad, c?.cantidadContada ?? null, precio));
  }
  // Lo que se contó pero no existe en sistema.
  for (const c of conteoPorClave.values()) {
    renglones.push(construirRenglon(c.material, c.textoBreve ?? '', c.almacen, c.unidad, null, c.cantidadContada, null));
  }
  return renglones;
}

function construirRenglon(
  material: string, textoBreve: string, almacen: string, unidad: string | null,
  sistema: number | null, fisica: number | null, precioUnitario: number | null,
): RenglonConciliacion {
  const diferencia = redondear((fisica ?? 0) - (sistema ?? 0));
  const diferenciaRelativa = sistema ? diferencia / sistema : null;
  const cuadra = sistema !== null && fisica !== null && Math.abs(diferencia) <= Math.abs(sistema) * TOLERANCIA_EXACTITUD;
  return {
    material, textoBreve, almacen, unidad,
    cantidadSistema: sistema, cantidadFisica: fisica,
    diferencia, diferenciaRelativa, precioUnitario,
    // Sin conteo no hay diferencia que valorizar: no se sabe cuánto hay, no es faltante.
    valorDiferencia: precioUnitario !== null && fisica !== null ? diferencia * precioUnitario : null,
    cuadra,
  };
}

/** Exactitud: proporción de renglones que cuadran dentro de la tolerancia. */
export function exactitudInventario(renglones: readonly RenglonConciliacion[]): { cuadran: number; total: number; tasa: number | null } {
  const cuadran = renglones.filter((r) => r.cuadra).length;
  return { cuadran, total: renglones.length, tasa: renglones.length > 0 ? cuadran / renglones.length : null };
}

/** Evita ruido de punto flotante (158.5 − 158.4 = 0.0999…). */
function redondear(valor: number): number {
  return Math.round(valor * 1000) / 1000;
}
