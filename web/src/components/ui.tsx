import { Loader2, type LucideIcon } from 'lucide-react'
import {
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

type Variant = 'primary' | 'secondary' | 'outline' | 'soft' | 'ghost' | 'danger' | 'success' | 'warning'

const variants: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'bg-white text-slate-800 border border-slate-300 hover:border-slate-400 hover:bg-slate-50',
  outline: 'bg-white text-brand-800 border border-brand-300 shadow-xs hover:border-brand-600 hover:bg-brand-50',
  soft: 'bg-brand-100 text-brand-800 border border-brand-200 hover:bg-brand-200',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  success: 'bg-emerald-700 text-white hover:bg-emerald-800',
  warning: 'bg-amber-600 text-white hover:bg-amber-700',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const sizes = { sm: 'h-10 px-3 text-sm gap-1.5 desk:h-8 desk:text-xs', md: 'h-11 px-4 text-sm gap-2 desk:h-10', lg: 'h-12 px-6 text-base gap-2' }
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap transition-colors',
        'focus-visible:ring-3 focus-visible:ring-brand-500/30 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" aria-hidden />}
      {children}
    </button>
  )
}

interface FieldProps {
  label: string
  required?: boolean
  error?: string
  hint?: ReactNode
  className?: string
  children: (id: string, describedBy?: string) => ReactNode
}

/** Etiqueta + control + ayuda/error, accesible (aria-describedby). */
export function Field({ label, required, error, hint, className, children }: FieldProps) {
  const id = useId()
  const descId = error || hint ? `${id}-desc` : undefined
  return (
    <div data-required={required || undefined} className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-slate-800 desk:text-[13px]">
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-hidden>*</span>}
      </label>
      {children(id, descId)}
      {error ? (
        <p id={descId} className="text-sm font-medium text-rose-600 desk:text-xs">
          {error}
        </p>
      ) : (
        hint && (
          <p id={descId} className="text-sm text-pretty text-slate-500 desk:text-xs">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/** Convierte a mayúsculas mientras se escribe (los documentos SUNAT van en mayúsculas). */
export function Input({ uppercase = true, onChange, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { uppercase?: boolean }) {
  return (
    <input
      className={cx('input', uppercase && 'uppercase placeholder:normal-case', className)}
      onChange={(e) => {
        if (uppercase && e.target.type === 'text') e.target.value = e.target.value.toUpperCase()
        onChange?.(e)
      }}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('input pr-8', className)} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('input min-h-24 resize-y uppercase', className)} {...props} />
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <label className={cx('inline-flex min-h-11 cursor-pointer items-center gap-3 select-none desk:min-h-0', disabled && 'cursor-not-allowed opacity-60')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-11 rounded-full transition focus-visible:ring-3 focus-visible:ring-brand-500/30 focus-visible:outline-none',
          checked ? 'bg-brand-600' : 'bg-slate-300',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </button>
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </label>
  )
}

const badgeTones = {
  slate: 'bg-slate-100 text-slate-700',
  green: 'bg-emerald-50 text-emerald-800',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-rose-50 text-rose-700',
  blue: 'bg-brand-50 text-brand-800',
}
const dotTones = { slate: 'bg-slate-400', green: 'bg-emerald-600', amber: 'bg-amber-500', red: 'bg-rose-600', blue: 'bg-brand-600' }

/** Píldora de estado con punto de color (el color nunca va solo: siempre con texto). */
export function Badge({ tone = 'slate', children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', badgeTones[tone])}>
      <span className={cx('size-1.5 rounded-full', dotTones[tone])} aria-hidden />
      {children}
    </span>
  )
}

interface SectionProps {
  title: string
  description?: string
  /** Errores devueltos por la API en esta sección. */
  errorCount?: number
  actions?: ReactNode
  children: ReactNode
  id?: string
}

/** Sección del formulario; marca los errores devueltos por la API. */
export function Section({ title, description, errorCount = 0, actions, children, id }: SectionProps) {
  return (
    <section id={id} className={cx('scroll-mt-20 rounded-xl border bg-white', errorCount ? 'border-rose-300' : 'border-slate-200')}>
      <header className={cx('flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 sm:px-5', errorCount ? 'border-rose-200' : 'border-slate-200')}>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
        </div>
        {errorCount > 0 && <Badge tone="red">{errorCount} {errorCount === 1 ? 'error' : 'errores'}</Badge>}
        {actions}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx('size-5 animate-spin text-brand-600', className)} aria-label="Cargando" />
}
