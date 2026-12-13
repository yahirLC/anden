import { Aleatorio } from './aleatorio';
import {
  ASIGNACION_TRANSPORTE, BOBINAS, CLIENTES, DIAS_TRANSITO, INSUMOS, MEZCLA_POR_SEGMENTO, PRODUCTOS, PROVEEDORES,
  regionDe,
  type Almacen, type CausaRetraso, type Cliente, type Insumo, type ProductoTerminado, type Proveedor, type Transportista,
} from './catalogos';
import { aDiaHabil, diasEntre, fecha, sumarDias } from './fechas';

/** Fecha de corte de las exportaciones: "hoy" para la torre de control. */
export const FECHA_CORTE = fecha(2026, 12, 11);

// ── Tipos de salida ─────────────────────────────────────────────────────────

export type EstatusPedido = 'Concluido' | 'Entregado parcial' | 'En tránsito' | 'En proceso' | 'Abierto';
export type EstatusEntrega = 'Entregada' | 'En tránsito' | 'Planificada';

export interface Pedido {
  documentoVentas: string;
  fechaDocumento: Date;
  cliente: Cliente;
  producto: ProductoTerminado;
  toneladasPedidas: number;
  toneladasEntregadas: number;
  fechaSolicitada: Date;
  fechaPrometida: Date;
  fechaEntregaReal: Date | null;
  estatus: EstatusPedido;
  /** Solo se registra en pedidos ya entregados tarde. */
  causaRetraso: CausaRetraso | null;
}

export interface Entrega {
  entrega: string;
  pedido: Pedido;
  transportista: Transportista;
  toneladas: number;
  fechaPlanEmbarque: Date;
  fechaRealEmbarque: Date | null;
  fechaPlanEntrega: Date;
  fechaRealEntrega: Date | null;
  estatus: EstatusEntrega;
}

export interface OrdenCompra {
  documentoCompras: string;
  fechaDocumento: Date;
  proveedor: Proveedor;
  material: string;
  textoBreve: string;
  grupoArticulos: 'Materia prima' | 'Insumos';
  unidad: string;
  cantidadPedida: number;
  cantidadRecibida: number;
  precioNeto: number;
  fechaPactada: Date;
  fechaUltimaRecepcion: Date | null;
  /** "E" = imputada a un pedido de venta, como en SAP. */
  imputacion: 'E' | '';
  pedidoVenta: Pedido | null;
}

export interface RenglonInventario {
  material: string;
  textoBreve: string;
  almacen: Almacen;
  unidad: string;
  precioUnitario: number;
  /** null = el material no aparece en esa fuente. */
  cantidadSistema: number | null;
  cantidadFisica: number | null;
}

// ── Pedidos y entregas ──────────────────────────────────────────────────────

/**
 * Plan interno de cada pedido: lo que "realmente" pasa o pasará. Los pedidos
 * abiertos guardan aquí su desenlace futuro, que no se exporta, pero se usa
 * para sembrar señales tempranas (OC vencida, transportista con mal historial).
 */
interface PlanPedido {
  pedido: Pedido;
  transportista: Transportista;
  fechaPlanEmbarque: Date;
  fechaRealEmbarque: Date;
  fechaPlanEntrega: Date;
  fechaRealEntrega: Date;
  causaReal: CausaRetraso | null;
  diasRetrasoPlanta: number;
  /** El retraso viene de la crisis actual de bobina (ver VENTANA_CRISIS_DIAS). */
  porCrisis: boolean;
}

const DIAS_RETRASO_POR_CAUSA: Record<Exclude<CausaRetraso, 'Transportista'>, [number, number]> = {
  'Falta de materia prima': [4, 15],
  'Capacidad de planta': [2, 9],
  'Documentación': [1, 5],
  'Calidad': [3, 10],
  'Cambio del cliente': [5, 18],
};

const CAUSAS_DE_PLANTA: { valor: Exclude<CausaRetraso, 'Transportista'>; peso: number }[] = [
  { valor: 'Falta de materia prima', peso: 55 },
  { valor: 'Capacidad de planta', peso: 22 },
  { valor: 'Documentación', peso: 10 },
  { valor: 'Calidad', peso: 9 },
  { valor: 'Cambio del cliente', peso: 9 },
];

