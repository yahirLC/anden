import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerArchivo } from '@/lib/datos/leer-archivo';
import type { Entrega, OrdenCompra, Pedido } from '@/lib/datos/tipos';
import { evaluarPedidos, PUNTOS, reglasOmitidas } from '@/lib/riesgo/evaluar';
import { CORTE, dia, entrega, ordenCompra, pedido } from './fabricas';

const evaluarUno = (p: Pedido, ordenesCompra?: OrdenCompra[], entregas?: Entrega[]) =>
  evaluarPedidos({ pedidos: [p], ordenesCompra, entregas, corte: CORTE })[0];

describe('regla de riesgo', () => {
  it('solo evalúa pedidos abiertos', () => {
    const entregado = pedido({ fechaEntregaReal: dia(2026, 12, 5) });
    expect(evaluarPedidos({ pedidos: [entregado], corte: CORTE })).toEqual([]);
  });

  it('pedido con fecha prometida vencida → retrasado, con los días de retraso como evidencia', () => {
    const r = evaluarUno(pedido({ fechaPrometida: dia(2026, 12, 2) }));
    expect(r.semaforo).toBe('retrasado');
    expect(r.holguraDias).toBe(-9);
    expect(r.motivos[0].evidencia).toBe('Prometido para el 02 dic 2026: 9 días de retraso y sin entregar.');
  });

  it('OC de materia prima vencida → en riesgo, citando OC, proveedor y atraso', () => {
    const r = evaluarUno(pedido(), [ordenCompra()]);
    expect(r.semaforo).toBe('en-riesgo');
    expect(r.puntaje).toBe(PUNTOS.ocMateriaPrimaVencida);
    expect(r.motivos[0].evidencia).toContain('OC 4500012345 de Laminados Cerro Prieto');
    expect(r.motivos[0].evidencia).toContain('(10 días de atraso)');
  });

  it('una OC recibida no genera alerta', () => {
    const recibida = ordenCompra({ cantidadRecibida: 254.4, porEntregar: 0, fechaUltimaRecepcion: dia(2026, 12, 3) });
    expect(evaluarUno(pedido(), [recibida]).semaforo).toBe('en-tiempo');
  });

  it('embarque planeado que no ha salido → en riesgo', () => {
    const r = evaluarUno(pedido(), [], [entrega({ fechaPlanEmbarque: dia(2026, 12, 8) })]);
    expect(r.motivos.map((m) => m.regla)).toContain('embarquePlaneadoSinSalir');
    expect(r.semaforo).toBe('en-riesgo');
  });

  it('pocos días para la fecha prometida sin embarcar', () => {
    const r = evaluarUno(pedido({ fechaPrometida: dia(2026, 12, 14) }), [], [entrega({ fechaPlanEmbarque: dia(2026, 12, 12) })]);
    expect(r.motivos.find((m) => m.regla === 'pocosDiasSinEmbarque')?.evidencia).toBe('Faltan 3 días para el 14 dic 2026 y el pedido no se ha embarcado.');
  });

  it('transportista con mal historial suma puntos pero por sí solo no pone el pedido en riesgo', () => {
    const historial = Array.from({ length: 4 }, (_, i) =>
      entrega({
        entrega: `8000${i}`, documentoVentas: `X${i}`, transportistaCodigo: '400301', transportista: 'Fletes Centauro',
        fechaPlanEmbarque: dia(2026, 9, 1), fechaPlanEntrega: dia(2026, 9, 3),
        fechaRealEmbarque: dia(2026, 9, 1), fechaRealEntrega: dia(2026, 9, i < 2 ? 3 : 6),
      }),
    );
    const asignada = entrega({ transportistaCodigo: '400301', transportista: 'Fletes Centauro' });
    const r = evaluarUno(pedido(), [], [...historial, asignada]);
    expect(r.motivos.map((m) => m.regla)).toEqual(['transportistaBajoCumplimiento']);
    expect(r.motivos[0].evidencia).toBe('Fletes Centauro cumplió el tiempo de tránsito en 50% de sus entregas (meta 90%).');
    expect(r.semaforo).toBe('en-tiempo');
  });

  it('sin entrega creada cerca de la fecha prometida, solo si se cargó VL06O', () => {
    const cercano = pedido({ fechaPrometida: dia(2026, 12, 18) });
    expect(evaluarUno(cercano, [], [entrega({ documentoVentas: 'otro' })]).motivos.map((m) => m.regla)).toContain('sinEntregaProgramada');
    expect(evaluarUno(cercano).motivos.map((m) => m.regla)).not.toContain('sinEntregaProgramada');
  });

  it('ordena por urgencia y avisa qué reglas no pudo revisar', () => {
    const resultado = evaluarPedidos({
      pedidos: [pedido({ documentoVentas: 'A' }), pedido({ documentoVentas: 'B', fechaPrometida: dia(2026, 12, 1) }), pedido({ documentoVentas: 'C' })],
      ordenesCompra: [ordenCompra({ pedidoVenta: 'C' })],
      corte: CORTE,
    });
    expect(resultado.map((r) => r.pedido.documentoVentas)).toEqual(['B', 'C', 'A']);
    expect(reglasOmitidas({ ordenesCompra: [] })).toEqual(['Sin entregas (VL06O) no se revisan embarques ni transportistas.']);
  });
});

describe('con los datos de ejemplo', () => {
  it('detecta los hallazgos sembrados: retrasos actuales, OCs vencidas de Cerro Prieto y Fletes Centauro', async () => {
    const leer = async (nombre: string) => {
      const archivo = new File([await readFile(path.join(process.cwd(), 'public', 'demo', nombre))], nombre);
      const r = await leerArchivo(archivo);
      if (!r.ok) throw new Error(r.errores.join(' '));
      return r.filas;
    };
    const evaluados = evaluarPedidos({
      pedidos: (await leer('pedidos_clientes.xlsx')) as Pedido[],
      ordenesCompra: (await leer('ordenes_compra.xlsx')) as OrdenCompra[],
      entregas: (await leer('entregas.xlsx')) as Entrega[],
      corte: CORTE,
    });
    const conteo = (s: string) => evaluados.filter((e) => e.semaforo === s).length;
    const conMotivo = (regla: string) => evaluados.filter((e) => e.motivos.some((m) => m.regla === regla));

    const deCerroPrieto = conMotivo('ocMateriaPrimaVencida').filter((e) => e.motivos.some((m) => m.evidencia.includes('Cerro Prieto')));
    const transportistasMarcados = new Set(conMotivo('transportistaBajoCumplimiento').map((e) => e.entrega?.transportista));

    expect(evaluados.length).toBe(70);
    expect(conteo('retrasado')).toBeGreaterThanOrEqual(5);
    expect(conteo('en-riesgo')).toBeGreaterThanOrEqual(10);
    // La mayoría de las OCs vencidas que frenan pedidos son de Cerro Prieto.
    expect(conMotivo('ocMateriaPrimaVencida').length).toBeGreaterThanOrEqual(10);
    expect(deCerroPrieto.length / conMotivo('ocMateriaPrimaVencida').length).toBeGreaterThan(0.8);
    expect(transportistasMarcados.has('Fletes Centauro')).toBe(true);
    expect(transportistasMarcados.has('Autotransportes Ruta 57')).toBe(false);
    console.info(`retrasados ${conteo('retrasado')} · en riesgo ${conteo('en-riesgo')} · en tiempo ${conteo('en-tiempo')}`);
  });
});
