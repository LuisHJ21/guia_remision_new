import { Save, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { ApiError } from '../api/client'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { Button, Field, Input, Select } from '../components/ui'
import { TIPOS_PROVEEDOR, tiposDocForm } from '../lib/catalogos'
import { useCatalogos } from '../lib/CatalogosContext'
import type { Entidad, Errores } from '../types'

interface Props {
  open: boolean
  tipoProveedor: string
  onClose: () => void
  onCreated: (e: Entidad) => void
}

const vacio = { tipoDoc: '', nroDoc: '', nombre: '', tipoProveedor: '06' }

/** Registro rápido de entidad (cliente/proveedor/transportista) con consulta DNI/RUC. */
export function ProveedorModal({ open, tipoProveedor, onClose, onCreated }: Props) {
  const toast = useToast()
  const { tiposDoc } = useCatalogos()
  const [d, setD] = useState(vacio)
  const [errors, setErrors] = useState<Errores>({})
  const [buscando, setBuscando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (open) {
      setD({ ...vacio, tipoProveedor })
      setErrors({})
      setAviso('')
    }
  }, [open, tipoProveedor])

  const set = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }))

  const consultar = async () => {
    setErrors({})
    setAviso('')
    if (!/^\d{8}$|^\d{11}$/.test(d.nroDoc)) {
      setErrors({ nroDoc: 'Ingrese un DNI (8 dígitos) o RUC (11 dígitos) para consultar' })
      return
    }
    setBuscando(true)
    try {
      const r = await api.documento(d.nroDoc)
      if (r.existe) {
        setAviso(`Esta entidad ya está registrada: ${r.nombre}. Búsquela en el selector.`)
      } else {
        setD((x) => ({ ...x, nombre: r.nombre.toUpperCase(), tipoDoc: r.tipoDoc }))
      }
    } catch (e) {
      setAviso((e as ApiError).message)
    } finally {
      setBuscando(false)
    }
  }

  const guardar = async () => {
    setGuardando(true)
    setErrors({})
    try {
      const r = await api.crearProveedor(d)
      toast('success', r.mensaje, d.nombre)
      if (r.entidad) onCreated(r.entidad)
      onClose()
    } catch (e) {
      const err = e as ApiError
      setErrors(err.errors)
      if (!Object.keys(err.errors).length) setAviso(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva entidad"
      description="Registre un cliente, proveedor o transportista. Consulte el DNI/RUC para autocompletar el nombre."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={Save} loading={guardando} onClick={guardar}>
            Guardar entidad
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="N° de documento" required error={errors.nroDoc} hint="DNI u RUC: presione Enter o la lupa para consultar">
          {(id, desc) => (
            <div className="flex gap-2">
              <Input
                id={id}
                aria-describedby={desc}
                aria-invalid={!!errors.nroDoc}
                value={d.nroDoc}
                maxLength={15}
                inputMode="numeric"
                onChange={(e) => set('nroDoc', e.target.value.replace(/[^A-Za-z0-9-]/g, '').toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), consultar())}
              />
              <Button variant="secondary" icon={Search} loading={buscando} onClick={consultar} aria-label="Consultar documento" />
            </div>
          )}
        </Field>
        <Field label="Tipo de documento" required error={errors.tipoDoc}>
          {(id, desc) => (
            <Select id={id} aria-describedby={desc} aria-invalid={!!errors.tipoDoc} value={d.tipoDoc} onChange={(e) => set('tipoDoc', e.target.value)}>
              <option value="">Seleccione</option>
              {tiposDocForm(tiposDoc).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.text}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Nombre o razón social" required error={errors.nombre} className="sm:col-span-2">
          {(id, desc) => (
            <Input id={id} aria-describedby={desc} aria-invalid={!!errors.nombre} value={d.nombre} maxLength={250} onChange={(e) => set('nombre', e.target.value)} />
          )}
        </Field>
        <Field label="Tipo de entidad" required error={errors.tipoProveedor} className="sm:col-span-2">
          {(id, desc) => (
            <Select id={id} aria-describedby={desc} value={d.tipoProveedor} onChange={(e) => set('tipoProveedor', e.target.value)}>
              {TIPOS_PROVEEDOR.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.text}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {aviso && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{aviso}</p>}
    </Modal>
  )
}
