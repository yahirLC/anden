import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analizar } from '@/lib/analisis/analizar';
import { leerArchivo } from '@/lib/datos/leer-archivo';
import type { ConjuntoDatos } from '@/lib/datos/tipos';
import { CORTE, pedido } from './fabricas';

async function leerDemo(nombre: string) {
  const r = await leerArchivo(new File([await readFile(path.join(process.cwd(), 'public', 'demo', nombre))], nombre));
  if (!r.ok) throw new Error(r.errores.join(' '));
  return r.filas;
}

describe('analizar', () => {
  it('la base del OTIF son solo los pedidos que debían entregarse al corte', () => {
    const vencido = pedido({ fechaPrometida: new Date(Date.UTC(2026, 11, 1)), fechaEntregaReal: null });
    const futuro = pedido({ fechaPrometida: new Date(Date.UTC(2027, 0, 15)), fechaEntregaReal: null });
    const { cumplimiento } = analizar({ pedidos: [vencido, futuro] }, CORTE);
    expect(cumplimiento?.global.pedidos).toBe(1);
    expect(cumplimiento?.global.tasaOtif).toBe(0);
  });

  it('deja en null los bloques cuyos archivos faltan', () => {
    const resultado = analizar({ pedidos: [pedido({})] }, CORTE);
    expect(resultado.cumplimiento).not.toBeNull();
    expect(resultado.compras).toBeNull();
    expect(resultado.inventario).toBeNull();
    expect(resultado.riesgo?.reglasOmitidas).toHaveLength(2);
  });

  it('con los datos de ejemplo cuadra con los hallazgos sembrados', async () => {
    const datos = {
      pedidos: await leerDemo('pedidos_clientes.xlsx'),
      ordenesCompra: await leerDemo('ordenes_compra.xlsx'),
      entregas: await leerDemo('entregas.xlsx'),
      stockSistema: await leerDemo('inventario_sistema.xlsx'),
      conteoFisico: await leerDemo('inventario_fisico.xlsx'),
    } as ConjuntoDatos;
    const a = analizar(datos, CORTE);

    expect(a.cumplimiento!.global.pedidos).toBe(336);
    const agosto = a.cumplimiento!.mensual.find((m) => m.mes === '2026-08')!;
    expect(agosto.medicion.tasaOtif).toBeLessThan(0.7);
    expect(a.compras!.principalVencidas?.proveedor).toBe('Laminados Cerro Prieto');
    expect(a.riesgo!.conteo.retrasado).toBe(6);
    expect(a.inventario!.exactitud.tasa).toBeLessThan(0.98);
  });
});
