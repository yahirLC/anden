/**
 * Catálogos maestros ficticios. Ningún nombre corresponde a una empresa real.
 * Los perfiles de desempeño (probabilidad y días de retraso) son los que
 * siembran los hallazgos que la app debe detectar.
 */

export type Pais = 'MX' | 'US' | 'CO' | 'AR' | 'CL';
export type Region = 'Nacional' | 'Norteamérica' | 'Sudamérica';
export type Segmento = 'Petrolera' | 'Constructora' | 'Midstream';
export type TipoProducto = 'Casing' | 'Tubing' | 'Line pipe';

export const CENTRO = '1000';

export const CAUSAS_RETRASO = [
  'Falta de materia prima',
  'Capacidad de planta',
  'Transportista',
  'Documentación',
  'Calidad',
  'Cambio del cliente',
] as const;
export type CausaRetraso = (typeof CAUSAS_RETRASO)[number];

export const ALMACENES = {
  PT01: 'Nave de producto terminado',
  PT02: 'Patio exterior',
  MP01: 'Materia prima',
  IN01: 'Insumos y refacciones',
} as const;
export type Almacen = keyof typeof ALMACENES;

export function regionDe(pais: Pais): Region {
  if (pais === 'MX') return 'Nacional';
  if (pais === 'US') return 'Norteamérica';
  return 'Sudamérica';
}

// ── Clientes ────────────────────────────────────────────────────────────────

export interface Cliente {
  codigo: string;
  nombre: string;
  pais: Pais;
  ciudad: string;
  segmento: Segmento;
  /** Peso relativo en el volumen de pedidos. */
  volumen: number;
}

export const CLIENTES: readonly Cliente[] = [
  { codigo: '100201', nombre: 'Petrolera Golfo Norte', pais: 'MX', ciudad: 'Villahermosa', segmento: 'Petrolera', volumen: 14 },
  { codigo: '100202', nombre: 'Perforaciones Cuenca Burgos', pais: 'MX', ciudad: 'Reynosa', segmento: 'Petrolera', volumen: 10 },
  { codigo: '100203', nombre: 'Constructora Sierra Alta', pais: 'MX', ciudad: 'Monterrey', segmento: 'Constructora', volumen: 8 },
  { codigo: '100204', nombre: 'Ductos del Altiplano', pais: 'MX', ciudad: 'San Luis Potosí', segmento: 'Midstream', volumen: 9 },
  { codigo: '100205', nombre: 'Mesa Roja Energy', pais: 'US', ciudad: 'Midland, TX', segmento: 'Petrolera', volumen: 12 },
  { codigo: '100206', nombre: 'Llano Seco Operating', pais: 'US', ciudad: 'Hobbs, NM', segmento: 'Petrolera', volumen: 7 },
  { codigo: '100207', nombre: 'Bayou Midstream Partners', pais: 'US', ciudad: 'Lake Charles, LA', segmento: 'Midstream', volumen: 8 },
  { codigo: '100208', nombre: 'Red Caliche Pipeline', pais: 'US', ciudad: 'Corpus Christi, TX', segmento: 'Midstream', volumen: 6 },
  { codigo: '100209', nombre: 'Energía Andina S.A.', pais: 'CO', ciudad: 'Barrancabermeja', segmento: 'Petrolera', volumen: 7 },
  { codigo: '100210', nombre: 'Hidrocarburos Cuyo S.A.', pais: 'AR', ciudad: 'Mendoza', segmento: 'Petrolera', volumen: 5 },
  { codigo: '100211', nombre: 'Patagonia Upstream S.A.', pais: 'AR', ciudad: 'Neuquén', segmento: 'Petrolera', volumen: 8 },
  { codigo: '100212', nombre: 'Constructora Pacífico Austral', pais: 'CL', ciudad: 'Antofagasta', segmento: 'Constructora', volumen: 4 },
];

/** Mezcla de producto según el giro del cliente. */
export const MEZCLA_POR_SEGMENTO: Record<Segmento, { valor: TipoProducto; peso: number }[]> = {
  Petrolera: [
    { valor: 'Casing', peso: 62 },
    { valor: 'Tubing', peso: 30 },
    { valor: 'Line pipe', peso: 8 },
  ],
  Midstream: [
    { valor: 'Line pipe', peso: 88 },
    { valor: 'Casing', peso: 12 },
  ],
  Constructora: [
    { valor: 'Line pipe', peso: 75 },
    { valor: 'Casing', peso: 25 },
  ],
};

// ── Proveedores ─────────────────────────────────────────────────────────────

export interface Proveedor {
  codigo: string;
  nombre: string;
  suministra: string;
  /** Probabilidad de entregar tarde una OC. */
  probabilidadRetraso: number;
  /** Rango de días de retraso cuando se atrasa. */
  diasRetraso: [number, number];
}

