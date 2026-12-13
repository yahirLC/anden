import { describe, expect, it } from 'vitest';
import { paretoCausas } from '@/lib/indicadores/pareto';
import { dia, pedido } from './fabricas';

const tarde = (causa: string, diasTarde = 4) =>
  pedido({ causaRetraso: causa, fechaPrometida: dia(2026, 9, 10), fechaEntregaReal: dia(2026, 9, 10 + diasTarde) });

describe('paretoCausas', () => {
  it('ordena de mayor a menor, acumula y marca como vital hasta la causa que cruza el 80%', () => {
    const pedidos = [
      ...Array.from({ length: 5 }, () => tarde('Transportista')),
      ...Array.from({ length: 3 }, () => tarde('Falta de materia prima', 10)),
      tarde('Calidad'),
      tarde('Documentación'),
      pedido({ causaRetraso: null }),
    ];
    const pareto = paretoCausas(pedidos);
    expect(pareto.map((c) => [c.causa, c.pedidos, c.acumulado, c.vital])).toEqual([
      ['Transportista', 5, 0.5, true],
      ['Falta de materia prima', 3, 0.8, true],
      ['Calidad', 1, 0.9, false],
      ['Documentación', 1, 1, false],
    ]);
    expect(pareto[1].retrasoPromedioDias).toBe(10);
  });

  it('sin causas registradas devuelve una lista vacía', () => {
    expect(paretoCausas([pedido({})])).toEqual([]);
  });
});
