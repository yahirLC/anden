import { Search, X } from 'lucide-react';
import type { Semaforo } from '@/lib/riesgo/evaluar';
import { formatearEntero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { ORDEN_SEMAFORO, SEMAFORO } from './estado-semaforo';

export type FiltroEstado = 'todos' | Semaforo;

export interface Filtros {
  estado: FiltroEstado;
  cliente: string;
  producto: string;
  busqueda: string;
}

export const FILTROS_INICIALES: Filtros = { estado: 'todos', cliente: '', producto: '', busqueda: '' };

interface Props {
  filtros: Filtros;
  alCambiar: (filtros: Filtros) => void;
  conteo: Record<FiltroEstado, number>;
  clientes: string[];
  productos: string[];
}

/** Todos los filtros en una fila, arriba de la tabla. */
export function FiltrosPedidos({ filtros, alCambiar, conteo, clientes, productos }: Props) {
  const cambiar = (parcial: Partial<Filtros>) => alCambiar({ ...filtros, ...parcial });
  const hayFiltros = filtros.cliente !== '' || filtros.producto !== '' || filtros.busqueda !== '' || filtros.estado !== 'todos';

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="Estado" className="flex w-full overflow-x-auto rounded-[3px] border border-borde bg-white sm:w-auto">
        {(['todos', ...ORDEN_SEMAFORO] as FiltroEstado[]).map((estado) => {
          const activo = filtros.estado === estado;
          const Icono = estado === 'todos' ? null : SEMAFORO[estado].icono;
          return (
            <button
              key={estado}
              role="radio"
              aria-checked={activo}
              onClick={() => cambiar({ estado })}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 border-l border-borde px-2 py-1.5 sm:flex-none sm:px-3 text-[13px] whitespace-nowrap first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalto',
                activo ? 'bg-grafito text-white' : 'text-texto hover:bg-fondo',
              )}
            >
              {Icono && <Icono className={cn('hidden size-3.5 sm:block', activo ? 'text-white' : SEMAFORO[estado as Semaforo].trazo)} strokeWidth={2} aria-hidden />}
              {estado === 'todos' ? 'Todos' : SEMAFORO[estado].etiqueta}
              <span className={cn('tabular-nums', activo ? 'text-grafito-texto' : 'text-acero')}>{formatearEntero(conteo[estado])}</span>
            </button>
          );
        })}
      </div>

      <Selector etiqueta="Cliente" valor={filtros.cliente} opciones={clientes} todos="Todos los clientes" alCambiar={(cliente) => cambiar({ cliente })} />
      <Selector etiqueta="Producto" valor={filtros.producto} opciones={productos} todos="Todos los productos" alCambiar={(producto) => cambiar({ producto })} />

      <label className="relative flex basis-full items-center sm:max-w-64 sm:min-w-48 sm:flex-1 sm:basis-auto">
        <span className="sr-only">Buscar pedido, cliente o material</span>
        <Search className="pointer-events-none absolute left-2.5 size-3.5 text-acero" aria-hidden />
        <input
          type="search"
          value={filtros.busqueda}
          onChange={(e) => cambiar({ busqueda: e.target.value })}
          placeholder="Pedido, cliente o material"
          className="h-8 w-full rounded-[3px] border border-borde bg-white pr-2 pl-8 text-[13px] placeholder:text-acero focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-cobalto"
        />
      </label>

      {hayFiltros && (
        <button onClick={() => alCambiar(FILTROS_INICIALES)} className="flex items-center gap-1 px-1 text-[13px] text-cobalto hover:underline">
          <X className="size-3.5" aria-hidden />
          Quitar filtros
        </button>
      )}
    </div>
  );
}

/** Select nativo: en celular abre el selector del sistema, que es el más cómodo. */
function Selector({ etiqueta, valor, opciones, todos, alCambiar }: { etiqueta: string; valor: string; opciones: string[]; todos: string; alCambiar: (valor: string) => void }) {
  return (
    <label className="flex flex-1 items-center sm:flex-none">
      <span className="sr-only">{etiqueta}</span>
      <select
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        className={cn(
          'h-8 w-full rounded-[3px] sm:max-w-56 border border-borde bg-white px-2 text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-cobalto',
          valor === '' ? 'text-acero' : 'text-texto',
        )}
      >
        <option value="">{todos}</option>
        {opciones.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
