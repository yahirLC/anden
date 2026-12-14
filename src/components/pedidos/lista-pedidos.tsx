'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatearEntero } from '@/lib/formato';
import type { PedidoEvaluado, Semaforo } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';
import { ORDEN_SEMAFORO, SEMAFORO } from './estado-semaforo';
import { FilaPedido } from './fila-pedido';

const TITULO: Record<Semaforo, string> = { retrasado: 'Retrasados', 'en-riesgo': 'En riesgo', 'en-tiempo': 'En tiempo' };

/** Qué significa cada grupo, en una frase. */
const EXPLICACION: Record<Semaforo, string> = {
  retrasado: 'Ya pasó la fecha prometida y no se han entregado.',
  'en-riesgo': 'Todavía a tiempo, pero con señales de que van a fallar.',
  'en-tiempo': 'Sin señales de riesgo por ahora.',
};

/**
 * Los pedidos agrupados por estado, del más urgente al menos urgente. Los que
 * van en tiempo empiezan plegados: no requieren acción y harían la lista larga.
 */
export function ListaPedidos({ evaluados, seleccionado, alSeleccionar, plegarEnTiempo }: {
  evaluados: PedidoEvaluado[];
  seleccionado: string | null;
  alSeleccionar: (documento: string) => void;
  plegarEnTiempo: boolean;
}) {
  const [enTiempoAbierto, setEnTiempoAbierto] = useState(false);
  const grupos = ORDEN_SEMAFORO.map((semaforo) => ({ semaforo, pedidos: evaluados.filter((e) => e.semaforo === semaforo) })).filter((g) => g.pedidos.length > 0);

  return (
    <div className="space-y-8">
      {grupos.map(({ semaforo, pedidos }) => {
        const { etiqueta, icono: Icono, trazo } = SEMAFORO[semaforo];
        const plegado = plegarEnTiempo && semaforo === 'en-tiempo' && !enTiempoAbierto;
        return (
          <section key={semaforo} aria-label={etiqueta}>
            <header className="mb-3 flex items-start gap-2.5">
              <Icono className={cn('mt-0.5 size-5 shrink-0', trazo)} strokeWidth={2.2} aria-hidden />
              <div>
                <h2 className="text-[18px] leading-tight font-semibold">
                  {TITULO[semaforo]} <span className="ml-1 font-normal text-acero tabular-nums">{formatearEntero(pedidos.length)}</span>
                </h2>
                <p className="mt-0.5 text-[14px] text-acero">{EXPLICACION[semaforo]}</p>
              </div>
            </header>
            {plegado ? (
              <button
                type="button"
                onClick={() => setEnTiempoAbierto(true)}
                className="flex w-full items-center justify-center gap-2 rounded-[6px] border border-dashed border-borde bg-white py-3.5 text-[14.5px] font-medium hover:bg-fondo focus-visible:outline-2 focus-visible:outline-tinta"
              >
                Mostrar los {formatearEntero(pedidos.length)} pedidos en tiempo
                <ChevronDown className="size-4" aria-hidden />
              </button>
            ) : (
              <ul className="divide-y divide-divisor overflow-hidden rounded-[6px] border border-borde bg-white">
                {pedidos.map((e) => (
                  <li key={e.pedido.documentoVentas}>
                    <FilaPedido evaluado={e} seleccionado={seleccionado === e.pedido.documentoVentas} alSeleccionar={alSeleccionar} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
