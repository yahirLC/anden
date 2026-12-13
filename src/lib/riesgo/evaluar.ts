import type { Entrega, OrdenCompra, Pedido } from '@/lib/datos/tipos';
import { diasEntre } from '@/lib/fechas';
import { formatearFecha, plural } from '@/lib/formato';
import { desempenoProveedores, desempenoTransportistas, diasVencida, ocVencida, type DesempenoProveedor, type DesempenoTransportista } from '@/lib/indicadores/desempeno';
import { METAS } from '@/lib/indicadores/metas';

/**
 * Regla de riesgo explicable. Cada pedido abierto pasa por una lista de reglas;
 * cada regla que aplica suma puntos y deja un motivo con la evidencia.
 *
 *   Retrasado  → ya pasó la fecha prometida y no se ha entregado.
 *   En riesgo  → suma UMBRAL_EN_RIESGO puntos o más.
 *   En tiempo  → el resto (puede tener motivos informativos de bajo puntaje).
 */

export const UMBRAL_EN_RIESGO = 30;
/** Días antes de la fecha prometida en los que un pedido sin embarcar ya es alerta. */
export const DIAS_ALERTA_SIN_EMBARQUE = 5;
/** Ventana para revisar entregas sin crear y OCs por vencer. */
export const DIAS_HORIZONTE = 10;

export const PUNTOS = {
  fechaPrometidaVencida: 50,
  ocMateriaPrimaVencida: 40,
  embarquePlaneadoSinSalir: 30,
  pocosDiasSinEmbarque: 25,
  ocConProveedorIncumplido: 20,
  sinEntregaProgramada: 20,
  transportistaBajoCumplimiento: 15,
} as const;

/** Cuándo aplica cada regla, en palabras: se muestra en el detalle del pedido. */
export const CONDICION_REGLA: Record<keyof typeof PUNTOS, string> = {
  fechaPrometidaVencida: 'La fecha prometida ya pasó y el pedido no se ha entregado.',
  ocMateriaPrimaVencida: 'Una OC de bobina imputada al pedido pasó su fecha pactada sin recibirse completa.',
  embarquePlaneadoSinSalir: 'La entrega tenía embarque planeado antes del corte y no ha salido.',
  pocosDiasSinEmbarque: `Faltan ${DIAS_ALERTA_SIN_EMBARQUE} días o menos para la fecha prometida y no se ha embarcado.`,
  ocConProveedorIncumplido: `La bobina está con un proveedor que cumple menos del ${METAS.cumplimientoProveedor * 100}% de sus OCs.`,
  sinEntregaProgramada: `Faltan ${DIAS_HORIZONTE} días o menos y el pedido no tiene entrega creada.`,
  transportistaBajoCumplimiento: `El transportista asignado cumple el tránsito en menos del ${METAS.cumplimientoTransportista * 100}% de sus entregas.`,
};

export type Semaforo = 'retrasado' | 'en-riesgo' | 'en-tiempo';

export interface Motivo {
  regla: keyof typeof PUNTOS;
  titulo: string;
  evidencia: string;
  puntos: number;
}

export interface PedidoEvaluado {
  pedido: Pedido;
  semaforo: Semaforo;
  /** 0–100 */
  puntaje: number;
  /** Ordenados de mayor a menor puntaje. */
  motivos: Motivo[];
  /** Días del corte a la fecha prometida; negativo = días de retraso. */
  holguraDias: number;
  entrega: Entrega | null;
  ordenesMateriaPrima: OrdenCompra[];
}

export interface EntradaEvaluacion {
  pedidos: readonly Pedido[];
  /** Opcionales: sin ellos se omiten las reglas que los necesitan. */
  ordenesCompra?: readonly OrdenCompra[];
  entregas?: readonly Entrega[];
  corte: Date;
}

interface Contexto {
  corte: Date;
  ordenesPorPedido: Map<string, OrdenCompra[]>;
  entregaPorPedido: Map<string, Entrega>;
  proveedores: Map<string, DesempenoProveedor>;
  transportistas: Map<string, DesempenoTransportista>;
  hayEntregas: boolean;
}

type Regla = (pedido: Pedido, ctx: Contexto) => Motivo | null;

// ── Reglas ──────────────────────────────────────────────────────────────────

const fechaPrometidaVencida: Regla = (pedido, { corte }) => {
  const dias = diasEntre(pedido.fechaPrometida, corte);
  if (dias <= 0) return null;
  return {
    regla: 'fechaPrometidaVencida',
    titulo: 'Fecha prometida vencida',
    evidencia: `Prometido para el ${formatearFecha(pedido.fechaPrometida)}: ${plural(dias, 'día')} de retraso y sin entregar.`,
    puntos: PUNTOS.fechaPrometidaVencida,
  };
};

