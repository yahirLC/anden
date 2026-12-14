'use client';

import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { formatearFecha, mesConAnio, plural } from '@/lib/formato';

/** Dice exactamente qué periodo y cuántos pedidos respaldan los indicadores. */
export function DescripcionResumen() {
  const analisis = useAnalisis();
  const c = analisis?.cumplimiento;
  if (!analisis || !c || !c.primerMes || !c.ultimoMes) {
    return <>Qué hay que atender y cómo van las entregas.</>;
  }
  return (
    <>
      Qué hay que atender y cómo van las entregas. Datos al {formatearFecha(analisis.corte)}, con{' '}
      {plural(c.global.pedidos, 'pedido')} desde {mesConAnio(c.primerMes)}.
    </>
  );
}
