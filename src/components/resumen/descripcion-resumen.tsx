'use client';

import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { formatearEntero, formatearFecha, mesConAnio, plural } from '@/lib/formato';

/** Dice exactamente qué periodo y cuántos pedidos respaldan los indicadores. */
export function DescripcionResumen() {
  const analisis = useAnalisis();
  const c = analisis?.cumplimiento;
  if (!analisis || !c || !c.primerMes || !c.ultimoMes) {
    return <>OTIF, entregas a tiempo y completas, exactitud de inventario y OCs vencidas contra meta.</>;
  }
  return (
    <>
      Pedidos con fecha prometida de {mesConAnio(c.primerMes)} al corte del {formatearFecha(analisis.corte)} ·{' '}
      {plural(c.global.pedidos, 'pedido')}, {formatearEntero(c.toneladas)} t
    </>
  );
}
