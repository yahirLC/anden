import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Panel } from '@/components/comunes/panel';
import { BarraHolgura } from '@/components/pedidos/barra-holgura';
import { SEMAFORO } from '@/components/pedidos/estado-semaforo';
import { formatearEntero, plural } from '@/lib/formato';
import { motivoPrincipal, type PedidoEvaluado, type Semaforo } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';

const MAXIMO = 6;

/** Los pedidos más urgentes, con un enlace directo a su detalle. */
export function PedidosAtencion({ evaluados, conteo }: { evaluados: PedidoEvaluado[]; conteo: Record<Semaforo, number> }) {
  const requieren = evaluados.filter((e) => e.semaforo !== 'en-tiempo');
  const visibles = requieren.slice(0, MAXIMO);

  return (
    <Panel
      titulo="Pedidos que requieren atención"
      detalle={`${conteo.retrasado} retrasados · ${conteo['en-riesgo']} en riesgo · de ${formatearEntero(evaluados.length)} abiertos`}
    >
      {visibles.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-acero">Ningún pedido abierto está retrasado ni en riesgo al corte.</p>
      ) : (
        <ul>
          {visibles.map((e) => {
            const motivo = motivoPrincipal(e);
            return (
              <li key={e.pedido.documentoVentas} className="border-b border-divisor last:border-b-0">
                <Link
                  href={`/pedidos?pedido=${e.pedido.documentoVentas}`}
                  className="grid grid-cols-[5px_1fr_auto] items-center gap-x-3 pr-4 transition-colors hover:bg-cobalto-tenue focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalto"
                >
                  <span className={cn('h-full min-h-12 self-stretch', SEMAFORO[e.semaforo].fondo)} aria-hidden />
                  <span className="min-w-0 py-2">
                    <span className="flex items-baseline gap-2 text-[13px]">
                      <span className="font-semibold">{e.pedido.documentoVentas}</span>
                      <span className="truncate">{e.pedido.cliente}</span>
                      <span className="sr-only">{SEMAFORO[e.semaforo].etiqueta}</span>
                    </span>
                    {motivo && <span className="block truncate text-[12.5px] text-acero">{motivo.titulo}: {motivo.evidencia}</span>}
                  </span>
                  <BarraHolgura dias={e.holguraDias} semaforo={e.semaforo} ocultarBarraEnCelular />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/pedidos" className="flex items-center justify-between border-t border-borde px-4 py-2.5 text-[13px] text-cobalto hover:bg-cobalto-tenue">
        {requieren.length > MAXIMO ? `Ver los ${plural(requieren.length, 'pedido')} que requieren atención` : 'Ver todos los pedidos abiertos'}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Panel>
  );
}
