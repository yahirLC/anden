import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPendiente } from '@/components/comunes/vista-pendiente';

export const metadata: Metadata = { title: 'Causas de retraso' };

export default function PaginaCausas() {
  return (
    <>
      <EncabezadoPagina titulo="Causas de retraso" descripcion="Pareto de causas de los pedidos entregados tarde." />
      <RequiereDatos archivos={['pedidos']}>
        <VistaPendiente fase={5} />
      </RequiereDatos>
    </>
  );
}
