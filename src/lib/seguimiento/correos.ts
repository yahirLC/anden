import type { Entrega, OrdenCompra, Pedido } from '@/lib/datos/tipos';
import { diasEntre, sumarDiasHabiles } from '@/lib/fechas';
import { formatearFecha, formatearToneladas } from '@/lib/formato';
import type { PedidoEvaluado } from '@/lib/riesgo/evaluar';

/**
 * Borradores de correo de seguimiento con los datos del caso. Son plantillas
 * para editar antes de enviar: dicen qué pasó, qué impacto tiene y qué se
 * pide, con una fecha límite de respuesta.
 */

export type Destinatario = 'cliente' | 'proveedor' | 'transportista';

export interface Borrador {
  destinatario: Destinatario;
  /** Nombre de la empresa a la que va dirigido. */
  para: string;
  asunto: string;
  cuerpo: string;
}

const FIRMA = '\n\nSaludos,\n[Nombre]\nOperaciones Comerciales y Logística';

const toneladas = (t: number) => `${formatearToneladas(t)} t`;
const descripcionPedido = (p: Pedido) => `${p.descripcion}, ${toneladas(p.toneladasPedidas)}`;

/** Todos los borradores que aplican a un pedido: cliente siempre; proveedor y transportista si hay caso. */
export function borradoresDePedido(evaluado: PedidoEvaluado, corte: Date): Borrador[] {
  const borradores = [borradorCliente(evaluado, corte)];
  const ocPendiente = [...evaluado.ordenesMateriaPrima]
    .filter((oc) => oc.porEntregar > 0)
    .sort((a, b) => a.fechaPactada.getTime() - b.fechaPactada.getTime())[0];
  if (ocPendiente) borradores.push(borradorProveedor(ocPendiente, evaluado.pedido, corte));
  if (evaluado.entrega && evaluado.entrega.fechaRealEntrega === null) borradores.push(borradorTransportista(evaluado.entrega, evaluado.pedido, corte));
  return borradores;
}

/**
 * Al cliente se le informa el estado y un compromiso de fecha; nunca se
 * mencionan proveedores ni transportistas por nombre.
 */
export function borradorCliente({ pedido, semaforo, holguraDias, motivos }: PedidoEvaluado, corte: Date): Borrador {
  const confirmarA = formatearFecha(sumarDiasHabiles(corte, 2));
  const reglas = new Set(motivos.map((m) => m.regla));
  const origen = reglas.has('ocMateriaPrimaVencida') || reglas.has('ocConProveedorIncumplido')
    ? 'un retraso en la llegada de materia prima'
    : reglas.has('transportistaBajoCumplimiento') && pedido.estatus === 'En tránsito'
      ? 'un retraso en el transporte'
      : 'un ajuste en el programa de embarque';

  const situacion = {
    retrasado: `Les informamos que el pedido presenta un retraso de ${Math.abs(holguraDias)} días respecto a la fecha comprometida, debido a ${origen}. Estamos dando prioridad a su embarque y les confirmaremos la nueva fecha de entrega a más tardar el ${confirmarA}.`,
    'en-riesgo': `Detectamos ${origen} que podría afectar la fecha comprometida. Por ahora la fecha se mantiene; les confirmaremos a más tardar el ${confirmarA} si es necesario algún ajuste.`,
    'en-tiempo': 'El pedido avanza conforme a lo programado y la fecha comprometida se mantiene.',
  }[semaforo];

  return {
    destinatario: 'cliente',
    para: pedido.cliente,
    asunto: semaforo === 'en-tiempo'
      ? `Pedido ${pedido.documentoVentas}: estatus de entrega`
      : `Pedido ${pedido.documentoVentas}: ${semaforo === 'retrasado' ? 'retraso' : 'posible ajuste'} en la fecha de entrega`,
    cuerpo:
      `Estimado equipo de ${pedido.cliente}:\n\n` +
      `Les escribimos sobre su pedido ${pedido.documentoVentas} (${descripcionPedido(pedido)}), con fecha de entrega comprometida el ${formatearFecha(pedido.fechaPrometida)}.\n\n` +
      situacion +
      (semaforo !== 'en-tiempo' ? '\n\nQuedamos atentos a cualquier comentario sobre prioridades de su operación.' : '') +
      FIRMA,
  };
}

