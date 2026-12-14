import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { OrdenCompra } from '@/lib/datos/tipos';
import { diasEntre } from '@/lib/fechas';
import { diasVencida, ocVencida } from '@/lib/indicadores/desempeno';
import { formatearFecha, formatearToneladas } from '@/lib/formato';
import { CONDICION_REGLA, PUNTOS, UMBRAL_EN_RIESGO, type PedidoEvaluado } from '@/lib/riesgo/evaluar';
import { cn } from '@/lib/utils';
import { BorradoresCorreo } from '@/components/seguimiento/borrador-correo';
import { borradoresDePedido } from '@/lib/seguimiento/correos';
import { EstadoSemaforo, SEMAFORO } from './estado-semaforo';

interface Props {
  evaluado: PedidoEvaluado | null;
  corte: Date;
  reglasOmitidas: string[];
  alCerrar: () => void;
}

const TITULO_POR_ESTADO = {
  retrasado: 'Por qué está retrasado',
  'en-riesgo': 'Por qué está en riesgo',
  'en-tiempo': 'Señales revisadas',
} as const;

/** "Faltan 5 días para la entrega (16 dic 2026)" o "12 días de retraso: se prometió el 29 nov 2026". */
function fraseTiempo(holguraDias: number, prometida: Date): string {
  const fecha = formatearFecha(prometida);
  if (holguraDias < 0) return `${Math.abs(holguraDias)} ${Math.abs(holguraDias) === 1 ? 'día' : 'días'} de retraso: se prometió para el ${fecha}`;
  if (holguraDias === 0) return `Se entrega hoy (${fecha})`;
  return `${holguraDias === 1 ? 'Falta 1 día' : `Faltan ${holguraDias} días`} para la entrega (${fecha})`;
}

