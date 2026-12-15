import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { cx } from './ui'

type Tone = 'success' | 'error' | 'warning' | 'info'
interface Toast {
  id: number
  tone: Tone
  title: string
  message?: string
  action?: Accion
}
type Accion = { label: string; onClick: () => void }

const ToastCtx = createContext<(tone: Tone, title: string, message?: string, action?: Accion) => void>(() => {})

export const useToast = () => useContext(ToastCtx)

const icons = { success: CheckCircle2, error: XCircle, warning: TriangleAlert, info: Info }
const tones = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  warning: 'text-amber-500',
  info: 'text-brand-600',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const remove = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))

  const show = useCallback((tone: Tone, title: string, message?: string, action?: Accion) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-3), { id, tone, title, message, action }])
    setTimeout(() => remove(id), tone === 'error' || action ? 7000 : 4000)
  }, [])

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed top-20 right-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => {
          const Icon = icons[t.tone]
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto flex animate-[toast-in_.2s_ease-out] items-start gap-3 rounded-lg bg-white p-4 shadow-[0_10px_30px_-6px_rgba(15,23,42,.22)]"
            >
              <Icon className={cx('mt-0.5 size-5 shrink-0', tones[t.tone])} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                {t.message && <p className="mt-0.5 text-sm break-words text-slate-600">{t.message}</p>}
                {t.action && (
                  <button
                    onClick={() => {
                      t.action!.onClick()
                      remove(t.id)
                    }}
                    className="-mx-2 mt-1 min-h-10 rounded px-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 desk:min-h-8"
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button onClick={() => remove(t.id)} className="-m-2 rounded p-2 text-slate-500 hover:text-slate-700" aria-label="Cerrar aviso">
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
      <style>{'@keyframes toast-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'}</style>
    </ToastCtx.Provider>
  )
}
