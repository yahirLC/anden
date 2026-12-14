import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/comunes/encabezado-pagina';
import { RequiereDatos } from '@/components/comunes/requiere-datos';
import { VistaCausas } from '@/components/causas/vista-causas';

export const metadata: Metadata = { title: 'Causas de retraso' };

export default function PaginaCausas() {
  return (
    <>
      <EncabezadoPagina
        titulo="Causas de retraso"
        descripcion="Por qué llegan tarde los pedidos, y cuáles son las pocas causas que, si se atacan, resuelven la mayoría."
      />
      <RequiereDatos archivos={['pedidos']}>
        <VistaCausas />
      </RequiereDatos>
    </>
  );
}
