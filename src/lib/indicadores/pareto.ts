import type { Pedido } from '@/lib/datos/tipos';
import { diasEntre } from '@/lib/fechas';

/** Corte del Pareto: las causas que juntas explican hasta este porcentaje son las "pocas vitales". */
export const CORTE_PARETO = 0.8;

export interface CausaPareto {
  causa: string;
  pedidos: number;
  /** Proporción 0–1 del total de incumplimientos con causa. */
  participacion: number;
  /** Proporción acumulada 0–1, en orden de mayor a menor. */
  acumulado: number;
  /** Está dentro del 80%: la causa que cruza el corte también cuenta. */
  vital: boolean;
  toneladas: number;
  /** Días promedio entre la fecha prometida y la entrega real; null si ninguno se ha entregado. */
  retrasoPromedioDias: number | null;
}

/**
 * Pareto de causas de retraso. Base: pedidos con causa registrada (en SAP la
 * causa se captura al cerrar un pedido entregado tarde).
 */
export function paretoCausas(pedidos: readonly Pedido[]): CausaPareto[] {
  const porCausa = new Map<string, Pedido[]>();
  for (const p of pedidos) {
    if (!p.causaRetraso) continue;
    porCausa.set(p.causaRetraso, [...(porCausa.get(p.causaRetraso) ?? []), p]);
  }
  const total = [...porCausa.values()].reduce((suma, grupo) => suma + grupo.length, 0);
  if (total === 0) return [];

  // Empate en número de pedidos: primero la de más toneladas, luego alfabético, para que el orden sea estable.
  const grupos = [...porCausa.entries()].sort(
    ([causaA, a], [causaB, b]) => b.length - a.length || toneladas(b) - toneladas(a) || causaA.localeCompare(causaB, 'es'),
  );

  let acumulado = 0;
  return grupos.map(([causa, grupo]) => {
    const anterior = acumulado;
    acumulado += grupo.length;
    const retrasos = grupo.filter((p) => p.fechaEntregaReal).map((p) => diasEntre(p.fechaPrometida, p.fechaEntregaReal!));
    return {
      causa,
      pedidos: grupo.length,
      participacion: grupo.length / total,
      acumulado: acumulado / total,
      vital: anterior / total < CORTE_PARETO,
      toneladas: toneladas(grupo),
      retrasoPromedioDias: retrasos.length > 0 ? retrasos.reduce((a, b) => a + b, 0) / retrasos.length : null,
    };
  });
}

function toneladas(grupo: readonly Pedido[]): number {
  return grupo.reduce((suma, p) => suma + p.toneladasPedidas, 0);
}
