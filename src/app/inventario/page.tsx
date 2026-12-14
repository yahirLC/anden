import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaInventario } from '@/components/inventario/vista-inventario';

export const metadata: Metadata = { title: 'Conciliación de inventario' };

export default function PaginaInventario() {
  return (
    <>
      <EncabezadoPagina
        titulo="Conciliación de inventario"
        descripcion="Compara lo que se contó en piso contra lo que dice SAP (MB52), y te dice qué materiales volver a contar."
      />
      <RequiereDatos archivos={['stockSistema', 'conteoFisico']}>
        <VistaInventario />
      </RequiereDatos>
    </>
  );
}
