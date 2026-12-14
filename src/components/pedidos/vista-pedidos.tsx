'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SearchX } from 'lucide-react';
import { BotonExportar } from '@/components/comunes/boton-exportar';
import { EstadoVacio } from '@/components/comunes/estado-vacio';
import { COLUMNAS_PEDIDOS } from '@/lib/exportar/columnas';
import { exportarExcel, filtrosActivos, nombreArchivo } from '@/lib/exportar/excel';
import { useAnalisis } from '@/lib/estado/analisis-contexto';
import type { PedidoEvaluado } from '@/lib/riesgo/evaluar';
import { formatearEntero, plural } from '@/lib/formato';
import { DetallePedido } from './detalle-pedido';
import { FILTROS_INICIALES, FiltrosPedidos, type FiltroEstado, type Filtros } from './filtros-pedidos';
import { SEMAFORO } from './estado-semaforo';
import { ListaPedidos } from './lista-pedidos';

export function VistaPedidos() {
  const analisis = useAnalisis();
  const parametros = useSearchParams();
  // ?estado= permite llegar ya filtrado desde el Resumen.
  const [filtros, setFiltros] = useState<Filtros>(() => ({ ...FILTROS_INICIALES, estado: estadoDeUrl(parametros.get('estado')) }));
  const router = useRouter();
  const ruta = usePathname();

  const evaluados = useMemo(() => analisis?.riesgo?.evaluados ?? [], [analisis]);
  const opciones = useMemo(() => opcionesDeFiltro(evaluados), [evaluados]);
  // El conteo por estado respeta cliente, producto y búsqueda: así cada botón dice cuántos verás al elegirlo.
  const sinFiltroDeEstado = useMemo(() => filtrar(evaluados, { ...filtros, estado: 'todos' }), [evaluados, filtros]);
  const visibles = useMemo(() => (filtros.estado === 'todos' ? sinFiltroDeEstado : sinFiltroDeEstado.filter((e) => e.semaforo === filtros.estado)), [sinFiltroDeEstado, filtros.estado]);
  const conteo = useMemo(() => {
    const c: Record<FiltroEstado, number> = { todos: sinFiltroDeEstado.length, retrasado: 0, 'en-riesgo': 0, 'en-tiempo': 0 };
    for (const e of sinFiltroDeEstado) c[e.semaforo]++;
    return c;
  }, [sinFiltroDeEstado]);

  if (!analisis?.riesgo) return null;

  const documento = parametros.get('pedido');
  const seleccionado = documento ? evaluados.find((e) => e.pedido.documentoVentas === documento) ?? null : null;
  const abrir = (doc: string) => router.push(`${ruta}?pedido=${doc}`, { scroll: false });
  const cerrar = () => router.replace(ruta, { scroll: false });
  const corte = analisis.corte;
  const exportar = () =>
    exportarExcel(nombreArchivo('Pedidos en riesgo', corte), {
      vista: 'Pedidos en riesgo',
      corte,
      filtros: filtrosActivos([
        ['Estado', filtros.estado === 'todos' ? null : SEMAFORO[filtros.estado].etiqueta],
        ['Cliente', filtros.cliente],
        ['Producto', filtros.producto],
        ['Búsqueda', filtros.busqueda],
      ]),
    }, [{ nombre: 'Pedidos', columnas: COLUMNAS_PEDIDOS, filas: visibles }]);

  return (
    <>
      <FiltrosPedidos filtros={filtros} alCambiar={setFiltros} conteo={conteo} clientes={opciones.clientes} productos={opciones.productos} />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-[14px] text-acero">
        <span>
          {visibles.length === evaluados.length
            ? `${plural(evaluados.length, 'pedido abierto', 'pedidos abiertos')}, del más urgente al menos urgente`
            : `${formatearEntero(visibles.length)} de ${plural(evaluados.length, 'pedido abierto', 'pedidos abiertos')}`}
        </span>
        {analisis.riesgo.reglasOmitidas.length > 0 && <span className="text-texto">{analisis.riesgo.reglasOmitidas.join(' ')}</span>}
        <BotonExportar alExportar={exportar} deshabilitado={visibles.length === 0} />
      </div>

      {visibles.length === 0 ? (
        <EstadoVacio
          icono={SearchX}
          titulo={evaluados.length === 0 ? 'No hay pedidos abiertos' : 'Ningún pedido coincide con los filtros'}
          descripcion={evaluados.length === 0 ? 'Todos los pedidos del archivo ya se entregaron.' : 'Cambia el estado, el cliente, el producto o la búsqueda, o quita los filtros.'}
        />
      ) : (
        <ListaPedidos
          evaluados={visibles}
          seleccionado={documento}
          alSeleccionar={abrir}
          plegarEnTiempo={filtros.estado === 'todos' && filtros.busqueda === '' && filtros.cliente === '' && filtros.producto === ''}
        />
      )}

      <DetallePedido evaluado={seleccionado} corte={analisis.corte} reglasOmitidas={analisis.riesgo.reglasOmitidas} alCerrar={cerrar} />
    </>
  );
}

const ESTADOS_VALIDOS: FiltroEstado[] = ['todos', 'retrasado', 'en-riesgo', 'en-tiempo'];

function estadoDeUrl(valor: string | null): FiltroEstado {
  return ESTADOS_VALIDOS.find((e) => e === valor) ?? 'todos';
}

function filtrar(evaluados: PedidoEvaluado[], { estado, cliente, producto, busqueda }: Filtros): PedidoEvaluado[] {
  const texto = busqueda.trim().toLowerCase();
  return evaluados.filter(({ pedido, semaforo }) =>
    (estado === 'todos' || semaforo === estado) &&
    (cliente === '' || pedido.cliente === cliente) &&
    (producto === '' || pedido.tipoProducto === producto) &&
    (texto === '' || [pedido.documentoVentas, pedido.cliente, pedido.material, pedido.descripcion].some((campo) => campo.toLowerCase().includes(texto))),
  );
}

function opcionesDeFiltro(evaluados: PedidoEvaluado[]) {
  const unicos = (valores: (string | null)[]) => [...new Set(valores.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'es'));
  return {
    clientes: unicos(evaluados.map((e) => e.pedido.cliente)),
    productos: unicos(evaluados.map((e) => e.pedido.tipoProducto)),
  };
}
