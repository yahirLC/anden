'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Navegacion } from './navegacion';

/** Sidebar grafito fijo en escritorio; en celular, barra superior con menú deslizable. */
export function MarcoAplicacion({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const ruta = usePathname();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh bg-grafito md:block">
        <Navegacion />
      </aside>

      <header className="sticky top-0 z-30 flex h-13 items-center justify-between bg-grafito px-4 md:hidden">
        <span className="ancho-marca text-lg text-white">Andén</span>
        <Sheet open={menuAbierto} onOpenChange={setMenuAbierto}>
          <SheetTrigger className="-mr-2 rounded-sm p-2 text-white focus-visible:outline-2 focus-visible:outline-cobalto" aria-label="Abrir menú">
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 border-0 bg-grafito p-0 text-white [&>button]:text-white">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <Navegacion alNavegar={() => setMenuAbierto(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main className="min-w-0 px-4 pt-5 pb-10 md:px-7 md:pt-6">
        {/* Transición breve al cambiar de sección; se desactiva si el sistema pide reducir movimiento. */}
        <MotionConfig reducedMotion="user">
          <motion.div key={ruta} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </MotionConfig>
      </main>
    </div>
  );
}
