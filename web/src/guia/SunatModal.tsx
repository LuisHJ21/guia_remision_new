import { CheckCircle2, Circle, Clock, Loader2, RefreshCw, XCircle } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { ApiError } from '../api/client'
import { Modal } from '../components/Modal'
import { Button, cx } from '../components/ui'
import type { ResultadoTicket, TipoGuia } from '../types'
import { numeroVisible } from './model'

type Estado = 'pendiente' | 'activo' | 'ok' | 'error' | 'espera'
interface Paso {
  label: string
  estado: Estado
  detalle?: string
}

interface Props {
  open: boolean
  tipo: TipoGuia
  numguia: string
  /** Si viene, solo se consulta este ticket (guía ya enviada). */
  ticket?: string
  onClose: (resultado: ResultadoTicket | null) => void
}

const icono = {
  pendiente: <Circle className="size-5 text-slate-300" />,
  activo: <Loader2 className="size-5 animate-spin text-brand-600" />,
  ok: <CheckCircle2 className="size-5 text-emerald-600" />,
  error: <XCircle className="size-5 text-rose-600" />,
  espera: <Clock className="size-5 text-amber-500" />,
}

/** Envío a SUNAT paso a paso: XML firmado → envío (ticket) → consulta de estado. */
export function SunatModal({ open, tipo, numguia, ticket: ticketInicial, onClose }: Props) {
  const [pasos, setPasos] = useState<Paso[]>([])
  const [corriendo, setCorriendo] = useState(false)
  const [resultado, setResultado] = useState<ResultadoTicket | null>(null)
  const [error, setError] = useState('')
  const ticketRef = useRef(ticketInicial ?? '')

  const marcar = (i: number, estado: Estado, detalle?: string) =>
    setPasos((p) => p.map((x, j) => (j === i ? { ...x, estado, detalle } : x)))

  const consultar = useCallback(
    async (i: number) => {
      marcar(i, 'activo')
      const r = await api.consultarTicket(tipo, numguia, ticketRef.current)
      setResultado(r)
      marcar(i, r.estado === 'aceptado' ? 'ok' : r.estado === 'proceso' ? 'espera' : 'error', r.mensaje)
    },
    [tipo, numguia],
  )

  const ejecutar = useCallback(async () => {
    setCorriendo(true)
    setError('')
    setResultado(null)
    const soloTicket = !!ticketRef.current
    const base: Paso[] = soloTicket
      ? [{ label: `Consultar ticket ${ticketRef.current}`, estado: 'pendiente' }]
      : [
          { label: 'Generar y firmar XML', estado: 'pendiente' },
          { label: 'Enviar a SUNAT', estado: 'pendiente' },
          { label: 'Consultar estado', estado: 'pendiente' },
        ]
    setPasos(base)
    let actual = 0
    try {
      if (!soloTicket) {
        marcar(0, 'activo')
        const x = await api.generarXml(tipo, numguia)
        marcar(0, 'ok', x.mensaje)

        actual = 1
        marcar(1, 'activo')
        const e = await api.enviarGuia(tipo, numguia)
        ticketRef.current = e.ticket
        marcar(1, 'ok', `Ticket ${e.ticket}`)

        actual = 2
        await new Promise((r) => setTimeout(r, 1500)) // SUNAT necesita unos segundos para procesar
      }
      await consultar(actual)
    } catch (e) {
      marcar(actual, 'error')
      setError((e as ApiError).message)
    } finally {
      setCorriendo(false)
    }
  }, [tipo, numguia, consultar])

  useEffect(() => {
    if (open) {
      ticketRef.current = ticketInicial ?? ''
      ejecutar()
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const reintentarConsulta = async () => {
    setCorriendo(true)
    setError('')
    try {
      await consultar(pasos.length - 1)
    } catch (e) {
      marcar(pasos.length - 1, 'error')
      setError((e as ApiError).message)
    } finally {
      setCorriendo(false)
    }
  }

  const titulo = corriendo
    ? 'Enviando a SUNAT…'
    : resultado?.estado === 'aceptado'
      ? 'Guía aceptada por SUNAT'
      : resultado?.estado === 'proceso'
        ? 'Envío en proceso'
        : error || resultado
          ? 'El envío no se completó'
          : 'Envío a SUNAT'

  return (
    <Modal
      open={open}
      locked={corriendo}
      onClose={() => onClose(resultado)}
      title={titulo}
      description={`Guía ${numeroVisible(tipo, numguia)}`}
      size="md"
      footer={
        !corriendo && (
          <>
            {resultado?.estado === 'proceso' && (
              <Button variant="secondary" icon={RefreshCw} onClick={reintentarConsulta}>
                Consultar de nuevo
              </Button>
            )}
            <Button onClick={() => onClose(resultado)}>Aceptar</Button>
          </>
        )
      }
    >
      <ol className="space-y-1">
        {pasos.map((p, i) => (
          <li key={i} className={cx('flex gap-3 rounded-lg p-3', p.estado === 'activo' && 'bg-brand-50')}>
            <span className="mt-0.5">{icono[p.estado]}</span>
            <div className="min-w-0">
              <p className={cx('text-sm font-medium', p.estado === 'pendiente' ? 'text-slate-400' : 'text-slate-900')}>{p.label}</p>
              {p.detalle && <p className="text-sm text-slate-600">{p.detalle}</p>}
            </div>
          </li>
        ))}
      </ol>

      {error && <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm break-words text-rose-700">{error}</p>}

      {resultado?.error && (
        <div className="mt-4 space-y-1 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <p className="font-semibold">Error {resultado.error.numError}</p>
          {resultado.error.descripcion && <p>{resultado.error.descripcion}</p>}
          {resultado.error.detalle && <p className="text-rose-700/80">{resultado.error.detalle}</p>}
          <p className="pt-1 text-xs">
            {resultado.error.cdr ? 'Se generó CDR de respuesta.' : 'No se generó CDR.'}
            {resultado.estado === 'rechazado' && ' Corrija la guía y vuelva a enviarla.'}
          </p>
        </div>
      )}
    </Modal>
  )
}
