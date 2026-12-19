import { CircleHelp, Lock, Package, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Combobox } from '../components/Combobox'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { Button, Field, Input, cx } from '../components/ui'
import { useCatalogos } from '../lib/CatalogosContext'
import type { Articulo, Errores } from '../types'
import { ArticuloField } from './ArticuloField'
import { nuevoArticulo } from './model'

interface Props {
  items: Articulo[]
  onChange: (items: Articulo[]) => void
  errors: Errores
  requiereDam: boolean
  disabled?: boolean
}

const num = (v: string) => Number.parseFloat(v) || 0
const fmt = (n: number) => n.toLocaleString('es-PE', { maximumFractionDigits: 3 })

export function ItemsEditor({ items, onChange, errors, requiereDam, disabled }: Props) {
  const [ayudaDam, setAyudaDam] = useState(false)
  const toast = useToast()
  const { unidades } = useCatalogos()
  const unidadOpts = useMemo(() => unidades.map((u) => ({ id: u.id, text: `${u.id} · ${u.text}` })), [unidades])

  const setMany = (i: number, cambios: Partial<Articulo>) =>
    onChange(items.map((a, j) => (j === i ? { ...a, ...cambios } : a)))
  const set = (i: number, k: keyof Articulo, v: string) => setMany(i, { [k]: v })

  const totales = useMemo(
    () => ({ bultos: items.reduce((s, a) => s + num(a.bultositem), 0), cantidad: items.reduce((s, a) => s + num(a.cantidad), 0) }),
    [items],
  )

  const err = (i: number, k: string) => errors[`articulos.${i}.${k}`]

  return (
    <div className="space-y-4">
      {errors.articulos && <p className="rounded-md bg-rose-50 p-3 text-sm font-medium text-rose-700">{errors.articulos}</p>}

      {items.map((a, i) => (
        <div key={a.key} className={cx(i > 0 && 'border-t border-slate-200 pt-4')}>
          <div className="mb-3 flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className={cx('text-sm font-semibold', Object.keys(errors).some((k) => k.startsWith(`articulos.${i}.`)) ? 'text-rose-700' : 'text-slate-900')}>
              Bien {i + 1}
            </h3>
            {a.bd && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                <Lock className="size-3" /> Registrado · no se puede quitar
              </span>
            )}
            {!a.bd && items.length > 1 && !disabled && (
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                className="ml-auto text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => {
                  // shortcut: deshacer restaura la lista del momento de quitar; descarta ediciones hechas en esos segundos
                  onChange(items.filter((_, j) => j !== i))
                  toast('info', `Bien ${i + 1} quitado`, a.descripcion || undefined, { label: 'Deshacer', onClick: () => onChange(items) })
                }}
                aria-label={`Eliminar bien ${i + 1}`}
              >
                Quitar
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-6 xl:grid-cols-12">
            <Field label="Código" required error={err(i, 'codigo')} className="sm:col-span-2 xl:col-span-2">
              {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={!!err(i, 'codigo')} value={a.codigo} maxLength={12} disabled={disabled} onChange={(e) => set(i, 'codigo', e.target.value)} />}
            </Field>
            <Field label="Descripción" required error={err(i, 'descripcion')} className="sm:col-span-4 xl:col-span-10">
              {(id, d) => <ArticuloField id={id} describedBy={d} invalid={!!err(i, 'descripcion')} value={a.descripcion} disabled={disabled} onChange={(v) => set(i, 'descripcion', v)} onPick={(o) => setMany(i, { codigo: o.codigo, descripcion: o.descripcion.toUpperCase() })} />}
            </Field>

            <Field label="Bultos" required error={err(i, 'bultositem')} className="sm:col-span-2 xl:col-span-2">
              {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={!!err(i, 'bultositem')} type="number" min="0" step="any" inputMode="decimal" value={a.bultositem} disabled={disabled} onChange={(e) => set(i, 'bultositem', e.target.value)} />}
            </Field>
            <Field label="U.M. bultos" className="sm:col-span-4 xl:col-span-3">
              {(id, d) => <Combobox id={id} describedBy={d} value={a.unidad2} options={unidadOpts} disabled={disabled} onChange={(o) => set(i, 'unidad2', o?.id ?? '')} />}
            </Field>
            <Field label="Cantidad / peso" required error={err(i, 'cantidad')} className="sm:col-span-2 xl:col-span-2">
              {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={!!err(i, 'cantidad')} type="number" min="0" step="any" inputMode="decimal" value={a.cantidad} disabled={disabled} onChange={(e) => set(i, 'cantidad', e.target.value)} />}
            </Field>
            <Field label="U.M. cantidad" required error={err(i, 'unidad')} className={cx('sm:col-span-4', requiereDam ? 'xl:col-span-2' : 'xl:col-span-5')}>
              {(id, d) => <Combobox id={id} describedBy={d} value={a.unidad} options={unidadOpts} invalid={!!err(i, 'unidad')} disabled={disabled} onChange={(o) => set(i, 'unidad', o?.id ?? '')} />}
            </Field>
            {requiereDam && (
              <Field
                label="DAM / DS"
                required
                error={err(i, 'dam')}
                className="sm:col-span-6 xl:col-span-3"
                hint={
                  <button type="button" onClick={() => setAyudaDam(true)} className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                    <CircleHelp className="size-3" /> Formato: 1/123-2024-10-123456
                  </button>
                }
              >
                {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={!!err(i, 'dam')} value={a.dam} maxLength={25} placeholder="serie/aduana-año-régimen-número" disabled={disabled} onChange={(e) => set(i, 'dam', e.target.value)} />}
              </Field>
            )}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button variant="secondary" icon={Plus} disabled={disabled} onClick={() => onChange([...items, nuevoArticulo()])}>
          Agregar bien
        </Button>
        <div className="ml-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Package className="size-4 text-slate-400" /> Bultos: <strong className="text-slate-900 tabular-nums">{fmt(totales.bultos)}</strong>
          </span>
          <span>
            Cantidad total: <strong className="text-slate-900 tabular-nums">{fmt(totales.cantidad)}</strong>
          </span>
        </div>
      </div>

      <Modal open={ayudaDam} onClose={() => setAyudaDam(false)} title="Código DAM o DS" size="md">
        <div className="space-y-4 text-sm text-slate-700">
          <p>
            Obligatorio por cada bien cuando el motivo es <strong>Importación (08)</strong> o <strong>Exportación (09)</strong>. Formato:
            <code className="ml-1 rounded bg-slate-100 px-1.5 py-0.5">serie/aduana-año-régimen-número</code>
          </p>
          <div className="overflow-x-auto"><table className="w-full min-w-md text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="py-1">Operación</th>
                <th>Documento</th>
                <th>Régimen</th>
                <th>Ejemplo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-1.5">Importación</td><td>50 · DAM</td><td>10</td><td className="font-mono">1/123-2024-10-123456</td></tr>
              <tr><td className="py-1.5">Importación</td><td>52 · DS</td><td>18</td><td className="font-mono">1/123-2024-18-123456</td></tr>
              <tr><td className="py-1.5">Exportación</td><td>50 · DAM</td><td>40</td><td className="font-mono">1/123-2024-40-123456</td></tr>
              <tr><td className="py-1.5">Exportación</td><td>52 · DS</td><td>48</td><td className="font-mono">1/123-2024-48-123456</td></tr>
            </tbody>
          </table></div>
          <p className="text-xs text-slate-500">La serie admite hasta 4 dígitos. También debe registrar el documento relacionado DAM (50) o DS (52).</p>
        </div>
      </Modal>
    </div>
  )
}
