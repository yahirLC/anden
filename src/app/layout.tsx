import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import { AUTOR } from '@/lib/autor';
import { MarcoAplicacion } from '@/components/marco/marco-aplicacion';
import { ProveedorAnalisis } from '@/lib/estado/analisis-contexto';
import { ProveedorDatos } from '@/lib/estado/datos-contexto';
import './globals.css';

/** Una sola familia con eje de anchura: condensada en tablas, expandida en cifras y marca. */
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
});

export const metadata: Metadata = {
  title: { default: 'Andén · Torre de control', template: '%s · Andén' },
  authors: [{ name: AUTOR.nombre, url: AUTOR.linkedin ?? undefined }],
  description: 'Seguimiento de pedidos, OTIF y conciliación de inventarios a partir de exportaciones de SAP.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${archivo.variable} antialiased`}>
      <body>
        <ProveedorDatos>
          <ProveedorAnalisis>
            <MarcoAplicacion>{children}</MarcoAplicacion>
          </ProveedorAnalisis>
        </ProveedorDatos>
      </body>
    </html>
  );
}
