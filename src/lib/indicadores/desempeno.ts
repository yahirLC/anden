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
  /** Grupo de artículos más frecuente en sus OCs (materia prima, insumos…). */
  grupoArticulos: string | null;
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
      grupoArticulos: masFrecuente(ocs.map((oc) => oc.grupoArticulos)),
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
  /** Entregas sin fecha real de entrega al corte (planificadas o en tránsito). */
  abiertas: number;
}

/**
 * Se mide el tránsito (de embarque real a entrega real) contra el tránsito
 * planeado. Así un embarque tardío por culpa de planta no se le carga al transportista.
 */
export function desempenoTransportistas(entregas: readonly Entrega[]): DesempenoTransportista[] {
  const grupos = agrupar(entregas, (e) => e.transportistaCodigo);
  return [...grupos.values()].map((todas) => {
    const concluidas = todas.filter((e) => e.fechaRealEmbarque !== null && e.fechaRealEntrega !== null);
    const excesos = concluidas.map(excesoDeTransito).filter((d) => d > 0);
    return {
      codigo: todas[0].transportistaCodigo,
      nombre: todas[0].transportista,
      entregas: concluidas.length,
      cumplen: concluidas.length - excesos.length,
      tasaCumplimiento: concluidas.length > 0 ? (concluidas.length - excesos.length) / concluidas.length : null,
      retrasoPromedioDias: promedio(excesos),
      abiertas: todas.filter((e) => e.fechaRealEntrega === null).length,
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

function masFrecuente(valores: (string | null)[]): string | null {
  const conteo = new Map<string, number>();
  for (const v of valores) if (v) conteo.set(v, (conteo.get(v) ?? 0) + 1);
  return [...conteo.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function promedio(valores: number[]): number | null {
  return valores.length > 0 ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
}