/** Panel lateral con la explicación completa del semáforo de un pedido. */
export function DetallePedido({ evaluado, corte, reglasOmitidas, alCerrar }: Props) {
  return (
    <Sheet open={evaluado !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      <SheetContent className="w-full gap-0 overflow-y-auto border-borde bg-white p-0 sm:max-w-[520px]">
        {evaluado && <Contenido evaluado={evaluado} corte={corte} reglasOmitidas={reglasOmitidas} />}
      </SheetContent>
    </Sheet>
  );
}

function Contenido({ evaluado, corte, reglasOmitidas }: Omit<Props, 'alCerrar' | 'evaluado'> & { evaluado: PedidoEvaluado }) {
  const { pedido, semaforo, puntaje, motivos, holguraDias, entrega, ordenesMateriaPrima } = evaluado;

  return (
    <>
      <SheetHeader className={cn('gap-1 border-b border-t-4 border-b-borde px-5 pt-5 pb-5', SEMAFORO[semaforo].borde)}>
        <div className="flex items-center gap-3 pr-8">
          <EstadoSemaforo semaforo={semaforo} />
          <span className="text-[13.5px] text-acero">Pedido {pedido.documentoVentas}</span>
        </div>
        <SheetTitle className="ancho-titulo mt-1 text-[22px] leading-tight font-[650]">{pedido.cliente}</SheetTitle>
        <SheetDescription className="text-[14.5px] text-acero">
          {pedido.descripcion} · {formatearToneladas(pedido.toneladasPedidas)} t
        </SheetDescription>
        <p className={cn('mt-3 text-[17px] leading-snug font-semibold', holguraDias < 0 && 'text-retraso')}>{fraseTiempo(holguraDias, pedido.fechaPrometida)}</p>
      </SheetHeader>

      <section className="border-b border-borde">
        <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-2">
          <h3 className="text-[17px] font-semibold">{TITULO_POR_ESTADO[semaforo]}</h3>
          <span className="text-[14px] whitespace-nowrap text-acero"><strong className="ancho-cifra text-[18px] text-texto">{puntaje}</strong> de 100 puntos</span>
        </div>
        <MedidorPuntaje puntaje={puntaje} semaforo={semaforo} />
        {motivos.length === 0 ? (
          <p className="px-5 pb-5 text-[14.5px] text-acero">Ninguna regla aplica: el pedido no muestra señales de riesgo al corte.</p>
        ) : (
          <ol className="px-5 pb-4">
            {motivos.map((m, i) => (
              <li key={m.regla} className="grid grid-cols-[1.75rem_1fr_auto] gap-x-3 border-t border-divisor py-3.5">
                <span className="flex size-7 items-center justify-center rounded-full bg-divisor text-[13px] font-semibold">{i + 1}</span>
                <div>
                  <p className="text-[15px] leading-snug font-semibold">{m.titulo}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-acero">{m.evidencia}</p>
                </div>
                <span className="ancho-titulo text-[15px] font-semibold tabular-nums">+{m.puntos}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="border-b border-borde px-5 py-5">
        <h3 className="mb-3 text-[17px] font-semibold">Qué hacer: avisar por correo</h3>
        {/* key: al cambiar de pedido se descartan las ediciones del anterior. */}
        <BorradoresCorreo key={pedido.documentoVentas} borradores={borradoresDePedido(evaluado, corte)} />
      </section>

      <section className="border-b border-borde px-5 py-5">
        <h3 className="mb-3 text-[17px] font-semibold">Datos del pedido</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[14.5px]">
          <Dato etiqueta="País">{pedido.pais ?? '—'}</Dato>
          <Dato etiqueta="Estatus en SAP">{pedido.estatus}</Dato>
          <Dato etiqueta="Fecha solicitada">{formatearFecha(pedido.fechaSolicitada)}</Dato>
          <Dato etiqueta="Fecha prometida">{formatearFecha(pedido.fechaPrometida)}</Dato>
          <Dato etiqueta="Entrega" ancho>
            {entrega ? (
              <>
                {entrega.entrega} · {entrega.transportista}
                <span className="block text-acero">
                  Embarque {entrega.fechaRealEmbarque ? `real ${formatearFecha(entrega.fechaRealEmbarque)}` : `planeado ${formatearFecha(entrega.fechaPlanEmbarque)}`}
                </span>
              </>
            ) : (
              <span className="text-acero">Sin entrega creada</span>
            )}
          </Dato>
        </dl>
        <p className="mt-3 text-[13px] text-acero">Datos al {formatearFecha(corte)}.</p>
      </section>

      {ordenesMateriaPrima.length > 0 && (
        <section className="border-b border-borde px-5 py-5">
          <h3 className="mb-3 text-[17px] font-semibold">Materia prima para este pedido</h3>
          <ul className="space-y-3 text-[14.5px]">
            {ordenesMateriaPrima.map((oc) => <RenglonOc key={oc.documentoCompras} oc={oc} corte={corte} />)}
          </ul>
        </section>
      )}

      <ReglaCompleta reglasOmitidas={reglasOmitidas} />
    </>
  );
}

function Dato({ etiqueta, children, ancho = false }: { etiqueta: string; children: ReactNode; ancho?: boolean }) {
  return (
    <div className={cn('min-w-0', ancho && 'col-span-2')}>
      <dt className="text-[13px] text-acero">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function MedidorPuntaje({ puntaje, semaforo }: Pick<PedidoEvaluado, 'puntaje' | 'semaforo'>) {
  return (
    <div className="px-5 pb-4">
      <div className="relative h-2.5 overflow-visible rounded-full bg-divisor">
        <span className={cn('absolute inset-y-0 left-0 rounded-full', SEMAFORO[semaforo].fondo)} style={{ width: `${puntaje}%` }} />
        <span className="absolute -top-1 h-4.5 w-0.5 bg-texto" style={{ left: `${UMBRAL_EN_RIESGO}%` }} />
      </div>
      <p className="mt-1.5 text-[13px] text-acero" style={{ paddingLeft: `calc(${UMBRAL_EN_RIESGO}% - 2.25rem)` }}>En riesgo desde {UMBRAL_EN_RIESGO}</p>
    </div>
  );
}

function RenglonOc({ oc, corte }: { oc: OrdenCompra; corte: Date }) {
  const vencida = ocVencida(oc, corte);
  const atrasoRecepcion = oc.fechaUltimaRecepcion ? diasEntre(oc.fechaPactada, oc.fechaUltimaRecepcion) : 0;
  return (
    <li className="grid grid-cols-[1fr_auto] gap-x-3">
      <div className="min-w-0">
        <p><span className="font-medium">OC {oc.documentoCompras}</span> · {oc.proveedor}</p>
        <p className="truncate text-[13.5px] text-acero">{oc.textoBreve} · pactada {formatearFecha(oc.fechaPactada)}</p>
      </div>
      <p className="text-right">
        {vencida ? (
          <span className="font-semibold text-retraso">Vencida {diasVencida(oc, corte)} d</span>
        ) : oc.porEntregar > 0 ? (
          <span className="text-acero">Por recibir</span>
        ) : atrasoRecepcion > 0 ? (
          <span className="text-texto">Recibida con {atrasoRecepcion} d de atraso</span>
        ) : (
          <span className="text-acero">Recibida a tiempo</span>
        )}
        {oc.porEntregar > 0 && <span className="block text-[13px] text-acero">{formatearToneladas(oc.porEntregar)} t pendientes</span>}
      </p>
    </li>
  );
}

/** La regla entera a la vista: qué revisa, cuánto suma y desde cuándo es "en riesgo". */
function ReglaCompleta({ reglasOmitidas }: { reglasOmitidas: string[] }) {
  return (
    <details className="group px-5 py-5 text-[14px]">
      <summary className="flex cursor-pointer list-none items-center gap-2 enlace">
        <Info className="size-4" aria-hidden />
        Cómo se calcula el semáforo
      </summary>
      <div className="mt-3 space-y-3 text-acero">
        <p>
          <span className="text-texto">Retrasado</span>: la fecha prometida ya pasó sin entrega.{' '}
          <span className="text-texto">En riesgo</span>: suma {UMBRAL_EN_RIESGO} puntos o más.{' '}
          <span className="text-texto">En tiempo</span>: el resto. El puntaje se topa en 100.
        </p>
        <ul className="space-y-1.5">
          {(Object.keys(PUNTOS) as (keyof typeof PUNTOS)[]).map((regla) => (
            <li key={regla} className="grid grid-cols-[2.5rem_1fr] gap-x-2">
              <span className="text-right font-medium text-texto tabular-nums">+{PUNTOS[regla]}</span>
              <span>{CONDICION_REGLA[regla]}</span>
            </li>
          ))}
        </ul>
        {reglasOmitidas.map((texto) => <p key={texto} className="text-texto">{texto}</p>)}
      </div>
    </details>
  );
}
