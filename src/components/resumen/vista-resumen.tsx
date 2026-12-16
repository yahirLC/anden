'use client';

import { Seccion } from '@/components/comunes/seccion';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import { AtencionHoy } from './atencion-hoy';
import { GraficaOtifMensual } from './grafica-otif-mensual';
import { IndicadoresMeta } from './indicadores-meta';
import { PedidosAtencion } from './pedidos-atencion';

/** El resumen se lee de arriba abajo: qué atender hoy, cómo vamos, dónde empezar. */
export function VistaResumen() {
  const analisis = useAnalisis();
  if (!analisis?.cumplimiento || !analisis.riesgo) return null;

  return (
    <>
      <Seccion titulo="Necesita atención hoy">
        <AtencionHoy analisis={analisis} />
      </Seccion>

      <Seccion titulo="¿Cómo vamos contra la meta?" ayuda="La barra muestra el valor actual; la raya negra, la meta.">
        <IndicadoresMeta analisis={analisis} />
      </Seccion>

      <div className="grid gap-x-6 lg:grid-cols-[1fr_1.35fr]">
        <Seccion titulo="OTIF mes a mes" ayuda="Cada barra es un mes. La línea punteada es la meta de 95 %.">
          <GraficaOtifMensual mensual={analisis.cumplimiento.mensual} />
        </Seccion>
        <Seccion titulo="Empieza por estos pedidos" ayuda="Los más urgentes. Ábrelos para ver por qué.">
          <PedidosAtencion evaluados={analisis.riesgo.evaluados} />
        </Seccion>
      </div>
    </>
  );
}
