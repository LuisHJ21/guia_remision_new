import { Eye, EyeOff, TriangleAlert } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import { ApiError } from '../api/client'
import { Button, Field, Input, Select } from '../components/ui'
import type { Errores } from '../types'
import { useAuth } from './AuthContext'

export function LoginPage() {
  const { login, expired } = useAuth()
  const [empresas, setEmpresas] = useState<{ codigo: string; nombre: string }[]>([])
  const [empresa, setEmpresa] = useState(localStorage.getItem('gre_empresa') ?? '')
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [ver, setVer] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(expired ? 'Su sesión caducó. Vuelva a iniciar sesión.' : '')
  const [errors, setErrors] = useState<Errores>({})

  useEffect(() => {
    api.empresas().then((l) => {
      setEmpresas(l)
      // Sin empresa válida guardada, se elige la primera de la lista.
      setEmpresa((act) => (l.some((e) => e.codigo === act) ? act : (l[0]?.codigo ?? '')))
    }).catch((e: ApiError) => setError(e.message))
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setErrors({})
    try {
      await login(empresa, usuario, password)
    } catch (err) {
      const e = err as ApiError
      setError(e.message)
      setErrors(e.errors)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" noValidate>
        <div className="flex items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="" className="h-10 w-auto" />
          <h1 className="text-xl font-semibold text-slate-900">Iniciar sesión</h1>
        </div>

        {error && (
          <div role="alert" className="mt-6 flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <Field label="Empresa" required error={errors.empresa}>
            {(id, d) => (
              <Select id={id} aria-describedby={d} aria-invalid={!!errors.empresa} value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
                <option value="">Seleccione empresa</option>
                {empresas.map((e) => (
                  <option key={e.codigo} value={e.codigo}>
                    {e.nombre}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field label="Usuario" required error={errors.usuario}>
            {(id, d) => (
              <Input
                id={id}
                aria-describedby={d}
                aria-invalid={!!errors.usuario}
                uppercase={false}
                autoComplete="username"
                autoFocus
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
              />
            )}
          </Field>

          <Field label="Contraseña" required error={errors.password}>
            {(id, d) => (
              <div className="relative">
                <Input
                  id={id}
                  aria-describedby={d}
                  aria-invalid={!!errors.password}
                  uppercase={false}
                  type={ver ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setVer(!ver)}
                  className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-2.5 text-slate-500 hover:text-slate-700 desk:p-1.5"
                  aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            )}
          </Field>
        </div>

        <Button type="submit" size="lg" loading={loading} className="mt-6 w-full">
          Ingresar
        </Button>
      </form>
    </main>
  )
}
