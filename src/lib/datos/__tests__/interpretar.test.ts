import { describe, expect, it } from 'vitest';
import { interpretarClave, interpretarFecha, interpretarNumero, normalizarEncabezado } from '../interpretar';

const dia = (anio: number, mes: number, d: number) => new Date(Date.UTC(anio, mes - 1, d));

describe('normalizarEncabezado', () => {
  it('ignora acentos, mayúsculas, espacios y signos', () => {
    expect(normalizarEncabezado(' Fecha  plan. Embarque ')).toBe('fechaplanembarque');
    expect(normalizarEncabezado('Almacén')).toBe(normalizarEncabezado('ALMACEN'));
  });
});

describe('interpretarNumero', () => {
  it.each([
    [1234.5, 1234.5],
    ['1,234.5', 1234.5],
    ['1.234,5', 1234.5],
    ['1,234,567', 1234567],
    ['1.234.567', 1234567],
    ['12,5', 12.5],
    ['150-', -150],
    ['-3.2', -3.2],
    [' 98 ', 98],
  ])('%j → %d', (entrada, esperado) => {
    expect(interpretarNumero(entrada)).toBe(esperado);
  });

  it('rechaza texto que no es número', () => {
    expect(interpretarNumero('pendiente')).toBeNull();
    expect(interpretarNumero('12 t')).toBeNull();
  });
});

describe('interpretarFecha', () => {
  it('lee el formato de SAP dd.mm.aaaa y variantes', () => {
    expect(interpretarFecha('04.06.2026')).toEqual(dia(2026, 6, 4));
    expect(interpretarFecha('4/6/2026')).toEqual(dia(2026, 6, 4));
    expect(interpretarFecha('2026-06-04')).toEqual(dia(2026, 6, 4));
  });

  it('convierte números de serie de Excel', () => {
    expect(interpretarFecha(46177)).toEqual(dia(2026, 6, 4));
  });

  it('redondea fracciones de día que deja Excel', () => {
    expect(interpretarFecha(new Date(Date.UTC(2026, 5, 3, 23, 59, 59)))).toEqual(dia(2026, 6, 4));
  });

  it('rechaza fechas imposibles o texto', () => {
    expect(interpretarFecha('31.02.2026')).toBeNull();
    expect(interpretarFecha('pendiente')).toBeNull();
    expect(interpretarFecha(12)).toBeNull();
  });
});

describe('interpretarClave', () => {
  it('quita ceros a la izquierda para cruzar archivos', () => {
    expect(interpretarClave('0011001001')).toBe('11001001');
    expect(interpretarClave(11001001)).toBe('11001001');
    expect(interpretarClave('PT01')).toBe('PT01');
  });
});
