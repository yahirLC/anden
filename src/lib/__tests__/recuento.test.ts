import { describe, expect, it } from 'vitest';
import type { RenglonConciliacion } from '@/lib/indicadores/inventario';
import { concentracionDiferencias, motivoRecuento, resumenPorAlmacen } from '@/lib/indicadores/recuento';

function renglon(cambios: Partial<RenglonConciliacion>): RenglonConciliacion {
  return {
    material: 'M1', textoBreve: '', almacen: 'PT01', unidad: 'TO',
    cantidadSistema: 100, cantidadFisica: 100, diferencia: 0, diferenciaRelativa: 0,
    precioUnitario: 1000, valorDiferencia: 0, cuadra: true,
    ...cambios,
  };
}

describe('motivoRecuento', () => {
  it('no pide recontar lo que cuadra ni diferencias chicas y baratas', () => {
    expect(motivoRecuento(renglon({}))).toBeNull();
    expect(motivoRecuento(renglon({ cuadra: false, diferencia: -2, diferenciaRelativa: -0.02, valorDiferencia: -200 }))).toBeNull();
  });

  it('pide recontar por valor, por porcentaje o por faltar en una fuente', () => {
    expect(motivoRecuento(renglon({ cuadra: false, diferencia: -2, diferenciaRelativa: -0.02, valorDiferencia: -6_000 }))).toBe('valor');
    expect(motivoRecuento(renglon({ cuadra: false, diferencia: -8, diferenciaRelativa: -0.08, valorDiferencia: -800 }))).toBe('porcentaje');
    expect(motivoRecuento(renglon({ cuadra: false, cantidadSistema: null, valorDiferencia: null }))).toBe('no-existe-en-sistema');
    expect(motivoRecuento(renglon({ cuadra: false, cantidadFisica: null }))).toBe('sin-conteo');
  });
});

describe('resumenPorAlmacen', () => {
  it('separa faltantes de sobrantes y ordena del almacén menos exacto al más exacto', () => {
    const renglones = [
      renglon({ almacen: 'PT01' }),
      renglon({ almacen: 'PT02', cuadra: false, diferencia: -10, diferenciaRelativa: -0.1, valorDiferencia: -10_000 }),
      renglon({ almacen: 'PT02', cuadra: false, diferencia: 3, diferenciaRelativa: 0.03, valorDiferencia: 3_000 }),
    ];
    const [primero, segundo] = resumenPorAlmacen(renglones, new Map([['PT02', 'Patio exterior']]));
    expect(primero).toMatchObject({ almacen: 'PT02', nombre: 'Patio exterior', exactitud: 0, faltanteUsd: -10_000, sobranteUsd: 3_000, netoUsd: -7_000, aRecontar: 1 });
    expect(segundo).toMatchObject({ almacen: 'PT01', exactitud: 1, aRecontar: 0 });
  });
});

describe('concentracionDiferencias', () => {
  it('mide cuánto del valor absoluto concentran los renglones más grandes', () => {
    const renglones = [-9_000, 500, -300, 200].map((v) => renglon({ valorDiferencia: v }));
    expect(concentracionDiferencias(renglones, 1)).toEqual({ proporcion: 0.9, total: 10_000 });
    expect(concentracionDiferencias([renglon({})], 1)).toBeNull();
  });
});