/** En agosto, Laminados Cerro Prieto deja de surtir bobina: la causa dominante es materia prima. */
const CAUSAS_DE_PLANTA_AGOSTO: typeof CAUSAS_DE_PLANTA = [
  { valor: 'Falta de materia prima', peso: 80 },
  { valor: 'Capacidad de planta', peso: 12 },
  { valor: 'Calidad', peso: 8 },
];

/**
 * Crisis actual: alrededor del corte Cerro Prieto vuelve a fallar con bobina.
 * Algunos pedidos prometidos para principios de diciembre siguen sin salir
 * (retrasados) y los próximos dependen de OCs vencidas (en riesgo).
 * Usa una semilla aparte para no alterar el resto de los datos.
 */
const VENTANA_CRISIS_DIAS: [number, number] = [-12, 20];
const PROBABILIDAD_FALLA_CRISIS = 0.16;
const DIAS_RETRASO_CRISIS: [number, number] = [8, 18];
const SEMILLA_CRISIS = 1211;

const PROBABILIDAD_FALLA_PLANTA = 0.045;
const PROBABILIDAD_FALLA_PLANTA_AGOSTO = 0.2;
/** Exportaciones a Sudamérica: certificados de origen y pedimentos frenan embarques. */
const PROBABILIDAD_FALLA_DOCUMENTACION_EXPORTACION = 0.05;