/** Al proveedor: la OC, lo pendiente, el atraso y el impacto, y qué se le pide confirmar. */
export function borradorProveedor(oc: OrdenCompra, pedido: Pedido | null, corte: Date): Borrador {
  const atraso = diasEntre(oc.fechaPactada, corte);
  const vencida = atraso > 0;
  const pendiente = oc.unidad === 'TO' ? toneladas(oc.porEntregar) : `${oc.porEntregar} ${oc.unidad ?? ''}`.trim();
  const responderA = formatearFecha(sumarDiasHabiles(corte, 1));

  return {
    destinatario: 'proveedor',
    para: oc.proveedor,
    asunto: vencida
      ? `OC ${oc.documentoCompras} vencida desde el ${formatearFecha(oc.fechaPactada)}: confirmar fecha de entrega`
      : `OC ${oc.documentoCompras}: confirmar entrega del ${formatearFecha(oc.fechaPactada)}`,
    cuerpo:
      `Estimado equipo de ${oc.proveedor}:\n\n` +
      `Damos seguimiento a la OC ${oc.documentoCompras}:\n` +
      `- Material: ${oc.material} ${oc.textoBreve}\n` +
      `- Pendiente por entregar: ${pendiente}\n` +
      `- Fecha pactada: ${formatearFecha(oc.fechaPactada)}${vencida ? ` (${atraso} días de atraso)` : ''}\n\n` +
      (pedido
        ? `Este material respalda un pedido de cliente con entrega comprometida el ${formatearFecha(pedido.fechaPrometida)}, por lo que su atraso pone en riesgo esa fecha.\n\n`
        : '') +
      `Les pedimos confirmar a más tardar el ${responderA}:\n` +
      `1. Fecha real de embarque del saldo pendiente.\n` +
      `2. Si pueden adelantar una entrega parcial.\n` +
      `3. Número de guía o unidad asignada en cuanto lo tengan.` +
      FIRMA,
  };
}

/** Al transportista: según si ya salió o no, se pide ETA o confirmar la unidad. */
export function borradorTransportista(entrega: Entrega, pedido: Pedido, corte: Date): Borrador {
  const enTransito = entrega.fechaRealEmbarque !== null;
  const responderA = formatearFecha(sumarDiasHabiles(corte, 1));
  const datos =
    `- Entrega: ${entrega.entrega} (pedido ${pedido.documentoVentas})\n` +
    `- Destino: ${entrega.destino ?? pedido.cliente}\n` +
    `- Carga: ${toneladas(entrega.toneladas)} de ${pedido.descripcion}\n`;

  if (enTransito) {
    const entregaPlan = formatearFecha(entrega.fechaPlanEntrega);
    return {
      destinatario: 'transportista',
      para: entrega.transportista,
      asunto: `Entrega ${entrega.entrega}: solicitud de ETA y ubicación`,
      cuerpo:
        `Estimado equipo de ${entrega.transportista}:\n\n` +
        `Damos seguimiento al embarque que salió el ${formatearFecha(entrega.fechaRealEmbarque!)}:\n` + datos +
        `- Entrega planeada: ${entregaPlan}\n\n` +
        `Les pedimos, a más tardar el ${responderA}, la ubicación actual de la unidad y la hora estimada de llegada. ` +
        `Si hay algún incidente en ruta, avísennos de inmediato para informar al cliente.` +
        FIRMA,
    };
  }
  return {
    destinatario: 'transportista',
    para: entrega.transportista,
    asunto: `Entrega ${entrega.entrega}: confirmar unidad para carga del ${formatearFecha(entrega.fechaPlanEmbarque)}`,
    cuerpo:
      `Estimado equipo de ${entrega.transportista}:\n\n` +
      `Tenemos programada la siguiente carga:\n` + datos +
      `- Carga planeada: ${formatearFecha(entrega.fechaPlanEmbarque)}\n` +
      `- Entrega en destino: ${formatearFecha(entrega.fechaPlanEntrega)}\n\n` +
      `Les pedimos confirmar a más tardar el ${responderA} la unidad, el operador asignado y la hora de cita en planta.` +
      FIRMA,
  };
}

/** Texto listo para pegar en cualquier cliente de correo. */
export function textoParaCopiar(borrador: Borrador): string {
  return `Asunto: ${borrador.asunto}\n\n${borrador.cuerpo}`;
}

