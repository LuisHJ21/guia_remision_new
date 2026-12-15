import { Check, ChevronsUpDown, Loader2, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cx } from './ui'

export interface ComboOption<T = unknown> {
  id: string
  text: string
  hint?: string
  data?: T
}

interface ComboboxProps<T> {
  id?: string
  describedBy?: string
  value: string
  /** Texto mostrado cuando la opción no está en la lista (búsqueda remota o datos cargados). */
  display?: string
  onChange: (option: ComboOption<T> | null) => void
  options?: ComboOption<T>[]
  /** Búsqueda remota: se llama con el texto escrito (debounce 300 ms). */
  load?: (q: string) => Promise<ComboOption<T>[]>
  minChars?: number
  placeholder?: string
  invalid?: boolean
  disabled?: boolean
  clearable?: boolean
}

const MAX_VISIBLE = 60

/** Select con búsqueda y navegación por teclado (reemplaza a select2). */
export function Combobox<T>({
  id,
  describedBy,
  value,
  display,
  onChange,
  options,
  load,
  minChars = load ? 3 : 0,
  placeholder = 'Seleccione',
  invalid,
  disabled,
  clearable = true,
}: ComboboxProps<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState<ComboOption<T>[]>([])
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const selected = options?.find((o) => o.id === value)
  const label = selected?.text ?? (value ? display || value : '')

  // Búsqueda remota con debounce
  useEffect(() => {
    if (!load || !open) return
    if (query.trim().length < minChars) {
      setRemote([])
      return
    }
    setLoading(true)
    const t = setTimeout(() => {
      load(query.trim())
        .then(setRemote)
        .catch(() => setRemote([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query, open, load, minChars])

  const filtered = useMemo(() => {
    if (load) return remote
    const q = query.trim().toUpperCase()
    const words = q.split(/\s+/).filter(Boolean)
    const res = words.length
      ? (options ?? []).filter((o) => words.every((w) => `${o.id} ${o.text}`.toUpperCase().includes(w)))
      : (options ?? [])
    return res.slice(0, MAX_VISIBLE)
  }, [options, remote, query, load])

  useEffect(() => setActive(0), [query, open])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  /** Cierra la lista; devuelve el foco al disparador para que teclado y lector no lo pierdan. */
  const close = (focus = true) => {
    setOpen(false)
    if (focus) requestAnimationFrame(() => trigger.current?.focus())
  }

  const pick = (o: ComboOption<T> | null) => {
    onChange(o)
    close()
    setQuery('')
  }

  const openList = () => {
    if (!disabled) setOpen(true)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[active]) pick(filtered[active])
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') {
      close(false)
    }
  }

  const listId = `${id}-list`
  const empty = load && query.trim().length < minChars ? `Escriba al menos ${minChars} caracteres` : 'Sin resultados'

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        id={id}
        type="button"
        data-empty={!value}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (['ArrowDown', 'Enter', ' '].includes(e.key) && !open) {
            e.preventDefault()
            openList()
          }
        }}
        className={cx('input flex items-center gap-2 text-left', clearable && value && !disabled && 'pr-12 desk:pr-9')}
      >
        <span className={cx('min-w-0 flex-1 truncate', !label && 'text-slate-500')}>{label || placeholder}</span>
        {!(clearable && value && !disabled) && <ChevronsUpDown className="size-4 shrink-0 text-slate-400" aria-hidden />}
      </button>
      {clearable && value && !disabled && (
        <button
          type="button"
          aria-label="Limpiar selección"
          onClick={() => pick(null)}
          className="absolute top-0 right-0 grid size-11 place-items-center rounded-r-lg text-slate-400 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none desk:top-1 desk:right-1 desk:size-8 desk:rounded-md"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}

      {open && (
        <div className="absolute z-40 mt-1 w-full sm:min-w-64 overflow-hidden rounded-lg bg-white shadow-[0_10px_30px_-6px_rgba(15,23,42,.22)]">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3">
            <Search className="size-4 text-slate-400" aria-hidden />
            <input
              ref={input}
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              role="combobox"
              aria-controls={listId}
              aria-expanded
              aria-activedescendant={filtered[active] ? `${listId}-${active}` : undefined}
              placeholder={load ? 'Buscar por nombre o número de documento…' : 'Buscar…'}
              className="h-11 w-full bg-transparent text-base outline-none desk:h-10 desk:text-sm placeholder:text-slate-500"
            />
            {loading && <Loader2 className="size-4 animate-spin text-slate-400" />}
          </div>
          <ul ref={list} id={listId} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 && !loading && <li className="px-3 py-6 text-center text-sm text-slate-500">{empty}</li>}
            {filtered.map((o, i) => (
              <li
                key={o.id + i}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={o.id === value}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                className={cx(
                  'flex cursor-pointer items-center gap-2 rounded-lg px-3 py-3 text-base desk:py-2 desk:text-sm',
                  i === active ? 'bg-brand-50 text-brand-900' : 'text-slate-700',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.text}</span>
                  {o.hint && <span className="block truncate text-xs text-slate-500">{o.hint}</span>}
                </span>
                {o.id === value && <Check className="size-4 shrink-0 text-brand-600" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