const ocMateriaPrimaVencida: Regla = (pedido, ctx) => {
  const vencidas = (ctx.ordenesPorPedido.get(pedido.documentoVentas) ?? [])
    .filter((oc) => ocVencida(oc, ctx.corte))
    .sort((a, b) => a.fechaPactada.getTime() - b.fechaPactada.getTime());
  if (vencidas.length === 0) return null;
  const oc = vencidas[0];
  const adicionales = vencidas.length > 1 ? ` Y ${plural(vencidas.length - 1, 'OC vencida más', 'OCs vencidas más')}.` : '';
  return {
    regla: 'ocMateriaPrimaVencida',
    titulo: 'OC de materia prima vencida',
    evidencia: `OC ${oc.documentoCompras} de ${oc.proveedor}: ${oc.textoBreve}, ${formatearCantidad(oc.porEntregar, oc.unidad)} pendientes. Pactada para el ${formatearFecha(oc.fechaPactada)} (${plural(diasVencida(oc, ctx.corte), 'día')} de atraso).${adicionales}`,
    puntos: PUNTOS.ocMateriaPrimaVencida,
  };
};

const ocConProveedorIncumplido: Regla = (pedido, ctx) => {
  for (const oc of ctx.ordenesPorPedido.get(pedido.documentoVentas) ?? []) {
    const diasParaVencer = diasEntre(ctx.corte, oc.fechaPactada);
    if (oc.porEntregar <= 0 || diasParaVencer < 0 || diasParaVencer > DIAS_HORIZONTE) continue;
    const proveedor = ctx.proveedores.get(oc.proveedorCodigo);
    if (proveedor?.tasaATiempo == null || proveedor.tasaATiempo >= METAS.cumplimientoProveedor) continue;
    return {
      regla: 'ocConProveedorIncumplido',
      titulo: 'Materia prima con proveedor de bajo cumplimiento',
      evidencia: `OC ${oc.documentoCompras} vence el ${formatearFecha(oc.fechaPactada)}. ${proveedor.nombre} entregó a tiempo ${porcentaje(proveedor.tasaATiempo)} de sus OCs (meta ${porcentaje(METAS.cumplimientoProveedor)}).`,
      puntos: PUNTOS.ocConProveedorIncumplido,
    };
  }
  return null;
};

const embarquePlaneadoSinSalir: Regla = (pedido, ctx) => {
  const entrega = ctx.entregaPorPedido.get(pedido.documentoVentas);
  if (!entrega || entrega.fechaRealEmbarque !== null) return null;
  const dias = diasEntre(entrega.fechaPlanEmbarque, ctx.corte);
  if (dias <= 0) return null;
  return {
    regla: 'embarquePlaneadoSinSalir',
    titulo: 'Embarque planeado que no ha salido',
    evidencia: `La entrega ${entrega.entrega} debía embarcarse el ${formatearFecha(entrega.fechaPlanEmbarque)} (hace ${plural(dias, 'día')}).`,
    puntos: PUNTOS.embarquePlaneadoSinSalir,
  };
};

const pocosDiasSinEmbarque: Regla = (pedido, ctx) => {
  const holgura = diasEntre(ctx.corte, pedido.fechaPrometida);
  const entrega = ctx.entregaPorPedido.get(pedido.documentoVentas);
  const embarcado = entrega?.fechaRealEmbarque != null;
  if (embarcado || holgura < 0 || holgura > DIAS_ALERTA_SIN_EMBARQUE) return null;
  return {
    regla: 'pocosDiasSinEmbarque',
    titulo: 'Pocos días para la fecha prometida',
    evidencia: `${holgura === 0 ? 'Vence hoy' : `Faltan ${plural(holgura, 'día')} para el ${formatearFecha(pedido.fechaPrometida)}`} y el pedido no se ha embarcado.`,
    puntos: PUNTOS.pocosDiasSinEmbarque,
  };
};

const sinEntregaProgramada: Regla = (pedido, ctx) => {
  if (!ctx.hayEntregas || ctx.entregaPorPedido.has(pedido.documentoVentas)) return null;
  const holgura = diasEntre(ctx.corte, pedido.fechaPrometida);
  if (holgura < 0 || holgura > DIAS_HORIZONTE) return null;
  return {
    regla: 'sinEntregaProgramada',
    titulo: 'Sin entrega programada',
    evidencia: `Faltan ${plural(holgura, 'día')} para la fecha prometida y no hay entrega creada (VL06O).`,
    puntos: PUNTOS.sinEntregaProgramada,
  };
};

const transportistaBajoCumplimiento: Regla = (pedido, ctx) => {
  const entrega = ctx.entregaPorPedido.get(pedido.documentoVentas);
  if (!entrega) return null;
  const historial = ctx.transportistas.get(entrega.transportistaCodigo);
  if (historial?.tasaCumplimiento == null || historial.tasaCumplimiento >= METAS.cumplimientoTransportista) return null;
  return {
    regla: 'transportistaBajoCumplimiento',
    titulo: 'Transportista con bajo cumplimiento',
    evidencia: `${historial.nombre} cumplió el tiempo de tránsito en ${porcentaje(historial.tasaCumplimiento)} de sus entregas (meta ${porcentaje(METAS.cumplimientoTransportista)}).`,
    puntos: PUNTOS.transportistaBajoCumplimiento,
  };
};