export function generarPedidosYEntregas(azar: Aleatorio, cantidad: number) {
  const inicioPromesas = fecha(2026, 6, 1);
  const finPromesas = fecha(2027, 1, 29);
  const rangoDias = diasEntre(inicioPromesas, finPromesas);
  const pesosClientes = CLIENTES.map((c) => ({ valor: c, peso: c.volumen }));

  const planes: PlanPedido[] = [];
  const azarCrisis = new Aleatorio(SEMILLA_CRISIS);

  for (let i = 0; i < cantidad; i++) {
    const cliente = azar.elegirPonderado(pesosClientes);
    const tipo = azar.elegirPonderado(MEZCLA_POR_SEGMENTO[cliente.segmento]);
    const producto = azar.elegir(PRODUCTOS.filter((p) => p.tipo === tipo));
    const toneladasPedidas = azar.decimal(...producto.toneladasPorPedido, 1);

    const fechaPrometida = aDiaHabil(sumarDias(inicioPromesas, azar.entero(0, rangoDias)));
    const fechaSolicitada = azar.probabilidad(0.7) ? fechaPrometida : aDiaHabil(sumarDias(fechaPrometida, -azar.entero(3, 14)));
    const fechaDocumento = aDiaHabil(sumarDias(fechaSolicitada, -azar.entero(30, 75)));

    const region = regionDe(cliente.pais);
    const transportista = azar.elegirPonderado(ASIGNACION_TRANSPORTE[region]);
    const diasTransito = azar.entero(...DIAS_TRANSITO[region]);
    const fechaPlanEntrega = fechaPrometida;
    const fechaPlanEmbarque = sumarDias(fechaPlanEntrega, -diasTransito);

    // Desenlace en planta
    const esAgosto = fechaPrometida.getUTCMonth() === 7;
    const fallaPlanta = azar.probabilidad(esAgosto ? PROBABILIDAD_FALLA_PLANTA_AGOSTO : PROBABILIDAD_FALLA_PLANTA);
    const fallaDocumentacion = region === 'Sudamérica' && azar.probabilidad(PROBABILIDAD_FALLA_DOCUMENTACION_EXPORTACION);
    let causaPlanta: Exclude<CausaRetraso, 'Transportista'> | null = fallaPlanta
      ? azar.elegirPonderado(esAgosto ? CAUSAS_DE_PLANTA_AGOSTO : CAUSAS_DE_PLANTA)
      : fallaDocumentacion ? 'Documentación' : null;
    let diasRetrasoPlanta = causaPlanta ? azar.entero(...DIAS_RETRASO_POR_CAUSA[causaPlanta]) : 0;
    // Cuando no hay problema, a veces se embarca uno o dos días antes: ese colchón absorbe retrasos menores del transporte.
    const adelantoEmbarque = causaPlanta ? 0 : azar.probabilidad(0.7) ? azar.entero(1, 3) : 0;
    let fechaRealEmbarque = sumarDias(fechaPlanEmbarque, diasRetrasoPlanta - adelantoEmbarque);

    // Desenlace en transporte
    const fallaTransporte = azar.probabilidad(transportista.probabilidadFalla);
    const diasRetrasoTransporte = fallaTransporte ? azar.entero(...transportista.diasRetraso) : 0;
    let fechaRealEntrega = sumarDias(fechaRealEmbarque, diasTransito + diasRetrasoTransporte);

    let llegaTarde = fechaRealEntrega > fechaPrometida;
    let causaReal: CausaRetraso | null = !llegaTarde ? null : causaPlanta ?? 'Transportista';

    const entregaParcial = azar.probabilidad(causaReal === 'Falta de materia prima' ? 0.3 : 0.025);
    const toneladasEntregadas = entregaParcial
      ? Math.round(toneladasPedidas * azar.decimal(0.82, 0.96, 2) * 10) / 10
      : toneladasPedidas;

    // La crisis se aplica al final y con su propia semilla: así no mueve la secuencia del resto.
    const diasAlCorte = diasEntre(FECHA_CORTE, fechaPrometida);
    const enCrisis = diasAlCorte >= VENTANA_CRISIS_DIAS[0] && diasAlCorte <= VENTANA_CRISIS_DIAS[1];
    const porCrisis = enCrisis && !causaPlanta && azarCrisis.probabilidad(PROBABILIDAD_FALLA_CRISIS);
    if (porCrisis) {
      causaPlanta = 'Falta de materia prima';
      diasRetrasoPlanta = azarCrisis.entero(...DIAS_RETRASO_CRISIS);
      fechaRealEmbarque = sumarDias(fechaPlanEmbarque, diasRetrasoPlanta);
      fechaRealEntrega = sumarDias(fechaRealEmbarque, diasTransito + diasRetrasoTransporte);
      llegaTarde = fechaRealEntrega > fechaPrometida;
      causaReal = llegaTarde ? causaPlanta : null;
    }

    const pedido: Pedido = {
      documentoVentas: '',
      fechaDocumento, cliente, producto, toneladasPedidas,
      toneladasEntregadas: 0,
      fechaSolicitada, fechaPrometida,
      fechaEntregaReal: null,
      estatus: 'Abierto',
      causaRetraso: null,
    };

    // Lo que se ve al corte
    if (fechaRealEntrega <= FECHA_CORTE) {
      pedido.fechaEntregaReal = fechaRealEntrega;
      pedido.toneladasEntregadas = toneladasEntregadas;
      pedido.estatus = entregaParcial ? 'Entregado parcial' : 'Concluido';
      pedido.causaRetraso = causaReal;
    } else if (fechaRealEmbarque <= FECHA_CORTE) {
      pedido.estatus = 'En tránsito';
    } else if (diasEntre(FECHA_CORTE, fechaPlanEmbarque) <= 30) {
      pedido.estatus = 'En proceso';
    }

    planes.push({
      pedido, transportista, fechaPlanEmbarque, fechaRealEmbarque, fechaPlanEntrega, fechaRealEntrega,
      causaReal, diasRetrasoPlanta, porCrisis,
    });
  }

  numerarPorFecha(planes.map((p) => p.pedido), (p) => p.fechaDocumento, 11001001, (p, n) => (p.documentoVentas = n));

  const entregas: Entrega[] = planes
    .filter((plan) => plan.pedido.estatus !== 'Abierto')
    .map((plan) => {
      const { pedido } = plan;
      const embarcado = pedido.estatus !== 'En proceso';
      const entregado = pedido.fechaEntregaReal !== null;
      return {
        entrega: '',
        pedido,
        transportista: plan.transportista,
        toneladas: entregado ? pedido.toneladasEntregadas : pedido.toneladasPedidas,
        fechaPlanEmbarque: plan.fechaPlanEmbarque,
        fechaRealEmbarque: embarcado ? plan.fechaRealEmbarque : null,
        fechaPlanEntrega: plan.fechaPlanEntrega,
        fechaRealEntrega: entregado ? plan.fechaRealEntrega : null,
        estatus: entregado ? 'Entregada' : embarcado ? 'En tránsito' : 'Planificada',
      } satisfies Entrega;
    });
  numerarPorFecha(entregas, (e) => e.fechaPlanEmbarque, 80041001, (e, n) => (e.entrega = n));

  return { planes, pedidos: planes.map((p) => p.pedido), entregas };
}

