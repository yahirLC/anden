import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaDesempeno } from '@/components/desempeno/vista-desempeno';

export const metadata: Metadata = { title: 'Proveedores y transportistas' };

export default function PaginaProveedores() {
  return (
    <>
      <EncabezadoPagina
        titulo="Proveedores y transportistas"
        descripcion="Quién cumple y quién no: los proveedores que nos surten material y los transportistas que llevan los pedidos al cliente."
      />
      <RequiereDatos archivos={['ordenesCompra', 'entregas']}>
        <VistaDesempeno />
      </RequiereDatos>
    </>
  );
}