export const PROVEEDORES = {
  cerroPrieto: { codigo: '200101', nombre: 'Laminados Cerro Prieto', suministra: 'Bobina laminada en caliente', probabilidadRetraso: 0.52, diasRetraso: [4, 16] },
  planosNorte: { codigo: '200102', nombre: 'Aceros Planos del Norte', suministra: 'Bobina laminada en caliente', probabilidadRetraso: 0.08, diasRetraso: [1, 3] },
  coples: { codigo: '200103', nombre: 'Coples y Roscas Industriales', suministra: 'Coples', probabilidadRetraso: 0.14, diasRetraso: [1, 5] },
  protectores: { codigo: '200104', nombre: 'Protectores Técnicos del Golfo', suministra: 'Protectores de rosca', probabilidadRetraso: 0.1, diasRetraso: [1, 4] },
  recubrimientos: { codigo: '200105', nombre: 'Recubrimientos Anticorrosivos del Centro', suministra: 'Barniz y recubrimientos', probabilidadRetraso: 0.12, diasRetraso: [1, 4] },
  soldadura: { codigo: '200106', nombre: 'Fundentes y Alambres del Centro', suministra: 'Consumibles de soldadura', probabilidadRetraso: 0.22, diasRetraso: [2, 10] },
  empaque: { codigo: '200107', nombre: 'Flejes y Empaques Industriales', suministra: 'Fleje y empaque', probabilidadRetraso: 0.06, diasRetraso: [1, 2] },
  refacciones: { codigo: '200108', nombre: 'Refacciones Mecánicas Saltillo', suministra: 'Refacciones', probabilidadRetraso: 0.35, diasRetraso: [5, 25] },
} as const satisfies Record<string, Proveedor>;

// ── Transportistas ──────────────────────────────────────────────────────────

export interface Transportista {
  codigo: string;
  nombre: string;
  regiones: readonly Region[];
  /** Probabilidad de que la falla sea del transportista (recolección tardía o tránsito lento). */
  probabilidadFalla: number;
  diasRetraso: [number, number];
}

export const TRANSPORTISTAS = {
  centauro: { codigo: '400301', nombre: 'Fletes Centauro', regiones: ['Nacional', 'Norteamérica'], probabilidadFalla: 0.24, diasRetraso: [1, 3] },
  ruta57: { codigo: '400302', nombre: 'Autotransportes Ruta 57', regiones: ['Nacional'], probabilidadFalla: 0.03, diasRetraso: [1, 2] },
  sierraGorda: { codigo: '400303', nombre: 'Transportes Sierra Gorda', regiones: ['Nacional'], probabilidadFalla: 0.05, diasRetraso: [1, 3] },
  fronteraNorte: { codigo: '400304', nombre: 'Logística Frontera Norte', regiones: ['Norteamérica'], probabilidadFalla: 0.05, diasRetraso: [1, 3] },
  maritima: { codigo: '400305', nombre: 'Carga Marítima del Golfo', regiones: ['Sudamérica'], probabilidadFalla: 0.07, diasRetraso: [1, 4] },
} as const satisfies Record<string, Transportista>;

/** Qué transportista se asigna según destino. Fletes Centauro mueve buena parte del volumen nacional. */
export const ASIGNACION_TRANSPORTE: Record<Region, { valor: Transportista; peso: number }[]> = {
  Nacional: [
    { valor: TRANSPORTISTAS.centauro, peso: 40 },
    { valor: TRANSPORTISTAS.ruta57, peso: 35 },
    { valor: TRANSPORTISTAS.sierraGorda, peso: 25 },
  ],
  Norteamérica: [
    { valor: TRANSPORTISTAS.fronteraNorte, peso: 70 },
    { valor: TRANSPORTISTAS.centauro, peso: 30 },
  ],
  Sudamérica: [{ valor: TRANSPORTISTAS.maritima, peso: 100 }],
};

/** Días de tránsito planeados por región (mínimo, máximo). */
export const DIAS_TRANSITO: Record<Region, [number, number]> = {
  Nacional: [1, 3],
  Norteamérica: [3, 6],
  Sudamérica: [18, 26],
};

// ── Producto terminado ──────────────────────────────────────────────────────

export type FamiliaAcero = 'API 5CT J55' | 'API 5CT L80' | 'API 5CT P110' | 'API 5L X52' | 'API 5L X65';

export interface ProductoTerminado {
  material: string;
  descripcion: string;
  tipo: TipoProducto;
  diametro: string;
  grado: string;
  conexion: string;
  familiaAcero: FamiliaAcero;
  precioUsdTonelada: number;
  /** Rango típico de toneladas por pedido. */
  toneladasPorPedido: [number, number];
}