// ── Órdenes de compra ───────────────────────────────────────────────────────

/**
 * OCs de bobina imputadas a pedidos de venta (como la imputación "E" de SAP)
 * más OCs de insumos para almacén. Los retrasos de materia prima en los pedidos
 * se explican con recepciones tardías de estas OCs.
 */
export function generarOrdenesCompra(azar: Aleatorio, planes: readonly PlanPedido[], cantidadInsumos: number): OrdenCompra[] {
  const ordenes: OrdenCompra[] = [];

  // Las OCs de la crisis actual sortean con su propia semilla para no mover el resto.
  const azarCrisis = new Aleatorio(SEMILLA_CRISIS + 1);

  for (const plan of planes) {
    const faltaMateriaPrima = plan.causaReal === 'Falta de materia prima' && !plan.porCrisis;
    const pedidoAbierto = plan.pedido.fechaEntregaReal === null;
    const ligarOcNormal = faltaMateriaPrima || (pedidoAbierto && azar.probabilidad(0.75)) || azar.probabilidad(0.12);
    if (!ligarOcNormal && !plan.porCrisis) continue;
    const sorteo = ligarOcNormal ? azar : azarCrisis;

    // Cerro Prieto surte casi todas las OCs con problema y la mitad de las abiertas: ahí está el riesgo actual.
    const pesoCerroPrieto = faltaMateriaPrima ? 85 : pedidoAbierto ? 55 : 40;
    let proveedor = sorteo.elegirPonderado<Proveedor>([
      { valor: PROVEEDORES.cerroPrieto, peso: pesoCerroPrieto },
      { valor: PROVEEDORES.planosNorte, peso: 100 - pesoCerroPrieto },
    ]);
    const bobina = sorteo.elegir(BOBINAS.filter((b) => b.familiaAcero === plan.pedido.producto.familiaAcero));

    // La bobina debe llegar entre 2 y 4 semanas antes del embarque para alcanzar a producirse.
    const fechaPactada = aDiaHabil(sumarDias(plan.fechaPlanEmbarque, -sorteo.entero(15, 30)));
    const diasDesfase = faltaMateriaPrima
      ? plan.diasRetrasoPlanta + sorteo.entero(0, 2)
      : desfaseProveedor(sorteo, proveedor, 5);
    let fechaRecepcion = sumarDias(fechaPactada, diasDesfase);
    // Señal temprana: bobina de Cerro Prieto que ya debió llegar para pedidos que aún no se embarcan.
    const sinEmbarcar = plan.pedido.estatus === 'En proceso' || plan.pedido.estatus === 'Abierto';
    if (sinEmbarcar && proveedor === PROVEEDORES.cerroPrieto && fechaPactada < FECHA_CORTE && sorteo.probabilidad(0.85)) {
      fechaRecepcion = sumarDias(FECHA_CORTE, sorteo.entero(1, 10));
    }
    // Crisis actual: la bobina de Cerro Prieto llega tan tarde como el embarque del pedido.
    if (plan.porCrisis) {
      proveedor = PROVEEDORES.cerroPrieto;
      fechaRecepcion = sumarDias(fechaPactada, plan.diasRetrasoPlanta + azarCrisis.entero(0, 2));
    }
    const cantidadPedida = Math.round(plan.pedido.toneladasPedidas * 1.06 * 10) / 10;
    const recibida = fechaRecepcion <= FECHA_CORTE;

    ordenes.push({
      documentoCompras: '',
      fechaDocumento: aDiaHabil(sumarDias(fechaPactada, -azar.entero(25, 40))),
      proveedor,
      material: bobina.material,
      textoBreve: bobina.descripcion,
      grupoArticulos: 'Materia prima',
      unidad: 'TO',
      cantidadPedida,
      cantidadRecibida: recibida ? cantidadPedida : 0,
      precioNeto: bobina.precioUsdTonelada,
      fechaPactada,
      fechaUltimaRecepcion: recibida ? fechaRecepcion : null,
      imputacion: 'E',
      pedidoVenta: plan.pedido,
    });
  }

  const inicio = fecha(2026, 5, 4);
  const rango = diasEntre(inicio, fecha(2026, 12, 4));
  for (let i = 0; i < cantidadInsumos; i++) {
    const proveedor = azar.elegirPonderado(PESO_PROVEEDORES_INSUMOS);
    const insumo: Insumo = azar.elegir(INSUMOS.filter((m) => m.proveedor === proveedor));
    const fechaDocumento = aDiaHabil(sumarDias(inicio, azar.entero(0, rango)));
    const fechaPactada = aDiaHabil(sumarDias(fechaDocumento, azar.entero(10, 30)));
    const fechaRecepcion = sumarDias(fechaPactada, desfaseProveedor(azar, insumo.proveedor));
    const cantidadPedida = redondearCantidad(azar.entero(...insumo.cantidadPorOc), insumo.unidad);

    let cantidadRecibida = 0;
    let fechaUltimaRecepcion: Date | null = null;
    if (fechaRecepcion <= FECHA_CORTE) {
      fechaUltimaRecepcion = fechaRecepcion;
      // Algunas OCs se surten incompletas y quedan con saldo pendiente.
      cantidadRecibida = azar.probabilidad(0.05)
        ? redondearCantidad(cantidadPedida * azar.decimal(0.85, 0.97, 2), insumo.unidad)
        : cantidadPedida;
    }

    ordenes.push({
      documentoCompras: '',
      fechaDocumento,
      proveedor: insumo.proveedor,
      material: insumo.material,
      textoBreve: insumo.descripcion,
      grupoArticulos: 'Insumos',
      unidad: insumo.unidad,
      cantidadPedida,
      cantidadRecibida,
      precioNeto: insumo.precioUnitarioUsd,
      fechaPactada,
      fechaUltimaRecepcion,
      imputacion: '',
      pedidoVenta: null,
    });
  }

  numerarPorFecha(ordenes, (o) => o.fechaDocumento, 4500012001, (o, n) => (o.documentoCompras = n));
  return ordenes;
}

