import type { Pedido } from '@/lib/datos/tipos';
import { claveMes } from '@/lib/fechas';
import { TOLERANCIA_COMPLETO } from './metas';

/**
 * OTIF (On Time In Full): pedidos entregados a tiempo Y completos entre los
 * pedidos que ya debían entregarse.
 *
 * - Base: pedidos con fecha prometida en o antes del corte. Un pedido vencido
 *   que aún no se entrega cuenta como incumplido (no se excluye de la base).
 * - A tiempo: fecha de entrega real ≤ fecha prometida.
 * - Completo: entregado ≥ 98% de lo pedido (ver TOLERANCIA_COMPLETO).
 */

export function debiaEntregarse(pedido: Pedido, corte: Date): boolean {
  return pedido.fechaPrometida <= corte;
}

export function entregadoATiempo(pedido: Pedido): boolean {
  return pedido.fechaEntregaReal !== null && pedido.fechaEntregaReal <= pedido.fechaPrometida;
}

export function entregadoCompleto(pedido: Pedido): boolean {
  return pedido.fechaEntregaReal !== null && pedido.toneladasEntregadas >= pedido.toneladasPedidas * (1 - TOLERANCIA_COMPLETO);
}

export interface MedicionOtif {
  pedidos: number;
  aTiempo: number;
  completos: number;
  otif: number;
  /** Proporciones 0–1; null si no hay pedidos en la base. */
  tasaATiempo: number | null;
  tasaCompleto: number | null;
  tasaOtif: number | null;
}

export function medirOtif(pedidos: readonly Pedido[]): MedicionOtif {
  const aTiempo = pedidos.filter(entregadoATiempo).length;
  const completos = pedidos.filter(entregadoCompleto).length;
  const otif = pedidos.filter((p) => entregadoATiempo(p) && entregadoCompleto(p)).length;
  const tasa = (n: number) => (pedidos.length > 0 ? n / pedidos.length : null);
  return { pedidos: pedidos.length, aTiempo, completos, otif, tasaATiempo: tasa(aTiempo), tasaCompleto: tasa(completos), tasaOtif: tasa(otif) };
}

/** OTIF con la base correcta: solo pedidos que ya debían entregarse al corte. */
export function medirOtifAlCorte(pedidos: readonly Pedido[], corte: Date): MedicionOtif {
  return medirOtif(pedidos.filter((p) => debiaEntregarse(p, corte)));
}

export interface OtifMensual {
  /** "2026-08" */
  mes: string;
  medicion: MedicionOtif;
  /** Pedidos del mes que incumplieron, para explicar la caída. */
  incumplidos: Pedido[];
}

/** OTIF por mes de fecha prometida, solo con pedidos que ya debían entregarse al corte. */
export function otifPorMes(pedidos: readonly Pedido[], corte: Date): OtifMensual[] {
  const porMes = new Map<string, Pedido[]>();
  for (const pedido of pedidos) {
    if (!debiaEntregarse(pedido, corte)) continue;
    const mes = claveMes(pedido.fechaPrometida);
    porMes.set(mes, [...(porMes.get(mes) ?? []), pedido]);
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, grupo]) => ({
      mes,
      medicion: medirOtif(grupo),
      incumplidos: grupo.filter((p) => !(entregadoATiempo(p) && entregadoCompleto(p))),
    }));
}

/** Causa más frecuente entre pedidos incumplidos con causa registrada, con su participación. */
export function causaPrincipal(incumplidos: readonly Pedido[]): { causa: string; participacion: number } | null {
  const conCausa = incumplidos.filter((p) => p.causaRetraso);
  if (conCausa.length === 0) return null;
  const conteo = new Map<string, number>();
  for (const p of conCausa) conteo.set(p.causaRetraso!, (conteo.get(p.causaRetraso!) ?? 0) + 1);
  const [causa, n] = [...conteo.entries()].sort((a, b) => b[1] - a[1])[0];
  return { causa, participacion: n / conCausa.length };
}
