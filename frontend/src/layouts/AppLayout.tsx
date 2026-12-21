import { useState } from 'react'
import { BookOpen, Building2, Fingerprint, KeyRound, LayoutTemplate, LogOut, Menu, Sparkles, Users } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CompanyLogo } from '@/features/organization/CompanyLogo'
import { API_URL } from '@/lib/api'
import { ROLE_LABELS, initials } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth.store'
import { NAV_ITEMS, groupItems, isCurrent, navTabClass, type NavItem } from './nav'
import { NavGroup } from './NavGroup'
import { NavIcon } from './NavIcon'
import { ThemePicker } from './ThemePicker'

/** Header azul con pestañas por módulo (como la demo) y el contenido debajo. */
export function AppLayout() {
  const user = useAuthStore((s) => s.user)!
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [menuOpen, setMenuOpen] = useState(false)

  const can = (module: NavItem['module']) =>
    user.role === 'admin' || user.permissions?.[module]?.view === true
  const items = NAV_ITEMS.filter((item) => can(item.module))
  const sections = groupItems(items)
  const current = items.find((item) => isCurrent(item, location.pathname))

  const signOut = () => {
    logout()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-header text-white shadow-[0_2px_8px_rgba(16,24,40,.12)] dark:shadow-[0_1px_0_var(--border)]">
        <div className="flex h-16 items-center gap-5 px-[clamp(16px,3vw,32px)]">
          <NavLink to="/" className="flex-none">
            <CompanyLogo />
          </NavLink>

          <nav className="ml-3 hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] xl:flex">
            {sections.map(({ group, items }) =>
              group ? (
                <NavGroup key={group} label={group} items={items} />
              ) : (
                items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => navTabClass(isActive)}>
                    {item.label}
                  </NavLink>
                ))
              ),
            )}
          </nav>

          <div className="min-w-0 flex-1 truncate text-sm font-semibold text-white/85 xl:hidden">
            {current?.label}
          </div>
          <button
            aria-label="Menú"
            onClick={() => setMenuOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-[10px] border border-white/35 xl:hidden"
          >
            <Menu className="size-[18px]" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Cuenta"
              className="size-[38px] flex-none rounded-full border-2 border-white/35 bg-brand-soft text-[13px] font-bold text-brand-dark"
            >
              {initials(user.name)}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[270px] rounded-[14px] p-0">
              <DropdownMenuLabel className="flex flex-col gap-0.5 px-4 py-3.5 font-normal">
                <span className="font-bold text-foreground">{user.name}</span>
                <span className="text-[13px] break-all text-muted-foreground">{user.email}</span>
                <span className="mt-1.5 self-start rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                  {ROLE_LABELS[user.role]}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="m-0" />
              <ThemePicker />
              <DropdownMenuSeparator className="m-0" />
              {can('users') && (
                <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/users')}>
                  <Users className="size-4" /> Usuarios y permisos
                </DropdownMenuItem>
              )}
              {user.role === 'admin' && (
                <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/company')}>
                  <Building2 className="size-4" /> Mi empresa
                </DropdownMenuItem>
              )}
              {user.role === 'admin' && (
                <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/quote-templates')}>
                  <LayoutTemplate className="size-4" /> Plantillas de cotización
                </DropdownMenuItem>
              )}
              {user.role === 'admin' && (
                <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/api-keys')}>
                  <KeyRound className="size-4" /> API Keys
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/security')}>
                <Fingerprint className="size-4" /> Seguridad y passkeys
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2.5 px-4 py-3" onClick={() => navigate('/connections')}>
                <Sparkles className="size-4" /> Conectar asistentes de IA
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="gap-2.5 px-4 py-3">
                <a href={`${API_URL}/api/docs`} target="_blank" rel="noreferrer">
                  <BookOpen className="size-4" /> Documentación de la API
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="m-0" />
              <DropdownMenuItem variant="destructive" className="gap-2.5 px-4 py-3" onClick={signOut}>
                <LogOut className="size-4" /> Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {menuOpen && (
          <div className="grid max-h-[calc(100dvh-4rem)] grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-1 overflow-y-auto border-t border-white/15 px-[clamp(12px,3vw,28px)] pt-2 pb-4 xl:hidden">
            {sections.map(({ group, items }) => (
              <div
                key={group ?? items[0].to}
                className={cn(group ? 'col-span-full my-1 grid grid-cols-[inherit] gap-1 border-y border-white/15 py-2' : 'contents')}
              >
                {group && <p className="col-span-full px-2.5 pt-1 text-xs font-semibold tracking-wide text-white/70 uppercase">{group}</p>}
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-12 items-center gap-3 rounded-[10px] px-2.5 py-2 text-[15px]',
                        isActive ? 'bg-white/18 font-semibold' : 'text-white/90',
                      )
                    }
                  >
                    <NavIcon item={item} />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto flex max-w-[1720px] flex-col gap-5 p-[clamp(16px,3vw,32px)]">
        <Outlet />
      </main>
    </div>
  )
}