/** Frecuencia de compra por proveedor de insumos (no por material, para que todos tengan historial). */
const PESO_PROVEEDORES_INSUMOS: { valor: Proveedor; peso: number }[] = [
  { valor: PROVEEDORES.coples, peso: 22 },
  { valor: PROVEEDORES.protectores, peso: 20 },
  { valor: PROVEEDORES.soldadura, peso: 15 },
  { valor: PROVEEDORES.refacciones, peso: 15 },
  { valor: PROVEEDORES.recubrimientos, peso: 14 },
  { valor: PROVEEDORES.empaque, peso: 14 },
];

/** Días de desfase de una recepción: positivo = tarde, negativo = antes de lo pactado. */
function desfaseProveedor(azar: Aleatorio, proveedor: Proveedor, maximoRetraso = Infinity): number {
  if (azar.probabilidad(proveedor.probabilidadRetraso)) {
    return Math.min(azar.entero(...proveedor.diasRetraso), maximoRetraso);
  }
  return -azar.entero(0, 2);
}

function redondearCantidad(cantidad: number, unidad: string): number {
  return unidad === 'TO' ? Math.round(cantidad * 10) / 10 : Math.round(cantidad);
}

// ── Inventario sistema vs físico ────────────────────────────────────────────

interface PerfilConteo {
  /** Probabilidad de diferencia pequeña (0.3%–2%) y grande (5%–22%). */
  diferenciaPequena: number;
  diferenciaGrande: number;
  fechaConteo: Date;
}

/** El patio exterior concentra las diferencias grandes: tubería a la intemperie, atados mal identificados. */
export const PERFIL_CONTEO: Record<Almacen, PerfilConteo> = {
  PT01: { diferenciaPequena: 0.04, diferenciaGrande: 0.01, fechaConteo: fecha(2026, 12, 8) },
  PT02: { diferenciaPequena: 0.16, diferenciaGrande: 0.2, fechaConteo: fecha(2026, 12, 9) },
  MP01: { diferenciaPequena: 0.07, diferenciaGrande: 0.02, fechaConteo: fecha(2026, 12, 8) },
  IN01: { diferenciaPequena: 0.06, diferenciaGrande: 0.035, fechaConteo: fecha(2026, 12, 9) },
};

