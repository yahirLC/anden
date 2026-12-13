import { Boxes, ChartColumn, LayoutGrid, TriangleAlert, Truck, type LucideIcon } from 'lucide-react';
import type { TipoArchivo } from '@/lib/datos/tipos';

export interface Seccion {
  ruta: string;
  titulo: string;
  icono: LucideIcon;
  /** Archivos sin los cuales la vista no puede calcularse. */
  requiere: TipoArchivo[];
}

export const SECCIONES: Seccion[] = [
  { ruta: '/', titulo: 'Resumen', icono: LayoutGrid, requiere: ['pedidos'] },
  { ruta: '/pedidos', titulo: 'Pedidos en riesgo', icono: TriangleAlert, requiere: ['pedidos'] },
  { ruta: '/proveedores', titulo: 'Proveedores y transportistas', icono: Truck, requiere: ['ordenesCompra', 'entregas'] },
  { ruta: '/inventario', titulo: 'Conciliación de inventario', icono: Boxes, requiere: ['stockSistema', 'conteoFisico'] },
  { ruta: '/causas', titulo: 'Causas de retraso', icono: ChartColumn, requiere: ['pedidos'] },
];

/** Para la pantalla de carga: qué vistas habilita cada archivo. */
export function vistasQueUsan(tipo: TipoArchivo): string[] {
  return SECCIONES.filter((s) => s.requiere.includes(tipo)).map((s) => s.titulo);
}