const FAMILIA_POR_GRADO: Record<string, FamiliaAcero> = {
  J55: 'API 5CT J55', K55: 'API 5CT J55', N80: 'API 5CT L80', L80: 'API 5CT L80', P110: 'API 5CT P110',
  X42: 'API 5L X52', X52: 'API 5L X52', X60: 'API 5L X65', X65: 'API 5L X65',
};

const PRECIO_POR_GRADO: Record<string, number> = {
  J55: 1780, K55: 1820, N80: 2050, L80: 2160, P110: 2420, X42: 1560, X52: 1640, X60: 1760, X65: 1840,
};

function construirProductos(): ProductoTerminado[] {
  const productos: Omit<ProductoTerminado, 'material'>[] = [];

  const casing: { diametro: string; grados: string[]; conexiones: string[] }[] = [
    { diametro: '4-1/2"', grados: ['J55', 'N80', 'L80', 'P110'], conexiones: ['LTC', 'BTC'] },
    { diametro: '5-1/2"', grados: ['J55', 'N80', 'L80', 'P110'], conexiones: ['LTC', 'BTC'] },
    { diametro: '7"', grados: ['J55', 'N80', 'L80', 'P110'], conexiones: ['LTC', 'BTC'] },
    { diametro: '9-5/8"', grados: ['J55', 'N80', 'L80', 'P110'], conexiones: ['LTC', 'BTC'] },
    { diametro: '13-3/8"', grados: ['J55', 'K55', 'N80', 'L80'], conexiones: ['STC', 'BTC'] },
    { diametro: '20"', grados: ['J55', 'K55'], conexiones: ['STC', 'BTC'] },
  ];
  for (const { diametro, grados, conexiones } of casing) {
    for (const grado of grados) {
      for (const conexion of conexiones) {
        productos.push({
          descripcion: `CASING ${diametro} ${grado} ${conexion} R3`,
          tipo: 'Casing', diametro, grado, conexion,
          familiaAcero: FAMILIA_POR_GRADO[grado],
          precioUsdTonelada: PRECIO_POR_GRADO[grado] + (conexion === 'BTC' ? 90 : 0),
          toneladasPorPedido: [40, 380],
        });
      }
    }
  }

  for (const diametro of ['2-3/8"', '2-7/8"', '3-1/2"']) {
    for (const grado of ['J55', 'N80', 'L80']) {
      for (const conexion of ['EUE', 'NUE']) {
        productos.push({
          descripcion: `TUBING ${diametro} ${grado} ${conexion} R2`,
          tipo: 'Tubing', diametro, grado, conexion,
          familiaAcero: FAMILIA_POR_GRADO[grado],
          precioUsdTonelada: PRECIO_POR_GRADO[grado] + 140,
          toneladasPorPedido: [20, 150],
        });
      }
    }
  }

  for (const diametro of ['6"', '8"', '12"', '16"', '24"']) {
    for (const grado of ['X42', 'X52', 'X60', 'X65']) {
      for (const especificacion of ['PSL1', 'PSL2']) {
        productos.push({
          descripcion: `LINE PIPE ${diametro} API 5L ${grado} ${especificacion}`,
          tipo: 'Line pipe', diametro, grado, conexion: especificacion,
          familiaAcero: FAMILIA_POR_GRADO[grado],
          precioUsdTonelada: PRECIO_POR_GRADO[grado] + (especificacion === 'PSL2' ? 110 : 0),
          toneladasPorPedido: [60, 520],
        });
      }
    }
  }

  return productos.map((p, i) => ({ ...p, material: String(300101 + i) }));
}

export const PRODUCTOS: readonly ProductoTerminado[] = construirProductos();

// ── Materia prima (bobina) ──────────────────────────────────────────────────

export interface MateriaPrima {
  material: string;
  descripcion: string;
  familiaAcero: FamiliaAcero;
  precioUsdTonelada: number;
}

function construirBobinas(): MateriaPrima[] {
  const familias: { familia: FamiliaAcero; precio: number }[] = [
    { familia: 'API 5CT J55', precio: 790 },
    { familia: 'API 5CT L80', precio: 905 },
    { familia: 'API 5CT P110', precio: 1010 },
    { familia: 'API 5L X52', precio: 760 },
    { familia: 'API 5L X65', precio: 840 },
  ];
  const espesoresMm = ['6.35', '7.92', '9.53', '10.36', '11.99', '12.70', '14.27', '15.88'];
  const bobinas: MateriaPrima[] = [];
  for (const { familia, precio } of familias) {
    espesoresMm.forEach((espesor, i) => {
      bobinas.push({
        material: String(100101 + bobinas.length),
        descripcion: `BOBINA HRC ${espesor} MM ${familia.replace('API ', '')}`,
        familiaAcero: familia,
        precioUsdTonelada: precio + i * 12,
      });
    });
  }
  return bobinas;
}

