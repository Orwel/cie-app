'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BedDouble, CalendarDays, Home, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';

const NAV = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/airbnbs', label: 'Airbnbs', icon: BedDouble },
  { href: '/reservas', label: 'Lavadora', icon: CalendarDays },
  { href: '/limpieza', label: 'Limpieza', icon: Sparkles },
];

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

/** Logo oficial (firma "Cc" + CIELOCANTO) en blanco. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`flex shrink-0 items-center ${className}`} aria-label="Cielocanto, inicio">
      <Image
        src="/brand/cielocanto-horizontal-blanco.png"
        alt="Cielocanto"
        width={720}
        height={201}
        priority
        className="h-8 w-auto sm:h-9"
      />
    </Link>
  );
}

/**
 * Marco común de la app: cabecera en escritorio y barra de pestañas abajo en móvil.
 * `hideTabs` se usa en flujos de pantalla completa (por ejemplo, el checklist).
 */
export default function AppShell({ children, hideTabs = false }: { children: ReactNode; hideTabs?: boolean }) {
  const pathname = usePathname() ?? '/';

  return (
    <div className="min-h-[100dvh] bg-noche text-crema">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-noche/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-6">
          <Logo />
          <nav className="glass hidden items-center gap-1 p-1 md:flex" aria-label="Principal">
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`rounded-xl px-4 py-2 text-[12px] uppercase tracking-[0.18em] transition ${
                  isActive(pathname, href) ? 'bg-white/10 text-crema' : 'text-gris hover:text-crema'
                }`}
              >
                {label === 'Lavadora' ? 'Lavadoras' : label}
              </Link>
            ))}
            <Link
              href="/blog"
              className={`rounded-xl px-4 py-2 text-sm transition ${
                isActive(pathname, '/blog') ? 'bg-white/10 text-crema' : 'text-gris hover:text-crema'
              }`}
            >
              Blog
            </Link>
          </nav>
          <Link href="/reservas" className="btn-ambar hidden min-h-[40px] text-sm md:inline-flex">
            Reservar lavadora
          </Link>
        </div>
      </header>

      <main className={hideTabs ? '' : 'pb-28 md:pb-0'}>{children}</main>

      {!hideTabs && (
        <nav
          className="glass fixed inset-x-3 bottom-3 z-40 flex justify-around bg-noche-2/90 py-2 backdrop-blur-md pb-safe md:hidden"
          aria-label="Pestañas"
        >
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-w-[64px] flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium ${
                  active ? 'text-ambar' : 'text-gris'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={22} strokeWidth={1.8} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
