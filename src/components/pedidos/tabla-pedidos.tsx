import { formatearFechaCorta, formatearToneladas } from '@/lib/formato';
import { motivoPrincipal, type PedidoEvaluado } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';
import { BarraHolgura } from './barra-holgura';
import { EstadoSemaforo, SEMAFORO } from './estado-semaforo';

interface Props {
  evaluados: PedidoEvaluado[];
  seleccionado: string | null;
  alSeleccionar: (documento: string) => void;
}

const CLASE_TH = 'ancho-condensado h-9 px-2.5 text-left text-[12.5px] font-medium whitespace-nowrap text-acero';

/**
 * Tabla densa en escritorio y lista apilada en celular. La franja de color a
 * la izquierda permite recorrer el estado sin leer; el texto lo confirma.
 */
export function TablaPedidos({ evaluados, seleccionado, alSeleccionar }: Props) {
  return (
    <>
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full border-collapse text-[13px]">
          <thead className="border-b border-borde">
            <tr>
              <th className="w-[5px] p-0" aria-label="Estado" />
              <th className={CLASE_TH}>Pedido</th>
              <th className={CLASE_TH}>Cliente · motivo principal</th>
              <th className={CLASE_TH}>Producto</th>
              <th className={cn(CLASE_TH, 'text-right')}>t</th>
              <th className={cn(CLASE_TH, 'text-right')}>Prometida</th>
              <th className={cn(CLASE_TH, 'text-right')}>Holgura</th>
              <th className={CLASE_TH}>Estado</th>
              <th className={cn(CLASE_TH, 'pr-4 text-right')}>Puntos</th>
            </tr>
          </thead>
          <tbody>
            {evaluados.map((e) => {
              const documento = e.pedido.documentoVentas;
              const motivo = motivoPrincipal(e);
              return (
                <tr
                  key={documento}
                  onClick={() => alSeleccionar(documento)}
                  className={cn('cursor-pointer border-b border-divisor last:border-b-0 hover:bg-fondo', seleccionado === documento && 'bg-marcador-tenue hover:bg-marcador-tenue')}
                >
                  <td className="p-0"><span className={cn('block h-[46px] w-[5px]', SEMAFORO[e.semaforo].fondo)} aria-hidden /></td>
                  <td className="px-2.5">
                    {/* Botón real dentro de la fila: la fila se puede abrir con teclado. */}
                    <button
                      onClick={(evento) => { evento.stopPropagation(); alSeleccionar(documento); }}
                      className="font-semibold hover:underline hover:decoration-marcador hover:decoration-2 hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta"
                      aria-label={`Ver detalle del pedido ${documento}`}
                    >
                      {documento}
                    </button>
                  </td>
                  <td className="max-w-[340px] px-2.5 py-1.5">
                    <span className="block truncate">{e.pedido.cliente}</span>
                    <span className="block truncate text-[12.5px] text-acero">{motivo ? motivo.titulo : 'Sin señales de riesgo'}</span>
                  </td>
                  <td className="ancho-condensado max-w-[260px] truncate px-2.5" title={e.pedido.descripcion}>{e.pedido.descripcion}</td>
                  <td className="px-2.5 text-right">{formatearToneladas(e.pedido.toneladasPedidas)}</td>
                  <td className="px-2.5 text-right whitespace-nowrap">{formatearFechaCorta(e.pedido.fechaPrometida)}</td>
                  <td className="px-2.5 text-right"><BarraHolgura dias={e.holguraDias} semaforo={e.semaforo} /></td>
                  <td className="px-2.5"><EstadoSemaforo semaforo={e.semaforo} /></td>
                  <td className="px-2.5 pr-4 text-right font-medium">{e.puntaje}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="xl:hidden">
        {evaluados.map((e) => {
          const motivo = motivoPrincipal(e);
          return (
            <li key={e.pedido.documentoVentas} className="border-b border-divisor last:border-b-0">
              <button
                onClick={() => alSeleccionar(e.pedido.documentoVentas)}
                className={cn('grid w-full grid-cols-[5px_1fr] gap-x-3 pr-3 text-left', seleccionado === e.pedido.documentoVentas && 'bg-marcador-tenue')}
              >
                <span className={cn('self-stretch', SEMAFORO[e.semaforo].fondo)} aria-hidden />
                <span className="min-w-0 py-2.5 text-[13px]">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{e.pedido.documentoVentas}</span>
                    <BarraHolgura dias={e.holguraDias} semaforo={e.semaforo} ocultarBarraEnCelular />
                  </span>
                  <span className="block truncate">{e.pedido.cliente}</span>
                  <span className="ancho-condensado block truncate text-acero">
                    {e.pedido.descripcion} · {formatearToneladas(e.pedido.toneladasPedidas)} t · {formatearFechaCorta(e.pedido.fechaPrometida)}
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <EstadoSemaforo semaforo={e.semaforo} />
                    {motivo && <span className="truncate text-[12.5px] text-acero">{motivo.titulo}</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
