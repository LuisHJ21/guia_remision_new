import { ChevronDown, FileText, LogOut, Truck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { Button, cx } from '../components/ui'
import { Modal } from '../components/Modal'
import type { TipoGuia } from '../types'

const TABS: { tipo: TipoGuia; label: string; short: string; icon: typeof FileText }[] = [
  { tipo: 'T', label: 'Guía remitente', short: 'Remitente', icon: FileText },
  { tipo: 'V', label: 'Guía transportista', short: 'Transportista', icon: Truck },
]

export function AppShell({ tipo, onTipo, children }: { tipo: TipoGuia; onTipo: (t: TipoGuia) => void; children: ReactNode }) {
  const { user, logout } = useAuth()
  const [menu, setMenu] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const h = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menu])

  if (!user) return null
  const iniciales = user.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 short:static bg-brand-900 text-white print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex shrink-0 items-center gap-3">
            <img src={`${import.meta.env.BASE_URL}logos/${user.empresa.codigo}.png`} onError={(e) => (e.currentTarget.src = `${import.meta.env.BASE_URL}logo.png`)} alt="" className="size-9 shrink-0 rounded-lg bg-white object-contain p-1" />
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-semibold">{user.empresa.nombre}</p>
              <p className="text-xs text-brand-100/70">RUC {user.empresa.ruc}</p>
            </div>
            {!user.produccion && (
              <span
                title="Las guías se envían al entorno de prueba del OSE, no llegan a SUNAT"
                className="rounded-md bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950"
              >
                Desarrollo
              </span>
            )}
          </div>

          <nav className="ml-auto flex min-w-0 rounded-lg bg-white/10 p-1 sm:ml-6" aria-label="Tipo de guía">
            {TABS.map((t) => (
              <button
                key={t.tipo}
                onClick={() => onTipo(t.tipo)}
                aria-current={tipo === t.tipo ? 'page' : undefined}
                className={cx(
                  'flex min-w-0 items-center gap-2 rounded-md px-2.5 py-2.5 text-sm font-medium transition sm:px-3 desk:py-1.5',
                  tipo === t.tipo ? 'bg-white text-brand-900 shadow' : 'text-brand-100 hover:bg-white/10 hover:text-white',
                )}
              >
                <t.icon className="hidden size-4 min-[400px]:block" aria-hidden />
                <span className="hidden truncate md:inline">{t.label}</span>
                <span className="truncate md:hidden">{t.short}</span>
              </button>
            ))}
          </nav>

          <div ref={menuRef} className="relative shrink-0 sm:ml-auto">
            <button
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
              className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-white/10"
            >
              <span className="grid size-8 place-items-center rounded-full bg-brand-500 text-xs font-semibold">{iniciales}</span>
              <span className="hidden max-w-40 truncate text-sm lg:block">{user.nombre}</span>
              <ChevronDown className="hidden size-4 text-brand-100 lg:block" />
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-lg bg-white text-slate-700 shadow-[0_10px_30px_-6px_rgba(15,23,42,.22)]">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-slate-900">{user.nombre}</p>
                  <p className="truncate text-xs text-slate-500">{user.empresa.razon}</p>
                </div>
                <button
                  onClick={() => {
                    setMenu(false)
                    setConfirmar(true)
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50"
                >
                  <LogOut className="size-4" /> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-32 sm:px-6 lg:pb-12">{children}</main>

      <Modal
        open={confirmar}
        onClose={() => setConfirmar(false)}
        size="sm"
        title="¿Cerrar sesión?"
        description="Los datos no guardados del formulario se perderán."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmar(false)}>
              Cancelar
            </Button>
            <Button variant="danger" icon={LogOut} onClick={logout}>
              Cerrar sesión
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Podrá volver a ingresar con su usuario cuando lo necesite.</p>
      </Modal>
    </div>
  )
}
