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
        descripcion="Pareto de las causas registradas en los pedidos entregados tarde. Separa las pocas causas que explican la mayoría de los incumplimientos de las muchas que pesan poco."
      />
      <RequiereDatos archivos={['pedidos']}>
        <VistaCausas />
      </RequiereDatos>
    </>
  );
}
