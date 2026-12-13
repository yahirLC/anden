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
        descripcion="Conteo físico contra stock en sistema (MB52) por material y almacén. Una diferencia negativa es faltante: hay menos en piso que en SAP."
      />
      <RequiereDatos archivos={['stockSistema', 'conteoFisico']}>
        <VistaInventario />
      </RequiereDatos>
    </>
  );
}
