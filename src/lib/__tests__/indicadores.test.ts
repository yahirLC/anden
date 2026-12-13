import { describe, expect, it } from 'vitest';
import { desempenoProveedores, desempenoTransportistas } from '@/lib/indicadores/desempeno';
import { conciliarInventario, exactitudInventario } from '@/lib/indicadores/inventario';
import { causaPrincipal, medirOtif, otifPorMes } from '@/lib/indicadores/otif';
import { CORTE, dia, entrega, ordenCompra, pedido } from './fabricas';

describe('OTIF', () => {
  const aTiempoCompleto = pedido({ fechaPrometida: dia(2026, 8, 10), fechaEntregaReal: dia(2026, 8, 9), toneladasEntregadas: 240 });
  const tarde = pedido({ fechaPrometida: dia(2026, 8, 10), fechaEntregaReal: dia(2026, 8, 14), toneladasEntregadas: 240, causaRetraso: 'Falta de materia prima' });
  const incompleto = pedido({ fechaPrometida: dia(2026, 8, 10), fechaEntregaReal: dia(2026, 8, 10), toneladasEntregadas: 200 });
  const dentroDeTolerancia = pedido({ fechaPrometida: dia(2026, 8, 10), fechaEntregaReal: dia(2026, 8, 10), toneladasEntregadas: 236 });
  const vencidoSinEntregar = pedido({ fechaPrometida: dia(2026, 12, 1) });
  const aunNoVence = pedido({ fechaPrometida: dia(2026, 12, 20) });

  it('cuenta a tiempo, completo y OTIF por separado', () => {
    const m = medirOtif([aTiempoCompleto, tarde, incompleto, dentroDeTolerancia]);
    expect(m).toMatchObject({ pedidos: 4, aTiempo: 3, completos: 3, otif: 2, tasaOtif: 0.5 });
  });

  it('un pedido vencido sin entregar cuenta como incumplido; uno que aún no vence no entra', () => {
    const meses = otifPorMes([aTiempoCompleto, vencidoSinEntregar, aunNoVence], CORTE);
    expect(meses.map((m) => [m.mes, m.medicion.pedidos, m.medicion.otif])).toEqual([
      ['2026-08', 1, 1],
      ['2026-12', 1, 0],
    ]);
  });

  it('identifica la causa principal de los incumplimientos', () => {
    expect(causaPrincipal([tarde, incompleto])).toEqual({ causa: 'Falta de materia prima', participacion: 1 });
  });
});

describe('desempeño', () => {
  it('proveedor: a tiempo sobre OCs recibidas, retraso promedio solo de las tardías', () => {
    const [p] = desempenoProveedores(
      [
        ordenCompra({ fechaPactada: dia(2026, 9, 1), fechaUltimaRecepcion: dia(2026, 9, 1), porEntregar: 0 }),
        ordenCompra({ fechaPactada: dia(2026, 9, 1), fechaUltimaRecepcion: dia(2026, 9, 11), porEntregar: 0 }),
        ordenCompra({ fechaPactada: dia(2026, 12, 1) }), // abierta y vencida
      ],
      CORTE,
    );
    expect(p).toMatchObject({ ocsRecibidas: 2, recibidasATiempo: 1, tasaATiempo: 0.5, retrasoPromedioDias: 10, ocsVencidas: 1 });
  });

  it('transportista: se mide el tránsito, no el retraso de embarque de la planta', () => {
    const embarqueTardioTransitoNormal = entrega({
      fechaPlanEmbarque: dia(2026, 9, 1), fechaPlanEntrega: dia(2026, 9, 3),
      fechaRealEmbarque: dia(2026, 9, 5), fechaRealEntrega: dia(2026, 9, 7),
    });
    const transitoLento = entrega({
      fechaPlanEmbarque: dia(2026, 9, 1), fechaPlanEntrega: dia(2026, 9, 3),
      fechaRealEmbarque: dia(2026, 9, 1), fechaRealEntrega: dia(2026, 9, 6),
    });
    const [t] = desempenoTransportistas([embarqueTardioTransitoNormal, transitoLento]);
    expect(t).toMatchObject({ entregas: 2, cumplen: 1, tasaCumplimiento: 0.5, retrasoPromedioDias: 3 });
  });
});

describe('conciliación de inventario', () => {
  const stock = [
    { material: 'A', textoBreve: 'A', centro: '1000', almacen: 'PT01', denominacionAlmacen: null, cantidad: 100, unidad: 'TO', valor: 200_000, moneda: 'USD' },
    { material: 'B', textoBreve: 'B', centro: '1000', almacen: 'PT01', denominacionAlmacen: null, cantidad: 100, unidad: 'TO', valor: 200_000, moneda: 'USD' },
    { material: 'C', textoBreve: 'C', centro: '1000', almacen: 'PT02', denominacionAlmacen: null, cantidad: 50, unidad: 'TO', valor: 100_000, moneda: 'USD' },
  ];
  const conteo = [
    { documentoInventario: null, material: 'A', textoBreve: 'A', centro: null, almacen: 'PT01', cantidadContada: 99.5, unidad: 'TO', fechaConteo: null },
    { documentoInventario: null, material: 'B', textoBreve: 'B', centro: null, almacen: 'PT01', cantidadContada: 90, unidad: 'TO', fechaConteo: null },
    { documentoInventario: null, material: 'D', textoBreve: 'D', centro: null, almacen: 'PT02', cantidadContada: 12, unidad: 'TO', fechaConteo: null },
  ];
  const renglones = conciliarInventario(stock, conteo);

  it('valúa la diferencia con el precio implícito del sistema', () => {
    const b = renglones.find((r) => r.material === 'B')!;
    expect(b).toMatchObject({ diferencia: -10, diferenciaRelativa: -0.1, valorDiferencia: -20_000, cuadra: false });
  });

  it('dentro de tolerancia cuadra; lo que falta en una fuente no cuadra', () => {
    expect(renglones.find((r) => r.material === 'A')!.cuadra).toBe(true);
    expect(renglones.find((r) => r.material === 'C')).toMatchObject({ cantidadFisica: null, cuadra: false });
    expect(renglones.find((r) => r.material === 'D')).toMatchObject({ cantidadSistema: null, valorDiferencia: null, cuadra: false });
    expect(exactitudInventario(renglones)).toEqual({ cuadran: 1, total: 4, tasa: 0.25 });
  });
});
