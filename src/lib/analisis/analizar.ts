import type { ConjuntoDatos, OrdenCompra } from '@/lib/datos/tipos';
import { desempenoProveedores, desempenoTransportistas, ocVencida, type DesempenoProveedor, type DesempenoTransportista } from '@/lib/indicadores/desempeno';
import { conciliarInventario, exactitudInventario, type RenglonConciliacion } from '@/lib/indicadores/inventario';
import { resumenPorAlmacen, type ResumenAlmacen } from '@/lib/indicadores/recuento';
import { paretoCausas, type CausaPareto } from '@/lib/indicadores/pareto';
import { debiaEntregarse, medirOtif, otifPorMes, type MedicionOtif, type OtifMensual } from '@/lib/indicadores/otif';
import { evaluarPedidos, reglasOmitidas, type PedidoEvaluado, type Semaforo } from '@/lib/riesgo/evaluar';

/**
 * Todo lo que muestran las vistas, calculado una vez a partir de los archivos
 * cargados y la fecha de corte. Cada bloque es null si falta su archivo.
 */
export interface Analisis {
  corte: Date;
  cumplimiento: {
    /** Base: pedidos con fecha prometida en o antes del corte. */
    global: MedicionOtif;
    toneladas: number;
    primerMes: string | null;
    ultimoMes: string | null;
    mensual: OtifMensual[];
    /** Causas de retraso de todo el periodo, de mayor a menor. */
    pareto: CausaPareto[];
  } | null;
  riesgo: {
    /** Pedidos abiertos, del más urgente al menos urgente. */
    evaluados: PedidoEvaluado[];
    conteo: Record<Semaforo, number>;
    reglasOmitidas: string[];
  } | null;
  compras: {
    abiertas: number;
    vencidas: OrdenCompra[];
    /** Proveedor con más OCs vencidas, para dar contexto al KPI. */
    principalVencidas: { proveedor: string; ocs: number } | null;
    proveedores: DesempenoProveedor[];
  } | null;
  transporte: { transportistas: DesempenoTransportista[] } | null;
  inventario: {
    renglones: RenglonConciliacion[];
    exactitud: ReturnType<typeof exactitudInventario>;
    almacenes: ResumenAlmacen[];
  } | null;
}

export function analizar(datos: Partial<ConjuntoDatos>, corte: Date): Analisis {
  const { pedidos, ordenesCompra, entregas, stockSistema, conteoFisico } = datos;

  let cumplimiento: Analisis['cumplimiento'] = null;
  let riesgo: Analisis['riesgo'] = null;
  if (pedidos) {
    const base = pedidos.filter((p) => debiaEntregarse(p, corte));
    const mensual = otifPorMes(pedidos, corte);
    cumplimiento = {
      global: medirOtif(base),
      toneladas: base.reduce((suma, p) => suma + p.toneladasPedidas, 0),
      primerMes: mensual[0]?.mes ?? null,
      ultimoMes: mensual.at(-1)?.mes ?? null,
      mensual,
      pareto: paretoCausas(pedidos),
    };

    const evaluados = evaluarPedidos({ pedidos, ordenesCompra, entregas, corte });
    const conteo: Record<Semaforo, number> = { retrasado: 0, 'en-riesgo': 0, 'en-tiempo': 0 };
    for (const e of evaluados) conteo[e.semaforo]++;
    riesgo = { evaluados, conteo, reglasOmitidas: reglasOmitidas({ ordenesCompra, entregas }) };
  }

  let compras: Analisis['compras'] = null;
  if (ordenesCompra) {
    const vencidas = ordenesCompra.filter((oc) => ocVencida(oc, corte));
    const porProveedor = new Map<string, number>();
    for (const oc of vencidas) porProveedor.set(oc.proveedor, (porProveedor.get(oc.proveedor) ?? 0) + 1);
    const [principal] = [...porProveedor.entries()].sort((a, b) => b[1] - a[1]);
    compras = {
      abiertas: ordenesCompra.filter((oc) => oc.porEntregar > 0).length,
      vencidas,
      principalVencidas: principal ? { proveedor: principal[0], ocs: principal[1] } : null,
      proveedores: desempenoProveedores(ordenesCompra, corte),
    };
  }

  const transporte = entregas ? { transportistas: desempenoTransportistas(entregas) } : null;

  let inventario: Analisis['inventario'] = null;
  if (stockSistema && conteoFisico) {
    const renglones = conciliarInventario(stockSistema, conteoFisico);
    const nombres = new Map(stockSistema.filter((s) => s.denominacionAlmacen).map((s) => [s.almacen, s.denominacionAlmacen!]));
    inventario = { renglones, exactitud: exactitudInventario(renglones), almacenes: resumenPorAlmacen(renglones, nombres) };
  }

  return { corte, cumplimiento, riesgo, compras, transporte, inventario };
}
