import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPedidos } from '@/components/pedidos/vista-pedidos';

export const metadata: Metadata = { title: 'Pedidos en riesgo' };

export default function PaginaPedidos() {
  return (
    <>
      <EncabezadoPagina
        titulo="Pedidos en riesgo"
        descripcion="Todos los pedidos que aún no se entregan, agrupados por urgencia. Toca uno para ver por qué preocupa y qué hacer."
      />
      <RequiereDatos archivos={['pedidos']}>
        {/* La vista lee ?pedido= de la URL; Suspense permite prerenderizar el resto de la página. */}
        <Suspense>
          <VistaPedidos />
        </Suspense>
      </RequiereDatos>
    </>
  );
}
