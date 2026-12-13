import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NoEncontrada() {
  return (
    <section className="rounded-md border border-borde bg-white px-6 py-8 md:px-8 md:py-10">
      <h1 className="ancho-titulo text-lg font-semibold">Esta página no existe</h1>
      <p className="mt-1.5 max-w-[60ch] text-sm text-acero">Revisa la dirección o vuelve al resumen de operación.</p>
      <Button asChild className="mt-5">
        <Link href="/">Ir al resumen</Link>
      </Button>
    </section>
  );
}
