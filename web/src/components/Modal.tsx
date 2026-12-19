import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cx } from './ui'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  /** Panel lateral derecho en lugar de diálogo centrado. */
  drawer?: boolean
  /** Impide cerrar con Esc / clic fuera (ej. mientras se envía a SUNAT). */
  locked?: boolean
}

// Con sm: para que ganen a max-w-none (en celular la hoja ocupa todo el ancho)
const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl', full: 'sm:max-w-[min(95vw,1100px)]' }

/** Diálogo nativo <dialog>: foco atrapado, Esc y backdrop gratis. */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', drawer, locked }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !locked) onClose()
      }}
      className={cx(
        'm-0 max-h-none max-w-none bg-transparent p-0 backdrop:bg-slate-900/50',
        drawer ? 'ml-auto h-dvh w-full sm:w-[560px]' : 'mx-auto mt-auto mb-0 w-full sm:my-auto sm:w-[calc(100%-2rem)]',
        !drawer && sizes[size],
      )}
    >
      {open && (
        <div
          className={cx(
            'flex flex-col overflow-hidden bg-white shadow-2xl',
            drawer ? 'h-full' : 'max-h-[92dvh] rounded-t-2xl sm:max-h-[90dvh] sm:rounded-2xl',
          )}
        >
          <header className="flex items-start gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-slate-900">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
            </div>
            {!locked && (
              <button
                type="button"
                onClick={onClose}
                className="-mr-2 rounded-lg p-2.5 text-slate-500 desk:p-2 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Cerrar"
              >
                <X className="size-5" />
              </button>
            )}
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
