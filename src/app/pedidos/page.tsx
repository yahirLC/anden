import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPendiente } from '@/components/comunes/vista-pendiente';

export const metadata: Metadata = { title: 'Pedidos en riesgo' };

export default function PaginaPedidos() {
  return (
    <>
      <EncabezadoPagina titulo="Pedidos en riesgo" descripcion="Pedidos abiertos con semáforo y el motivo de cada alerta." />
      <RequiereDatos archivos={['pedidos']}>
        <VistaPendiente fase={3} />
      </RequiereDatos>
    </>
  );
}
