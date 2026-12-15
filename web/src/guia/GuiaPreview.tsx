import { Pencil, Printer, RefreshCw, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Modal } from '../components/Modal'
import { Badge, Button, Spinner } from '../components/ui'
import type { GuiaDetalle, ResultadoTicket, TipoGuia } from '../types'
import { GuiaPrint } from './GuiaPrint'
import { numeroVisible } from './model'
import { SunatModal } from './SunatModal'

interface Props {
  guia: { tipo: TipoGuia; numguia: string } | null
  onClose: () => void
  onEditar: (d: GuiaDetalle) => void
  /** Se llama cuando cambia el estado en SUNAT (para refrescar historial / formulario). */
  onEstado: (r: ResultadoTicket | null) => void
}

/** Vista previa imprimible + acciones de envío a SUNAT. */
export function GuiaPreview({ guia, onClose, onEditar, onEstado }: Props) {
  const { user } = useAuth()
  const [detalle, setDetalle] = useState<GuiaDetalle | null>(null)
  const [error, setError] = useState('')
  const [sunat, setSunat] = useState<'enviar' | 'ticket' | null>(null)

  const cargar = () => {
    if (!guia) return
    setDetalle(null)
    setError('')
    api.guia(guia.tipo, guia.numguia).then(setDetalle).catch((e: ApiError) => setError(e.message))
  }
  useEffect(cargar, [guia]) // eslint-disable-line react-hooks/exhaustive-deps

  const editable = detalle && !detalle.enviado && !detalle.ticket

  return (
    <>
      <Modal
        open={!!guia}
        onClose={onClose}
        size="full"
        title={
          <span className="flex flex-wrap items-center gap-2">
            Guía {guia && numeroVisible(guia.tipo, guia.numguia)}
            {detalle &&
              (detalle.enviado ? <Badge tone="green">Aceptada por SUNAT</Badge> : detalle.ticket ? <Badge tone="amber">Ticket pendiente</Badge> : <Badge>No enviada</Badge>)}
          </span>
        }
        description="Revise la guía antes de enviarla. Puede imprimirla o guardarla como PDF."
        footer={
          detalle && (
            <>
              {editable && (
                <Button variant="secondary" icon={Pencil} onClick={() => onEditar(detalle)} className="mr-auto">
                  Editar
                </Button>
              )}
              <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
                Imprimir / PDF
              </Button>
              {editable && (
                <Button variant="success" icon={Send} onClick={() => setSunat('enviar')}>
                  Enviar a SUNAT
                </Button>
              )}
              {!detalle.enviado && detalle.ticket && (
                <Button variant="warning" icon={RefreshCw} onClick={() => setSunat('ticket')}>
                  Consultar ticket
                </Button>
              )}
            </>
          )
        }
      >
        <div className="-mx-4 -my-5 min-h-60 overflow-x-auto bg-slate-100 p-3 sm:-mx-6 sm:p-6">
          {error && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
          {!detalle && !error && (
            <div className="grid h-60 place-items-center">
              <Spinner className="size-8" />
            </div>
          )}
          {detalle && user && <GuiaPrint detalle={detalle} empresa={user.empresa} />}
        </div>
      </Modal>

      {guia && detalle && (
        <SunatModal
          open={!!sunat}
          tipo={guia.tipo}
          numguia={guia.numguia}
          ticket={sunat === 'ticket' ? detalle.ticket : undefined}
          onClose={(r) => {
            setSunat(null)
            cargar()
            onEstado(r)
          }}
        />
      )}
    </>
  )
}
