import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaPendiente } from '@/components/comunes/vista-pendiente';

export default function PaginaResumen() {
  return (
    <>
      <EncabezadoPagina titulo="Resumen de operación" descripcion="OTIF, entregas a tiempo y completas, exactitud de inventario y OCs vencidas contra meta." />
      <RequiereDatos archivos={['pedidos']}>
        <VistaPendiente fase={3} />
      </RequiereDatos>
    </>
  );
}