export const BOBINAS: readonly MateriaPrima[] = construirBobinas();

// ── Insumos y refacciones ───────────────────────────────────────────────────

export interface Insumo {
  material: string;
  descripcion: string;
  unidad: 'PZA' | 'KG' | 'L';
  precioUnitarioUsd: number;
  proveedor: Proveedor;
  /** Rango de cantidad típica en una OC. */
  cantidadPorOc: [number, number];
}

function construirInsumos(): Insumo[] {
  const insumos: Omit<Insumo, 'material'>[] = [];
  const p = PROVEEDORES;

  for (const diametro of ['4-1/2"', '5-1/2"', '7"', '9-5/8"', '13-3/8"', '20"']) {
    for (const conexion of ['STC', 'LTC', 'BTC']) {
      if ((diametro === '13-3/8"' || diametro === '20"') && conexion === 'LTC') continue;
      if (!(diametro === '13-3/8"' || diametro === '20"') && conexion === 'STC') continue;
      insumos.push({ descripcion: `COPLE CSG ${diametro} ${conexion}`, unidad: 'PZA', precioUnitarioUsd: 38 + insumos.length * 4, proveedor: p.coples, cantidadPorOc: [400, 2400] });
    }
  }
  for (const diametro of ['2-3/8"', '2-7/8"', '3-1/2"']) {
    for (const conexion of ['EUE', 'NUE']) {
      insumos.push({ descripcion: `COPLE TBG ${diametro} ${conexion}`, unidad: 'PZA', precioUnitarioUsd: 22, proveedor: p.coples, cantidadPorOc: [800, 3000] });
    }
  }
  for (const diametro of ['2-3/8"', '2-7/8"', '3-1/2"', '4-1/2"', '5-1/2"', '7"', '9-5/8"', '13-3/8"', '20"']) {
    for (const lado of ['PIN', 'CAJA']) {
      insumos.push({ descripcion: `PROTECTOR ROSCA ${lado} ${diametro}`, unidad: 'PZA', precioUnitarioUsd: 4.5, proveedor: p.protectores, cantidadPorOc: [1000, 6000] });
    }
  }
  for (const diametro of ['6"', '8"', '12"', '16"', '24"']) {
    insumos.push({ descripcion: `PROTECTOR BISEL LP ${diametro}`, unidad: 'PZA', precioUnitarioUsd: 3.2, proveedor: p.protectores, cantidadPorOc: [800, 4000] });
  }
  for (const nombre of ['BARNIZ ANTICORROSIVO NEGRO', 'BARNIZ ANTICORROSIVO TRANSP', 'PINTURA ESTARCIDO BLANCA']) {
    insumos.push({ descripcion: nombre, unidad: 'L', precioUnitarioUsd: 6.8, proveedor: p.recubrimientos, cantidadPorOc: [2000, 9000] });
  }
  for (const nombre of ['ALAMBRE SAW EM12K 3.2 MM', 'ALAMBRE SAW EM12K 4.0 MM', 'ALAMBRE SAW EA2 4.0 MM', 'FUNDENTE SAW F7A2', 'FUNDENTE SAW F8A4', 'FUNDENTE AGLOMERADO BASICO']) {
    insumos.push({ descripcion: nombre, unidad: 'KG', precioUnitarioUsd: 2.4, proveedor: p.soldadura, cantidadPorOc: [3000, 15000] });
  }
  for (const nombre of ['FLEJE ACERO 1-1/4"', 'FLEJE ACERO 3/4"', 'SELLO FLEJE 1-1/4"', 'POLIN MADERA 4X4']) {
    insumos.push({ descripcion: nombre, unidad: 'KG', precioUnitarioUsd: 1.6, proveedor: p.empaque, cantidadPorOc: [2000, 10000] });
  }
  for (const nombre of [
    'INSERTO ROSCADO BTC', 'INSERTO ROSCADO LTC', 'INSERTO ROSCADO EUE', 'RODILLO FORMADO ERW', 'RODILLO GUIA ERW',
    'CABEZAL HIDROSTATICA', 'SELLO HIDROSTATICA', 'BOBINA INDUCCION SOLDADURA', 'IMPEDER FERRITA', 'CUCHILLA BISELADORA',
    'BALERO 22320 CA', 'MANGUERA HIDRAULICA 1"',
  ]) {
    insumos.push({ descripcion: nombre, unidad: 'PZA', precioUnitarioUsd: 180, proveedor: p.refacciones, cantidadPorOc: [4, 60] });
  }

  return insumos.map((insumo, i) => ({ ...insumo, material: String(200101 + i) }));
}

export const INSUMOS: readonly Insumo[] = construirInsumos();
