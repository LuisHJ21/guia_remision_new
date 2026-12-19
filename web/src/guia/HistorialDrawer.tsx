import { Eye, FileSearch, Pencil, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { ApiError } from '../api/client'
import { Modal } from '../components/Modal'
import { Badge, Button, Spinner, cx } from '../components/ui'
import { textoDe } from '../lib/catalogos'
import { useCatalogos } from '../lib/CatalogosContext'
import type { GuiaResumen, TipoGuia } from '../types'
import { numeroVisible } from './model'

type Filtro = 'todas' | 'pendientes' | 'ticket' | 'enviadas'
const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'pendientes', label: 'No enviadas' },
  { id: 'ticket', label: 'Con ticket' },
  { id: 'enviadas', label: 'Aceptadas' },
]
const POR_PAGINA = 20

interface Props {
  open: boolean
  tipo: TipoGuia
  onClose: () => void
  onEditar: (g: GuiaResumen) => void
  onVer: (g: GuiaResumen) => void
  /** Cambia para forzar recarga (ej. después de guardar o enviar). */
  version: number
}

const estadoDe = (g: GuiaResumen): Exclude<Filtro, 'todas'> => (g.enviado ? 'enviadas' : g.ticket ? 'ticket' : 'pendientes')

export function HistorialDrawer({ open, tipo, onClose, onEditar, onVer, version }: Props) {
  const { motivos } = useCatalogos()
  const [guias, setGuias] = useState<GuiaResumen[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [limite, setLimite] = useState(POR_PAGINA)

  const cargar = () => {
    setError('')
    setGuias(null)
    api.guias(tipo).then(setGuias).catch((e: ApiError) => setError(e.message))
  }

  useEffect(() => {
    if (open) cargar()
  }, [open, version]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setLimite(POR_PAGINA), [q, filtro])

  const filtradas = useMemo(() => {
    const t = q.trim().toUpperCase()
    return (guias ?? []).filter(
      (g) =>
        (filtro === 'todas' || estadoDe(g) === filtro) &&
        (!t || numeroVisible(g.tipo, g.numguia).includes(t) || (g.destinatario ?? '').toUpperCase().includes(t)),
    )
  }, [guias, q, filtro])

  const conteo = (f: Filtro) => (guias ?? []).filter((g) => f === 'todas' || estadoDe(g) === f).length

  return (
    <Modal
      open={open}
      onClose={onClose}
      drawer
      title={`Historial · ${tipo === 'T' ? 'Guías remitente' : 'Guías transportista'}`}
      description="Solo se muestran las guías registradas por su usuario."
    >
      <div className="sticky -top-5 z-10 -mx-4 -mt-5 space-y-3 border-b border-slate-100 bg-white px-4 pt-5 pb-3 sm:-mx-6 sm:px-6">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por N° de guía o destinatario"
            className="input pl-9"
            aria-label="Buscar guía"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={cx(
                'min-h-11 rounded-full px-3.5 text-sm font-medium transition desk:min-h-8 desk:text-xs',
                filtro === f.id ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {f.label} {guias && <span className="opacity-70">({conteo(f.id)})</span>}
            </button>
          ))}
          <Button variant="ghost" size="sm" icon={RefreshCw} onClick={cargar} className="ml-auto" aria-label="Recargar" />
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {!guias && !error && (
        <div className="grid h-40 place-items-center">
          <Spinner />
        </div>
      )}
      {guias && filtradas.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-slate-500">
          <FileSearch className="size-10 text-slate-300" />
          <p className="text-sm">{guias.length ? 'No hay guías que coincidan con la búsqueda.' : 'Aún no registra guías.'}</p>
        </div>
      )}

      <ul className="mt-3 divide-y divide-slate-100">
        {filtradas.slice(0, limite).map((g) => {
          const estado = estadoDe(g)
          return (
            <li key={g.tipo + g.numguia} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-slate-900">{numeroVisible(g.tipo, g.numguia)}</span>
                  {estado === 'enviadas' ? <Badge tone="green">Aceptada</Badge> : estado === 'ticket' ? <Badge tone="amber">Ticket pendiente</Badge> : <Badge>No enviada</Badge>}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {g.fechaEmision} · {g.tipo === 'T' ? textoDe(motivos, g.motivo) || g.motivo : 'Transportista'}
                  {g.destinatario && ` · ${g.destinatario}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                {estado === 'pendientes' && (
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => onEditar(g)} aria-label={`Editar ${g.numguia}`}>
                    Editar
                  </Button>
                )}
                <Button variant="secondary" size="sm" icon={Eye} onClick={() => onVer(g)} aria-label={`Ver ${g.numguia}`}>
                  {estado === 'ticket' ? 'Ver / ticket' : 'Ver'}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      {filtradas.length > limite && (
        <div className="py-4 text-center">
          <Button variant="secondary" onClick={() => setLimite((l) => l + POR_PAGINA)}>
            Mostrar más ({filtradas.length - limite} restantes)
          </Button>
        </div>
      )}
    </Modal>
  )
}
