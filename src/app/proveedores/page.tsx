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
        descripcion="Ranking de cumplimiento, del más bajo al más alto, y días promedio de retraso. Al transportista solo se le mide el tránsito: un embarque tardío por planta no se le carga."
      />
      <RequiereDatos archivos={['ordenesCompra', 'entregas']}>
        <VistaDesempeno />
      </RequiereDatos>
    </>
  );
}
