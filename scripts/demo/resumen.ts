import { CAUSAS_RETRASO, type Almacen } from './catalogos';
import { claveMes, diasEntre } from './fechas';
import { FECHA_CORTE, type Entrega, type OrdenCompra, type Pedido, type RenglonInventario } from './generadores';

/**
 * Imprime los hallazgos sembrados para comprobar que los datos cuentan la
 * historia esperada. Es una verificación del generador, no la lógica de la app.
 */
export function imprimirResumen(pedidos: Pedido[], entregas: Entrega[], ordenes: OrdenCompra[], inventario: RenglonInventario[]) {
  const pct = (parte: number, total: number) => (total ? `${((parte / total) * 100).toFixed(1)}%` : '—');

  const entregados = pedidos.filter((p) => p.fechaEntregaReal);
  const aTiempo = (p: Pedido) => p.fechaEntregaReal! <= p.fechaPrometida;
  const completo = (p: Pedido) => p.toneladasEntregadas >= p.toneladasPedidas;

  console.log(`\nPedidos: ${pedidos.length} (${entregados.length} entregados, ${pedidos.length - entregados.length} abiertos)`);
  console.log(`OTIF global: ${pct(entregados.filter((p) => aTiempo(p) && completo(p)).length, entregados.length)}`);
  console.log(`  A tiempo: ${pct(entregados.filter(aTiempo).length, entregados.length)} · Completo: ${pct(entregados.filter(completo).length, entregados.length)}`);

  console.log('\nOTIF por mes de fecha prometida');
  const porMes = agrupar(entregados, (p) => claveMes(p.fechaPrometida));
  for (const [mes, grupo] of [...porMes].sort()) {
    console.log(`  ${mes}  ${pct(grupo.filter((p) => aTiempo(p) && completo(p)).length, grupo.length).padStart(6)}  (${grupo.length} pedidos)`);
  }

  console.log('\nPareto de causas (pedidos entregados tarde)');
  const tarde = entregados.filter((p) => p.causaRetraso);
  let acumulado = 0;
  const conteoCausas = CAUSAS_RETRASO.map((c) => ({ causa: c, n: tarde.filter((p) => p.causaRetraso === c).length })).sort((a, b) => b.n - a.n);
  for (const { causa, n } of conteoCausas) {
    acumulado += n;
    console.log(`  ${causa.padEnd(24)} ${String(n).padStart(3)}  acumulado ${pct(acumulado, tarde.length)}`);
  }

  console.log('\nProveedores (OCs recibidas)');
  for (const [nombre, grupo] of agrupar(ordenes.filter((o) => o.fechaUltimaRecepcion), (o) => o.proveedor.nombre)) {
    const retrasos = grupo.map((o) => diasEntre(o.fechaPactada, o.fechaUltimaRecepcion!));
    const tardias = retrasos.filter((d) => d > 0);
    const promedio = tardias.length ? tardias.reduce((a, b) => a + b, 0) / tardias.length : 0;
    console.log(`  ${nombre.padEnd(42)} a tiempo ${pct(grupo.length - tardias.length, grupo.length).padStart(6)}  retraso prom. ${promedio.toFixed(1)} d  (${grupo.length} OCs)`);
  }
  const vencidas = ordenes.filter((o) => o.cantidadRecibida < o.cantidadPedida && o.fechaPactada < FECHA_CORTE);
  console.log(`  OCs vencidas al corte: ${vencidas.length} de ${ordenes.filter((o) => o.cantidadRecibida < o.cantidadPedida).length} abiertas · ${vencidas.filter((o) => o.pedidoVenta).length} ligadas a pedidos`);

  console.log('\nTransportistas (tránsito real vs plan, entregas concluidas)');
  for (const [nombre, grupo] of agrupar(entregas.filter((e) => e.fechaRealEntrega), (e) => e.transportista.nombre)) {
    const cumple = grupo.filter((e) => diasEntre(e.fechaRealEmbarque!, e.fechaRealEntrega!) <= diasEntre(e.fechaPlanEmbarque, e.fechaPlanEntrega));
    console.log(`  ${nombre.padEnd(28)} cumplimiento ${pct(cumple.length, grupo.length).padStart(6)}  (${grupo.length} entregas)`);
  }

  console.log('\nExactitud de inventario (cuadra exacto · dentro de ±1%)');
  for (const [almacen, grupo] of agrupar(inventario, (r) => r.almacen as Almacen)) {
    const comparables = grupo.filter((r) => r.cantidadSistema !== null && r.cantidadFisica !== null);
    const exactos = comparables.filter((r) => r.cantidadFisica === r.cantidadSistema).length;
    const tolerancia = comparables.filter((r) => Math.abs(r.cantidadFisica! - r.cantidadSistema!) <= r.cantidadSistema! * 0.01).length;
    const valorDif = comparables.reduce((s, r) => s + (r.cantidadFisica! - r.cantidadSistema!) * r.precioUnitario, 0);
    console.log(`  ${almacen}  ${pct(exactos, comparables.length).padStart(6)} · ${pct(tolerancia, comparables.length).padStart(6)}  diferencia neta USD ${Math.round(valorDif).toLocaleString('en-US')}  (${grupo.length} renglones)`);
  }
}

function agrupar<T, K>(elementos: readonly T[], clave: (e: T) => K): Map<K, T[]> {
  const grupos = new Map<K, T[]>();
  for (const e of elementos) {
    const k = clave(e);
    grupos.set(k, [...(grupos.get(k) ?? []), e]);
  }
  return grupos;
}
