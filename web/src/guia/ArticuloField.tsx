import { useEffect, useState, type KeyboardEvent } from 'react'
import { api } from '../api'
import { Input, cx } from '../components/ui'
import type { ArticuloCatalogo } from '../types'

interface Props {
  id: string
  describedBy?: string
  value: string
  invalid?: boolean
  disabled?: boolean
  onChange: (descripcion: string) => void
  onPick: (a: ArticuloCatalogo) => void
}

/** Descripción de texto libre que sugiere artículos registrados; elegir uno es opcional. */
export function ArticuloField({ id, describedBy, value, invalid, disabled, onChange, onPick }: Props) {
  // Solo se busca lo que el usuario escribe, no los valores cargados de una guía o borrador
  const [query, setQuery] = useState('')
  const [opciones, setOpciones] = useState<ArticuloCatalogo[]>([])
  const [active, setActive] = useState(-1)
  const listId = `${id}-list`

  useEffect(() => {
    setOpciones([])
    setActive(-1)
    if (query.length < 3) return
    let vigente = true
    const t = setTimeout(() => {
      // Si la búsqueda falla, el campo sigue sirviendo como texto libre
      api.articulos(query).then((l) => vigente && setOpciones(l)).catch(() => {})
    }, 300)
    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [query])

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  const pick = (a: ArticuloCatalogo) => {
    onPick(a)
    setQuery('')
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!opciones.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, opciones.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, -1))
    } else if (e.key === 'Enter' && opciones[active]) {
      pick(opciones[active])
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      setQuery('')
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={opciones.length > 0}
        aria-controls={listId}
        aria-activedescendant={opciones[active] ? `${listId}-${active}` : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        autoComplete="off"
        value={value}
        maxLength={500}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value)
          setQuery(e.target.value.trim())
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setQuery('')}
      />
      {opciones.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Artículos registrados"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-lg bg-white p-1 shadow-[0_10px_30px_-6px_rgba(15,23,42,.22)]"
        >
          {opciones.map((a, i) => (
            <li
              key={a.codigo}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(a)}
              className={cx(
                'cursor-pointer rounded-lg px-3 py-3 text-base desk:py-2 desk:text-sm',
                i === active ? 'bg-brand-50 text-brand-900' : 'text-slate-700',
              )}
            >
              <span className="block">{a.descripcion}</span>
              <span className="block text-xs text-slate-500">{a.codigo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
