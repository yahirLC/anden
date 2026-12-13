'use client';

import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { FranjaKpis } from './franja-kpis';
import { GraficaOtifMensual } from './grafica-otif-mensual';
import { PedidosAtencion } from './pedidos-atencion';

export function VistaResumen() {
  const analisis = useAnalisis();
  if (!analisis?.cumplimiento || !analisis.riesgo) return null;

  return (
    <>
      <FranjaKpis analisis={analisis} />
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1.75fr]">
        <GraficaOtifMensual mensual={analisis.cumplimiento.mensual} />
        <PedidosAtencion evaluados={analisis.riesgo.evaluados} conteo={analisis.riesgo.conteo} />
      </div>
    </>
  );
}
