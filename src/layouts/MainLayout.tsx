import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import logoColor from '../assets/brand/logo-color.png';
import logoWhite from '../assets/brand/logo-white.png';
import { getNavigationGroups } from '../app/navigation';
import { useTheme } from '../app/ThemeProvider';
import { useAuth } from '../features/auth/AuthProvider';
import { cn } from '../lib/cn';
import { PrivacyGate } from '../features/institutional/components/PrivacyGate';

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { theme, toggleTheme } = useTheme();
  const { profile, logout } = useAuth();
  const roleCodes = profile?.roles.map((role) => role.codigo) ?? [];
  const groups = getNavigationGroups(roleCodes);

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <img alt="Club Arte y Cultura" className="h-9 w-auto dark:hidden" src={logoColor} />
        <img alt="Club Arte y Cultura" className="hidden h-9 w-auto dark:block" src={logoWhite} />
        <p className="mt-3 text-[12px] font-bold tracking-[0.08em] text-brand uppercase">Académico</p>
      </div>
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group, index) => (
          <div className={index > 0 ? 'mt-5' : undefined} key={group.label ?? 'inicio'}>
            {group.label ? (
              <p className="mb-1.5 px-3 text-[11px] font-bold tracking-[0.08em] text-faint uppercase">{group.label}</p>
            ) : null}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    className={({ isActive }) => cn(
                      'relative flex h-9 items-center gap-3 rounded-md px-3 text-[14px] transition-colors',
                      isActive ? 'bg-brand-wash font-semibold text-brand' : 'text-ink-secondary hover:bg-brand-wash hover:text-brand',
                    )}
                    end={item.to === '/' || item.to === '/portal' || item.to === '/asistencia'}
                    onClick={onNavigate}
                    to={item.to}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r bg-brand" /> : null}
                        <item.icon aria-hidden="true" className="size-[18px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-5 py-4">
        <p className="truncate text-[13px] font-semibold text-ink">{profile?.nombreCompleto}</p>
        <p className="truncate text-[12px] text-ink-muted">{profile?.roles.map((role) => role.nombre).join(' · ')}</p>
        <div className="mt-2 flex items-center gap-3">
          <button className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink" onClick={logout} type="button">
            <LogOut aria-hidden="true" className="size-3.5" />
            Cerrar sesión
          </button>
          <button
            aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
            className="ml-auto rounded-md p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
            onClick={toggleTheme}
            type="button"
          >
            {theme === 'dark' ? <Sun aria-hidden="true" className="size-4" /> : <Moon aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const { profile } = useAuth();
  useEffect(() => {
    window.scrollTo(0, 0);
    // Título de la pestaña según la opción del menú más específica que coincide con la ruta.
    const items = getNavigationGroups(profile?.roles.map((role) => role.codigo) ?? []).flatMap((group) => group.items);
    const match = items
      .filter((item) => location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(`${item.to}/`)))
      .sort((a, b) => b.to.length - a.to.length)[0];
    document.title = match ? `${match.label} · SICAC` : 'SICAC · Club Arte y Cultura';
  }, [location.pathname, profile]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="min-h-dvh bg-canvas lg:pl-[248px]">
      <a className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-action focus:px-3 focus:py-2 focus:text-surface" href="#contenido">
        Ir al contenido
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>

      {menuOpen ? (
        <div aria-label="Menú" aria-modal="true" className="fixed inset-0 z-40 lg:hidden" role="dialog">
          <button aria-label="Cerrar menú" className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} type="button" />
          <aside className="absolute inset-y-0 left-0 w-[272px] bg-surface shadow-pop">
            <button
              aria-label="Cerrar menú"
              className="absolute top-4 right-3 rounded-md p-1.5 text-ink-muted hover:bg-subtle"
              onClick={() => setMenuOpen(false)}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      ) : null}

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button aria-label="Abrir navegación" className="-ml-1 rounded-md p-1.5 text-ink-secondary hover:bg-subtle" onClick={() => setMenuOpen(true)} type="button">
          <Menu aria-hidden="true" className="size-5" />
        </button>
        <img alt="" className="h-6 w-auto dark:hidden" src={logoColor} />
        <img alt="" className="hidden h-6 w-auto dark:block" src={logoWhite} />
      </header>

      <div className="min-w-0" id="contenido">
        <PrivacyGate><Outlet /></PrivacyGate>
      </div>
    </div>
  );
}
