import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { interpretarMatriz, leerArchivo } from '../leer-archivo';
import type { Pedido } from '../tipos';

const CARPETA_DEMO = path.join(process.cwd(), 'public', 'demo');

async function archivoDemo(nombre: string): Promise<File> {
  return new File([await readFile(path.join(CARPETA_DEMO, nombre))], nombre);
}

const ENCABEZADOS_PEDIDOS = [
  'Documento ventas', 'Fecha documento', 'Solicitante', 'Nombre solicitante', 'Material', 'Descripción material',
  'Cantidad pedido (t)', 'Cantidad entregada (t)', 'Fecha solicitada', 'Fecha prometida', 'Fecha entrega real', 'Estatus',
];
const filaPedido = (documento: string, prometida: unknown) => [
  documento, '01.05.2026', '100201', 'Petrolera Golfo Norte', '300101', 'CASING 7" L80 BTC', '120,5', '120,5',
  '01.06.2026', prometida, '', 'Abierto',
];

describe('leerArchivo con los datos de ejemplo', () => {
  it.each([
    ['pedidos_clientes.xlsx', 'pedidos', 400],
    ['ordenes_compra.xlsx', 'ordenesCompra', 204],
    ['entregas.xlsx', 'entregas', 384],
    ['inventario_sistema.xlsx', 'stockSistema', 251],
    ['inventario_fisico.xlsx', 'conteoFisico', 252],
  ])('reconoce %s como %s', async (nombre, tipo, filas) => {
    const resultado = await leerArchivo(await archivoDemo(nombre));
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.tipo).toBe(tipo);
    expect(resultado.filas).toHaveLength(filas);
    expect(resultado.advertencias).toEqual([]);
  });

  it('identifica el archivo por su contenido, no por su nombre', async () => {
    const original = await archivoDemo('entregas.xlsx');
    const renombrado = new File([await original.arrayBuffer()], 'export_martes.xlsx');
    const resultado = await leerArchivo(renombrado);
    expect(resultado.ok && resultado.tipo).toBe('entregas');
  });

  it('convierte fechas y cantidades', async () => {
    const resultado = await leerArchivo(await archivoDemo('pedidos_clientes.xlsx'));
    if (!resultado.ok) throw new Error('debió leerse');
    const primero = resultado.filas[0] as Pedido;
    expect(primero.documentoVentas).toBe('11001001');
    expect(primero.fechaPrometida).toEqual(new Date(Date.UTC(2026, 5, 4)));
    expect(typeof primero.toneladasPedidas).toBe('number');
  });
});

describe('interpretarMatriz con archivos con problemas', () => {
  it('rechaza extensiones que no son Excel', async () => {
    const resultado = await leerArchivo(new File(['hola'], 'pedidos.pdf'));
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.errores[0]).toMatch(/No es un archivo de Excel/);
  });

  it('nombra las columnas obligatorias que faltan', () => {
    const sinFechas = ENCABEZADOS_PEDIDOS.filter((e) => e !== 'Fecha prometida' && e !== 'Estatus');
    const resultado = interpretarMatriz('va05.xlsx', [sinFechas, sinFechas.map(() => 'x')]);
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.tipo).toBe('pedidos');
    expect(resultado.errores[0]).toBe('Faltan columnas obligatorias: Fecha prometida, Estatus.');
  });

  it('explica que no reconoce un archivo ajeno', () => {
    const resultado = interpretarMatriz('nomina.xlsx', [['Empleado', 'Puesto', 'Sueldo'], ['Ana', 'Analista', 1000]]);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.errores[1]).toBe('Encabezados encontrados: Empleado, Puesto, Sueldo.');
  });

  it('encuentra los encabezados aunque haya títulos arriba', () => {
    const resultado = interpretarMatriz('va05.xlsx', [
      ['Lista de pedidos de cliente'],
      [],
      ENCABEZADOS_PEDIDOS,
      filaPedido('0011009001', '15.06.2026'),
    ]);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect((resultado.filas[0] as Pedido).documentoVentas).toBe('11009001');
  });

  it('omite pocas filas inválidas con advertencia y dice cuál y por qué', () => {
    const filas = Array.from({ length: 20 }, (_, i) => filaPedido(String(11009001 + i), '15.06.2026'));
    filas[4] = filaPedido('11009005', 'pendiente');
    const resultado = interpretarMatriz('va05.xlsx', [ENCABEZADOS_PEDIDOS, ...filas]);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.filas).toHaveLength(19);
    expect(resultado.advertencias).toContain('Fila 6, "Fecha prometida": "pendiente" no es una fecha válida.');
  });

  it('rechaza el archivo si demasiadas filas tienen errores', () => {
    const filas = Array.from({ length: 10 }, (_, i) => filaPedido(String(11009001 + i), i < 3 ? 'sin fecha' : '15.06.2026'));
    const resultado = interpretarMatriz('va05.xlsx', [ENCABEZADOS_PEDIDOS, ...filas]);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.errores[0]).toBe('3 de 10 filas tienen datos que no se pueden leer.');
  });

  it('avisa de documentos duplicados', () => {
    const resultado = interpretarMatriz('va05.xlsx', [
      ENCABEZADOS_PEDIDOS,
      filaPedido('11009001', '15.06.2026'),
      filaPedido('11009001', '15.06.2026'),
    ]);
    expect(resultado.ok && resultado.advertencias).toEqual(['1 documento aparece más de una vez; se conserva la primera fila.']);
  });

  it('lee un CSV exportado de SAP con fechas dd.mm.aaaa', async () => {
    const csv = [ENCABEZADOS_PEDIDOS.join(';'), filaPedido('11009001', '04.06.2026').join(';')].join('\n');
    const resultado = await leerArchivo(new File([csv], 'va05.csv'));
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect((resultado.filas[0] as Pedido).fechaPrometida).toEqual(new Date(Date.UTC(2026, 5, 4)));
  });
});

describe('codificación de CSV', () => {
  it('lee un CSV en Windows-1252 con acentos y pulgadas', async () => {
    const texto = ['Material;Texto breve;Almacén;Cantidad contada', '300101;CASING 9-5/8" L80;PT01;12,5'].join('\r\n');
    const bytes = Uint8Array.from([...texto].map((c) => c.charCodeAt(0))); // latin-1 ⊂ windows-1252
    const resultado = await leerArchivo(new File([bytes], 'conteo.csv'));
    expect(resultado.ok && resultado.tipo).toBe('conteoFisico');
  });
});
