import { TriangleAlert } from 'lucide-react'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { ApiError } from '../api/client'
import { Button, Spinner } from '../components/ui'
import type { Catalogos } from '../types'

const Ctx = createContext<Catalogos>(null!)
export const useCatalogos = () => useContext(Ctx)

/** Carga los catálogos de la empresa antes de mostrar el formulario y avisa si alguno no tiene datos. */
export function CatalogosProvider({ children }: { children: ReactNode }) {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null)
  const [error, setError] = useState('')

  const cargar = () => {
    setError('')
    api.catalogos().then(setCatalogos).catch((e: ApiError) => setError(e.message))
  }
  useEffect(cargar, [])

  if (error) {
    return (
      <div role="alert" className="grid justify-items-center gap-4 py-16 text-center">
        <div>
          <p className="font-semibold text-slate-900">No se pudieron cargar los catálogos</p>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
        <Button variant="secondary" onClick={cargar}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (!catalogos) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner className="size-8" />
      </div>
    )
  }

  return (
    <Ctx.Provider value={catalogos}>
      {catalogos.vacios.length > 0 && (
        <div role="alert" className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 print:hidden">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" aria-hidden />
          <div>
            <p className="font-semibold">Hay catálogos sin datos</p>
            <p className="text-sm">{catalogos.vacios.join(', ')}. Comuníquese con sistemas para que los registre en la base de datos.</p>
          </div>
        </div>
      )}
      {children}
    </Ctx.Provider>
  )
}
