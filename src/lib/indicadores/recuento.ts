import type { RenglonConciliacion } from './inventario';

/**
 * Qué diferencias de inventario justifican volver a contar. No todo lo que no
 * cuadra amerita recuento: una diferencia de 2% en un material barato cuesta
 * más contarla que lo que vale. Se recuenta si se cumple cualquiera de:
 */
export const CRITERIOS_RECUENTO = {
  /** Diferencia en valor, en valor absoluto. */
  valorMinimoUsd: 5_000,
  /** Diferencia relativa al sistema, en valor absoluto. */
  diferenciaRelativaMinima: 0.05,
} as const;

export type MotivoRecuento = 'no-existe-en-sistema' | 'sin-conteo' | 'valor' | 'porcentaje';

export const DESCRIPCION_MOTIVO_RECUENTO: Record<MotivoRecuento, string> = {
  'no-existe-en-sistema': 'Contado, pero no existe en sistema',
  'sin-conteo': 'En sistema, pero no se contó',
  valor: `Diferencia de USD ${CRITERIOS_RECUENTO.valorMinimoUsd.toLocaleString('es-MX')} o más`,
  porcentaje: `Diferencia de ${CRITERIOS_RECUENTO.diferenciaRelativaMinima * 100}% o más`,
};

export function motivoRecuento(r: RenglonConciliacion): MotivoRecuento | null {
  if (r.cuadra) return null;
  if (r.cantidadSistema === null) return 'no-existe-en-sistema';
  if (r.cantidadFisica === null) return 'sin-conteo';
  if (r.valorDiferencia !== null && Math.abs(r.valorDiferencia) >= CRITERIOS_RECUENTO.valorMinimoUsd) return 'valor';
  if (r.diferenciaRelativa !== null && Math.abs(r.diferenciaRelativa) >= CRITERIOS_RECUENTO.diferenciaRelativaMinima) return 'porcentaje';
  return null;
}

export interface ResumenAlmacen {
  almacen: string;
  nombre: string | null;
  renglones: number;
  cuadran: number;
  /** 0–1 */
  exactitud: number;
  /** Suma de diferencias negativas en USD (número negativo o cero). */
  faltanteUsd: number;
  /** Suma de diferencias positivas en USD. */
  sobranteUsd: number;
  netoUsd: number;
  aRecontar: number;
}

export function resumenPorAlmacen(renglones: readonly RenglonConciliacion[], nombres: ReadonlyMap<string, string>): ResumenAlmacen[] {
  const porAlmacen = new Map<string, RenglonConciliacion[]>();
  for (const r of renglones) porAlmacen.set(r.almacen, [...(porAlmacen.get(r.almacen) ?? []), r]);

  return [...porAlmacen.entries()]
    .map(([almacen, grupo]) => {
      const valores = grupo.map((r) => r.valorDiferencia ?? 0);
      const cuadran = grupo.filter((r) => r.cuadra).length;
      const faltanteUsd = valores.filter((v) => v < 0).reduce((a, b) => a + b, 0);
      const sobranteUsd = valores.filter((v) => v > 0).reduce((a, b) => a + b, 0);
      return {
        almacen,
        nombre: nombres.get(almacen) ?? null,
        renglones: grupo.length,
        cuadran,
        exactitud: cuadran / grupo.length,
        faltanteUsd,
        sobranteUsd,
        netoUsd: faltanteUsd + sobranteUsd,
        aRecontar: grupo.filter((r) => motivoRecuento(r) !== null).length,
      };
    })
    .sort((a, b) => a.exactitud - b.exactitud);
}

/** Proporción del valor absoluto de las diferencias que concentran los N renglones más grandes. */
export function concentracionDiferencias(renglones: readonly RenglonConciliacion[], primeros: number): { proporcion: number; total: number } | null {
  const absolutos = renglones.map((r) => Math.abs(r.valorDiferencia ?? 0)).filter((v) => v > 0).sort((a, b) => b - a);
  const total = absolutos.reduce((a, b) => a + b, 0);
  if (total === 0) return null;
  return { proporcion: absolutos.slice(0, primeros).reduce((a, b) => a + b, 0) / total, total };
}
