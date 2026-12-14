import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FilaPedido } from '@/components/pedidos/fila-pedido';
import { plural } from '@/lib/formato';
import type { PedidoEvaluado } from '@/lib/riesgo/evaluar';

const MAXIMO = 5;

/** Los pedidos más urgentes: por dónde empezar el día. */
export function PedidosAtencion({ evaluados }: { evaluados: PedidoEvaluado[] }) {
  const requieren = evaluados.filter((e) => e.semaforo !== 'en-tiempo');
  const visibles = requieren.slice(0, MAXIMO);

  return (
    <div className="overflow-hidden rounded-[6px] border border-borde bg-white">
      {visibles.length === 0 ? (
        <p className="px-5 py-10 text-center text-[15px] text-acero">Ningún pedido abierto está retrasado ni en riesgo.</p>
      ) : (
        <ul className="divide-y divide-divisor">
          {visibles.map((e) => (
            <li key={e.pedido.documentoVentas}>
              <FilaPedido evaluado={e} compacta href={`/pedidos?pedido=${e.pedido.documentoVentas}`} />
            </li>
          ))}
        </ul>
      )}
      <Link href="/pedidos" className="flex items-center justify-between border-t border-borde px-5 py-3 text-[14px] font-medium hover:bg-fondo">
        <span className="enlace">{requieren.length > MAXIMO ? `Ver los ${plural(requieren.length, 'pedido')} que necesitan atención` : 'Ver todos los pedidos abiertos'}</span>
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
