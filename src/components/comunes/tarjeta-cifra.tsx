import Link from 'next/link';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Tono = 'retraso' | 'riesgo' | 'ok' | 'neutro';

const BORDE: Record<Tono, string> = { retraso: 'border-t-retraso', riesgo: 'border-t-riesgo', ok: 'border-t-ok', neutro: 'border-t-texto' };
const TRAZO: Record<Tono, string> = { retraso: 'text-retraso', riesgo: 'text-riesgo', ok: 'text-ok', neutro: 'text-texto' };

export interface PropsTarjetaCifra {
  /** El número grande, ya formateado. */
  cifra: string;
  /** Unidad pequeña junto al número (%, mil USD). */
  unidad?: string;
  /** Qué es el número, en palabras: se lee como continuación de la cifra. */
  titulo: string;
  /** Una frase de contexto: contra qué se compara o qué hay detrás. */
  explicacion?: string;
  tono: Tono;
  icono: LucideIcon;
  enlace?: string;
  accion?: string;
}

/**
 * Un número grande con su significado. El color de la franja superior dice
 * si es bueno o malo; el texto lo dice también, para no depender del color.
 */
export function TarjetaCifra({ cifra, unidad, titulo, explicacion, tono, icono: Icono, enlace, accion }: PropsTarjetaCifra) {
  const contenido = (
    <>
      <span className="flex items-baseline gap-3">
        <Icono className={cn('size-6 shrink-0 self-center', TRAZO[tono])} strokeWidth={2.2} aria-hidden />
        {/* La cifra se achica con la tarjeta (cqi) y la unidad baja de renglón si no cabe: nunca se corta. */}
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-1 gap-y-1">
          <span className="ancho-cifra text-[length:min(var(--tam-cifra,44px),14cqi)] leading-none whitespace-nowrap [font-variant-numeric:proportional-nums]">
            {cifra}
          </span>
          {unidad && <small className="text-[16px] font-medium whitespace-nowrap text-acero">{unidad}</small>}
        </span>
      </span>
      <span className="mt-2 text-[17px] leading-snug font-semibold">{titulo}</span>
      {explicacion && <span className="mt-1 text-[14px] leading-snug text-acero">{explicacion}</span>}
      {enlace && accion && (
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[14px] font-medium">
          <span className="enlace">{accion}</span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      )}
    </>
  );
  const clases = cn('@container flex min-w-0 flex-col rounded-[6px] border border-t-4 border-borde bg-white p-5', BORDE[tono]);
  if (!enlace) return <div className={clases}>{contenido}</div>;
  return (
    <Link href={enlace} className={cn(clases, 'group transition-colors hover:border-texto hover:border-t-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta', BORDE[tono])}>
      {contenido}
    </Link>
  );
}

/** Rejilla de tarjetas: una columna en celular, dos en tableta, hasta cuatro en escritorio. */
export function RejillaCifras({ children, columnas = 3 }: { children: React.ReactNode; columnas?: 3 | 4 }) {
  return <div className={cn('grid gap-4 sm:grid-cols-2', columnas === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2 xl:grid-cols-4 xl:[--tam-cifra:36px]')}>{children}</div>;
}