export function generarInventario(azar: Aleatorio): RenglonInventario[] {
  const renglones: RenglonInventario[] = [];
  const agregar = (material: string, textoBreve: string, almacen: Almacen, unidad: string, precioUnitario: number, cantidad: number) =>
    renglones.push({ material, textoBreve, almacen, unidad, precioUnitario, cantidadSistema: cantidad, cantidadFisica: null });

  for (const producto of PRODUCTOS) {
    if (azar.probabilidad(0.96)) {
      agregar(producto.material, producto.descripcion, 'PT01', 'TO', producto.precioUsdTonelada, azar.decimal(5, 420, 1));
    }
  }
  for (const producto of azar.muestra(PRODUCTOS, 50)) {
    agregar(producto.material, producto.descripcion, 'PT02', 'TO', producto.precioUsdTonelada, azar.decimal(8, 260, 1));
  }
  for (const bobina of BOBINAS) {
    agregar(bobina.material, bobina.descripcion, 'MP01', 'TO', bobina.precioUsdTonelada, azar.decimal(20, 900, 1));
  }
  for (const insumo of INSUMOS) {
    const [min, max] = insumo.cantidadPorOc;
    agregar(insumo.material, insumo.descripcion, 'IN01', insumo.unidad, insumo.precioUnitarioUsd, azar.entero(Math.round(min * 0.3), max * 2));
  }

  for (const renglon of renglones) {
    const perfil = PERFIL_CONTEO[renglon.almacen];
    const sistema = renglon.cantidadSistema!;
    const tipoDiferencia = azar.elegirPonderado([
      { valor: 'grande', peso: perfil.diferenciaGrande },
      { valor: 'pequena', peso: perfil.diferenciaPequena },
      { valor: 'ninguna', peso: 1 - perfil.diferenciaGrande - perfil.diferenciaPequena },
    ] as const);

    if (tipoDiferencia === 'ninguna') {
      renglon.cantidadFisica = sistema;
      continue;
    }
    const magnitud = tipoDiferencia === 'grande' ? azar.decimal(0.05, 0.22, 3) : azar.decimal(0.003, 0.02, 3);
    // Los faltantes son más comunes que los sobrantes.
    const signo = azar.probabilidad(0.7) ? -1 : 1;
    let fisica = redondearCantidad(sistema * (1 + signo * magnitud), renglon.unidad);
    if (fisica === sistema) fisica = redondearCantidad(sistema + signo * (renglon.unidad === 'TO' ? 0.1 : 1), renglon.unidad);
    renglon.cantidadFisica = Math.max(0, fisica);
  }

  // Casos de borde que la conciliación debe mostrar: material contado que no existe en sistema y material sin conteo.
  const sinRegistro = PRODUCTOS.filter((p) => !renglones.some((r) => r.material === p.material && r.almacen === 'PT02')).slice(0, 2);
  for (const producto of sinRegistro) {
    renglones.push({
      material: producto.material, textoBreve: producto.descripcion, almacen: 'PT02', unidad: 'TO',
      precioUnitario: producto.precioUsdTonelada, cantidadSistema: null, cantidadFisica: azar.decimal(6, 30, 1),
    });
  }
  const sinConteo = renglones.find((r) => r.almacen === 'IN01' && r.textoBreve.startsWith('BALERO'));
  if (sinConteo) sinConteo.cantidadFisica = null;

  return renglones;
}

// ── Utilidades ──────────────────────────────────────────────────────────────

/** Asigna folios consecutivos en orden cronológico, como los numera SAP. */
function numerarPorFecha<T>(elementos: T[], fechaDe: (e: T) => Date, folioInicial: number, asignar: (e: T, folio: string) => void) {
  [...elementos]
    .sort((a, b) => fechaDe(a).getTime() - fechaDe(b).getTime())
    .forEach((e, i) => asignar(e, String(folioInicial + i)));
}
