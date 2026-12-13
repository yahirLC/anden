import type { Metadata } from 'next';
import { PantallaCarga } from '@/components/carga/pantalla-carga';

export const metadata: Metadata = { title: 'Datos de trabajo' };

export default function PaginaDatos() {
  return <PantallaCarga />;
}
