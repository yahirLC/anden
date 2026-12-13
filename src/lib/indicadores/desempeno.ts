import type { Entrega, OrdenCompra } from '@/lib/datos/tipos';
import { diasEntre } from '@/lib/fechas';

// ── Proveedores ─────────────────────────────────────────────────────────────

export function ocVencida(oc: OrdenCompra, corte: Date): boolean {
  return oc.porEntregar > 0 && oc.fechaPactada < corte;
}

/** Días que lleva vencida una OC abierta al corte. */
export function diasVencida(oc: OrdenCompra, corte: Date): number {
  return Math.max(0, diasEntre(oc.fechaPactada, corte));
}

export interface DesempenoProveedor {
  codigo: string;
  nombre: string;
  /** OCs con recepción registrada: la base del cumplimiento. */
  ocsRecibidas: number;
  recibidasATiempo: number;
  /** 0–1; null si no hay OCs recibidas. */
  tasaATiempo: number | null;
  /** Promedio de días de retraso de las OCs que llegaron tarde. */
  retrasoPromedioDias: number | null;
  ocsVencidas: number;
}

/**
 * Cumplimiento por proveedor: OCs recibidas en o antes de la fecha pactada.
 * Las OCs abiertas no entran al porcentaje (aún no se sabe), pero las vencidas se cuentan aparte.
 */
export function desempenoProveedores(ordenes: readonly OrdenCompra[], corte: Date): DesempenoProveedor[] {
  const grupos = agrupar(ordenes, (oc) => oc.proveedorCodigo);
  return [...grupos.values()].map((ocs) => {
    const recibidas = ocs.filter((oc) => oc.fechaUltimaRecepcion !== null);
    const retrasos = recibidas.map((oc) => diasEntre(oc.fechaPactada, oc.fechaUltimaRecepcion!)).filter((d) => d > 0);
    return {
      codigo: ocs[0].proveedorCodigo,
      nombre: ocs[0].proveedor,
      ocsRecibidas: recibidas.length,
      recibidasATiempo: recibidas.length - retrasos.length,
      tasaATiempo: recibidas.length > 0 ? (recibidas.length - retrasos.length) / recibidas.length : null,
      retrasoPromedioDias: promedio(retrasos),
      ocsVencidas: ocs.filter((oc) => ocVencida(oc, corte)).length,
    };
  });
}

// ── Transportistas ──────────────────────────────────────────────────────────

export interface DesempenoTransportista {
  codigo: string;
  nombre: string;
  entregas: number;
  cumplen: number;
  tasaCumplimiento: number | null;
  /** Días promedio por encima del tránsito planeado, en las entregas que no cumplieron. */
  retrasoPromedioDias: number | null;
}

/**
 * Se mide el tránsito (de embarque real a entrega real) contra el tránsito
 * planeado. Así un embarque tardío por culpa de planta no se le carga al transportista.
 */
export function desempenoTransportistas(entregas: readonly Entrega[]): DesempenoTransportista[] {
  const concluidas = entregas.filter((e) => e.fechaRealEmbarque !== null && e.fechaRealEntrega !== null);
  const grupos = agrupar(concluidas, (e) => e.transportistaCodigo);
  return [...grupos.values()].map((grupo) => {
    const excesos = grupo.map(excesoDeTransito).filter((d) => d > 0);
    return {
      codigo: grupo[0].transportistaCodigo,
      nombre: grupo[0].transportista,
      entregas: grupo.length,
      cumplen: grupo.length - excesos.length,
      tasaCumplimiento: (grupo.length - excesos.length) / grupo.length,
      retrasoPromedioDias: promedio(excesos),
    };
  });
}

function excesoDeTransito(entrega: Entrega): number {
  const planeado = diasEntre(entrega.fechaPlanEmbarque, entrega.fechaPlanEntrega);
  const real = diasEntre(entrega.fechaRealEmbarque!, entrega.fechaRealEntrega!);
  return real - planeado;
}

// ── Utilidades ──────────────────────────────────────────────────────────────

function agrupar<T>(elementos: readonly T[], clave: (e: T) => string): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const e of elementos) {
    const k = clave(e);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(e);
    else grupos.set(k, [e]);
  }
  return grupos;
}

function promedio(valores: number[]): number | null {
  return valores.length > 0 ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
}
