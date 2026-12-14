import { OctagonAlert, PackageX, TriangleAlert, type LucideIcon } from 'lucide-react';
import { RejillaCifras, TarjetaCifra, type Tono } from '@/components/comunes/tarjeta-cifra';
import type { Analisis } from '@/lib/analisis/analizar';
import { formatearEntero } from '@/lib/formato';

interface Tarjeta {
  clave: string;
  cifra: number;
  titulo: string;
  explicacion: string;
  icono: LucideIcon;
  tono: Tono;
  enlace: string;
  accion: string;
}

/**
 * Tres números grandes que dicen qué hay que atender hoy, cada uno con una
 * frase que explica qué significa y un enlace directo a la lista.
 */
export function AtencionHoy({ analisis }: { analisis: Analisis }) {
  const tarjetas: Tarjeta[] = [];
  if (analisis.riesgo) {
    const { conteo } = analisis.riesgo;
    tarjetas.push(
      { clave: 'retrasados', cifra: conteo.retrasado, titulo: conteo.retrasado === 1 ? 'pedido retrasado' : 'pedidos retrasados', explicacion: 'Ya pasó la fecha que se le prometió al cliente y no se han entregado.', icono: OctagonAlert, tono: 'retraso', enlace: '/pedidos?estado=retrasado', accion: 'Ver retrasados' },
      { clave: 'riesgo', cifra: conteo['en-riesgo'], titulo: conteo['en-riesgo'] === 1 ? 'pedido en riesgo' : 'pedidos en riesgo', explicacion: 'Todavía están a tiempo, pero tienen señales de que van a fallar.', icono: TriangleAlert, tono: 'riesgo', enlace: '/pedidos?estado=en-riesgo', accion: 'Ver en riesgo' },
    );
  }
  if (analisis.compras) {
    const vencidas = analisis.compras.vencidas.length;
    const principal = analisis.compras.principalVencidas;
    tarjetas.push({
      clave: 'ocs',
      cifra: vencidas,
      titulo: vencidas === 1 ? 'orden de compra vencida' : 'órdenes de compra vencidas',
      explicacion: principal ? `Materia prima que no ha llegado. ${principal.ocs} son de ${principal.proveedor}.` : 'Materia prima que ya debía haber llegado.',
      icono: PackageX,
      tono: vencidas > 0 ? 'retraso' : 'ok',
      enlace: '/proveedores',
      accion: 'Ver proveedores',
    });
  }

  return (
    <RejillaCifras>
      {tarjetas.map(({ clave, cifra, ...resto }) => (
        <TarjetaCifra key={clave} cifra={formatearEntero(cifra)} {...resto} />
      ))}
    </RejillaCifras>
  );
}
