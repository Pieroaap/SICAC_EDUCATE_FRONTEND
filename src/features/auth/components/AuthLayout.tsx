import type { ReactNode } from 'react';
import logoColor from '../../../assets/brand/logo-color.png';
import logoWhite from '../../../assets/brand/logo-white.png';

/** Ingreso sobrio, igual que en Finanzas: el formulario es lo único importante. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[400px]">
        <img alt="Club Arte y Cultura" className="mb-10 h-11 w-auto dark:hidden" src={logoColor} />
        <img alt="Club Arte y Cultura" className="mb-10 hidden h-11 w-auto dark:block" src={logoWhite} />
        {children}
        <p className="mt-10 text-[12px] text-ink-muted">© {new Date().getFullYear()} Club Arte y Cultura</p>
      </div>
    </main>
  );
}
