import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPendiente } from '@/components/comunes/vista-pendiente';

export const metadata: Metadata = { title: 'Proveedores y transportistas' };

export default function PaginaProveedores() {
  return (
    <>
      <EncabezadoPagina titulo="Proveedores y transportistas" descripcion="Cumplimiento y días promedio de retraso por proveedor y transportista." />
      <RequiereDatos archivos={['ordenesCompra', 'entregas']}>
        <VistaPendiente fase={4} />
      </RequiereDatos>
    </>
  );
}