const REGLAS: Regla[] = [
  fechaPrometidaVencida,
  ocMateriaPrimaVencida,
  embarquePlaneadoSinSalir,
  pocosDiasSinEmbarque,
  ocConProveedorIncumplido,
  sinEntregaProgramada,
  transportistaBajoCumplimiento,
];

// ── Evaluación ──────────────────────────────────────────────────────────────

/** Evalúa los pedidos abiertos (sin fecha de entrega real). */
export function evaluarPedidos({ pedidos, ordenesCompra = [], entregas = [], corte }: EntradaEvaluacion): PedidoEvaluado[] {
  const ctx = construirContexto(ordenesCompra, entregas, corte);

  return pedidos
    .filter((pedido) => pedido.fechaEntregaReal === null)
    .map((pedido) => {
      const motivos = REGLAS.map((regla) => regla(pedido, ctx))
        .filter((m): m is Motivo => m !== null)
        .sort((a, b) => b.puntos - a.puntos);
      const puntaje = Math.min(100, motivos.reduce((suma, m) => suma + m.puntos, 0));
      const holguraDias = diasEntre(corte, pedido.fechaPrometida);
      const semaforo: Semaforo = holguraDias < 0 ? 'retrasado' : puntaje >= UMBRAL_EN_RIESGO ? 'en-riesgo' : 'en-tiempo';
      return {
        pedido, semaforo, puntaje, motivos, holguraDias,
        entrega: ctx.entregaPorPedido.get(pedido.documentoVentas) ?? null,
        ordenesMateriaPrima: ctx.ordenesPorPedido.get(pedido.documentoVentas) ?? [],
      };
    })
    .sort(compararPorUrgencia);
}

const ORDEN_SEMAFORO: Record<Semaforo, number> = { retrasado: 0, 'en-riesgo': 1, 'en-tiempo': 2 };

/** Primero el semáforo; dentro de cada uno, el de mayor puntaje y luego el de menor holgura. */
export function compararPorUrgencia(a: PedidoEvaluado, b: PedidoEvaluado): number {
  return ORDEN_SEMAFORO[a.semaforo] - ORDEN_SEMAFORO[b.semaforo] || b.puntaje - a.puntaje || a.holguraDias - b.holguraDias;
}

/** Qué reglas no se pudieron evaluar por falta de archivos, para decirlo en pantalla. */
export function reglasOmitidas({ ordenesCompra, entregas }: Pick<EntradaEvaluacion, 'ordenesCompra' | 'entregas'>): string[] {
  const omitidas: string[] = [];
  if (!ordenesCompra) omitidas.push('Sin órdenes de compra (ME2N) no se revisa la materia prima.');
  if (!entregas) omitidas.push('Sin entregas (VL06O) no se revisan embarques ni transportistas.');
  return omitidas;
}

function construirContexto(ordenes: readonly OrdenCompra[], entregas: readonly Entrega[], corte: Date): Contexto {
  const ordenesPorPedido = new Map<string, OrdenCompra[]>();
  for (const oc of ordenes) {
    if (!oc.pedidoVenta) continue;
    ordenesPorPedido.set(oc.pedidoVenta, [...(ordenesPorPedido.get(oc.pedidoVenta) ?? []), oc]);
  }
  // Si un pedido tiene varias entregas, la que importa es la más reciente.
  const entregaPorPedido = new Map<string, Entrega>();
  for (const e of entregas) {
    const actual = entregaPorPedido.get(e.documentoVentas);
    if (!actual || e.fechaPlanEmbarque > actual.fechaPlanEmbarque) entregaPorPedido.set(e.documentoVentas, e);
  }
  return {
    corte,
    ordenesPorPedido,
    entregaPorPedido,
    proveedores: new Map(desempenoProveedores(ordenes, corte).map((p) => [p.codigo, p])),
    transportistas: new Map(desempenoTransportistas(entregas).map((t) => [t.codigo, t])),
    hayEntregas: entregas.length > 0,
  };
}

function porcentaje(tasa: number): string {
  return `${Math.round(tasa * 100)}%`;
}

function formatearCantidad(cantidad: number, unidad: string | null): string {
  const u = unidad === 'TO' || unidad === null ? 't' : unidad;
  return `${cantidad.toLocaleString('es-MX', { maximumFractionDigits: 1 })} ${u}`;
}

/**
 * El motivo que explica mejor el estado. "Fecha prometida vencida" dice que hay
 * retraso pero no por qué; si hay otro motivo, ese es el que se muestra.
 */
export function motivoPrincipal(evaluado: PedidoEvaluado): Motivo | null {
  return evaluado.motivos.find((m) => m.regla !== 'fechaPrometidaVencida') ?? evaluado.motivos[0] ?? null;
}
