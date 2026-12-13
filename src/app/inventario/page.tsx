import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPendiente } from '@/components/comunes/vista-pendiente';

export const metadata: Metadata = { title: 'Conciliación de inventario' };

export default function PaginaInventario() {
  return (
    <>
      <EncabezadoPagina titulo="Conciliación de inventario" descripcion="Diferencias entre conteo físico y sistema, en cantidad y valor." />
      <RequiereDatos archivos={['stockSistema', 'conteoFisico']}>
        <VistaPendiente fase={4} />
      </RequiereDatos>
    </>
  );
}
