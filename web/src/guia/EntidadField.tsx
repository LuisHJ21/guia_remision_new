import { useCallback } from 'react'
import { api } from '../api'
import { Combobox, type ComboOption } from '../components/Combobox'
import { Field } from '../components/ui'
import { siglaDoc } from '../lib/catalogos'
import type { Entidad } from '../types'

interface Props {
  label: string
  required?: boolean
  error?: string
  hint?: string
  value: { codigo: string; tipoDoc: string; nroDoc: string; nombre: string }
  onChange: (e: Entidad | null) => void
  disabled?: boolean
}

const opcion = (e: Entidad): ComboOption<Entidad> => ({
  id: e.codigo,
  text: e.nombre,
  hint: `${siglaDoc(e.tipoDoc)} ${e.nroDoc}${e.extranjero ? ' · Extranjero' : ''}`,
  data: e,
})

/** Selector de entidad con búsqueda remota. */
export function EntidadField({ label, required, error, hint, value, onChange, disabled }: Props) {
  const load = useCallback((q: string) => api.proveedores(q).then((l) => l.map(opcion)), [])
  const display = value.nroDoc ? `${siglaDoc(value.tipoDoc)} ${value.nroDoc} · ${value.nombre}` : ''

  return (
    <Field label={label} required={required} error={error} hint={hint}>
      {(id, desc) => (
        <Combobox<Entidad>
          id={id}
          describedBy={desc}
          value={value.codigo || value.nroDoc}
          display={display}
          load={load}
          invalid={!!error}
          disabled={disabled}
          placeholder="Nombre o N° de documento"
          onChange={(o) => onChange(o?.data ?? null)}
        />
      )}
    </Field>
  )
}
