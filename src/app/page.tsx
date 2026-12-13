import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { DescripcionResumen } from '@/components/resumen/descripcion-resumen';
import { VistaResumen } from '@/components/resumen/vista-resumen';

export default function PaginaResumen() {
  return (
    <>
      <EncabezadoPagina titulo="Resumen de operación" descripcion={<DescripcionResumen />} />
      <RequiereDatos archivos={['pedidos']}>
        <VistaResumen />
      </RequiereDatos>
    </>
  );
}
