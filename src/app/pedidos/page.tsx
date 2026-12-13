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
        descripcion="Pedidos abiertos al corte con su semáforo. Abre un pedido para ver qué reglas lo marcan y la evidencia de cada una."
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
