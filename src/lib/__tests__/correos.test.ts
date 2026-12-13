import { describe, expect, it } from 'vitest';
import { sumarDiasHabiles } from '@/lib/fechas';
import { evaluarPedidos } from '@/lib/riesgo/evaluar';
import { borradoresDePedido, borradorProveedor, borradorTransportista } from '@/lib/seguimiento/correos';
import { CORTE, dia, entrega, ordenCompra, pedido } from './fabricas';

describe('sumarDiasHabiles', () => {
  it('salta el fin de semana', () => {
    // 11 dic 2026 es viernes
    expect(sumarDiasHabiles(CORTE, 1)).toEqual(dia(2026, 12, 14));
    expect(sumarDiasHabiles(CORTE, 2)).toEqual(dia(2026, 12, 15));
  });
});

describe('borradores de seguimiento', () => {
  const retrasado = pedido({ documentoVentas: '11001314', fechaPrometida: dia(2026, 11, 30), estatus: 'En proceso' });
  const oc = ordenCompra({
    documentoCompras: '4500012143', proveedor: 'Laminados Cerro Prieto', pedidoVenta: '11001314',
    fechaPactada: dia(2026, 11, 20), cantidadRecibida: 0, porEntregar: 250, unidad: 'TO', fechaUltimaRecepcion: null,
  });
  const [evaluado] = evaluarPedidos({ pedidos: [retrasado], ordenesCompra: [oc], entregas: [], corte: CORTE });

  it('arma cliente y proveedor; al cliente no le nombra al proveedor', () => {
    const borradores = borradoresDePedido(evaluado, CORTE);
    expect(borradores.map((b) => b.destinatario)).toEqual(['cliente', 'proveedor']);
    const [cliente] = borradores;
    expect(cliente.asunto).toContain('retraso');
    expect(cliente.cuerpo).toContain('11 días');
    expect(cliente.cuerpo).toContain('materia prima');
    expect(cliente.cuerpo).not.toContain('Cerro Prieto');
    expect(cliente.cuerpo).toContain('15 dic 2026');
  });

  it('al proveedor le da la OC, el saldo, los días de atraso y el plazo de respuesta', () => {
    const b = borradorProveedor(oc, retrasado, CORTE);
    expect(b.asunto).toBe('OC 4500012143 vencida desde el 20 nov 2026: confirmar fecha de entrega');
    expect(b.cuerpo).toContain('250.0 t');
    expect(b.cuerpo).toContain('21 días de atraso');
    expect(b.cuerpo).toContain('14 dic 2026');
  });

  it('al transportista le pide ETA si ya salió y unidad si no', () => {
    const enTransito = entrega({ fechaRealEmbarque: dia(2026, 12, 8), fechaRealEntrega: null });
    const programada = entrega({ fechaRealEmbarque: null, fechaRealEntrega: null });
    expect(borradorTransportista(enTransito, retrasado, CORTE).asunto).toContain('ETA');
    expect(borradorTransportista(programada, retrasado, CORTE).asunto).toContain('confirmar unidad');
  });
});
