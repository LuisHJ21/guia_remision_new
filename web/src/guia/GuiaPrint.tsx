import { QRCodeSVG } from 'qrcode.react'
import type { ReactNode } from 'react'
import { docRelacionados, textoDe } from '../lib/catalogos'
import { useCatalogos } from '../lib/CatalogosContext'
import type { Empresa, GuiaDetalle } from '../types'
import { numeroVisible } from './model'

const fmt = (v: string | number) => (Number(v) || 0).toLocaleString('es-PE', { maximumFractionDigits: 3 })
const fecha = (v: string) => (v ? v.slice(0, 10).split('-').reverse().join('/') + (v.length > 10 ? ' ' + v.slice(11, 16) : '') : '')

/* CSS de las plantillas originales (PDF-02, PDF-09, PDF-VV) con alcance .gpdf.
   Solo cambia el responsive: container queries en vez de @media, para que se adapte al ancho del modal. */
const CSS = `
.gpdf{container-type:inline-size;width:100%;max-width:210mm;margin:auto;background:#fff;padding:20px;font-family:Arial,Helvetica,sans-serif;color:#000;font-size:16px;line-height:normal}
.gpdf *{margin:0;padding:0;font-family:inherit;color:#000}
.gpdf .enc{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.gpdf .enc>div{flex:1;text-align:center}
.gpdf .logo{flex-grow:2!important}
.gpdf .logo img{width:50%}
.gpdf .logo .datos{width:70%;margin:auto}
.gpdf .logo h3{color:#0778d7!important;font-weight:bold;margin-bottom:5px}
.gpdf .dg .datos{width:80%;border:1px solid #000;border-radius:15px;padding:1rem;font-weight:bold;font-size:22px;margin-left:auto}
.gpdf .dg .ruc{margin:5px 0;font-size:28px;font-weight:bold}
.gpdf .dg .nro{font-weight:bold;color:#ff0005!important;font-size:28px}
.gpdf .data>div{margin:10px 0;border:1px solid #000;border-radius:10px;padding:10px}
.gpdf .data p{font-weight:bold;text-transform:capitalize;margin-bottom:15px;overflow-wrap:anywhere}
.gpdf .data p>span{font-weight:400;text-transform:uppercase}
.gpdf .data p>span.b{font-weight:bold}
.gpdf .data>div>:last-child p:last-child,.gpdf .data>div>p:last-child{margin-bottom:0}
.gpdf .fila{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;column-gap:16px}
.gpdf .fila>div{flex:1;min-width:150px}
.gpdf .fila.der>div:last-child{text-align:right}
.gpdf .fila.ancha>div:first-child{flex:2}
.gpdf .fila.ancha>div:nth-child(2){min-width:300px}
.gpdf .motivo{display:flex;flex-wrap:wrap;gap:0 20px}
.gpdf h4{font-weight:bold;text-decoration:underline;text-transform:uppercase;text-align:center;margin-bottom:10px;font-size:1.17em}
.gpdf .tabla{width:90%;margin:10px auto 0;overflow-x:auto}
.gpdf table{border-collapse:collapse;width:100%;text-align:center}
.gpdf th,.gpdf td{border:1px solid #000;padding:4px}
.gpdf tbody td:last-child{text-align:right}
.gpdf tbody tr.tot td{border:none;font-weight:bold}
.gpdf .obs{margin-top:200px;display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between}
.gpdf .obs p{font-weight:bold;margin-bottom:10px}
.gpdf .obs>div{min-width:150px}
.gpdf .obs>div.peso{text-align:right;padding-right:5px}
.gpdf .obs .caja{min-height:150px;width:100%;border:1px solid #000;padding:10px;white-space:pre-wrap}
.gpdf .qr{display:flex;justify-content:flex-end;padding:20px 20px 20px 0}
@container (max-width:800px){
  .gpdf .logo{flex-grow:1!important}
  .gpdf .logo img{width:100%;max-width:220px}
  .gpdf .logo .datos{width:100%}
  .gpdf .logo h3{font-size:18px}
  .gpdf .logo p{font-size:14px}
  .gpdf .dg .datos{font-size:14px}
  .gpdf .dg .ruc,.gpdf .dg .nro{font-size:18px}
}
@container (max-width:560px){
  .gpdf{padding:12px;font-size:13px}
  .gpdf .enc{flex-direction:column;align-items:stretch}
  .gpdf .dg .datos{width:auto;margin:0}
  .gpdf .data p{margin-bottom:8px}
  .gpdf .fila>div,.gpdf .fila.ancha>div:nth-child(2){min-width:0;flex-basis:100%}
  .gpdf .fila.der>div:last-child{text-align:left}
  .gpdf .tabla{width:100%}
  .gpdf th,.gpdf td{padding:3px;font-size:12px}
  .gpdf .obs{margin-top:24px}
  .gpdf .obs .caja{min-height:80px}
  .gpdf .qr{padding:16px 0 0}
}
/* zoom y menos hueco: una guía corta cabe en una hoja A4 */
@media print{
  .gpdf{max-width:none;padding:0;zoom:.8}
  .gpdf .dg .datos{font-size:16px}
  .gpdf .dg .ruc,.gpdf .dg .nro{font-size:20px}
  .gpdf .data p{margin-bottom:10px}
  .gpdf .obs{margin-top:24px}
  .gpdf .obs .caja{min-height:80px}
}
`

const P = ({ l, v, b }: { l: string; v?: ReactNode; b?: boolean }) => (
  <p>
    {l}: <span className={b ? 'b' : undefined}>{v}</span>
  </p>
)

/** Representación impresa: réplica de PDF-02 (02/13 y demás), PDF-09 (exportación) y PDF-VV (transportista). */
export function GuiaPrint({ detalle, empresa }: { detalle: GuiaDetalle; empresa: Empresa }) {
  const catalogos = useCatalogos()
  const f = detalle.form
  const esT = f.tipoguia === 'T'
  const formato = !esT ? 'VV' : f.codmotivo === '09' ? '09' : '02'
  const numero = numeroVisible(f.tipoguia, f.numguia)
  const [serie, correlativo] = numero.split('-')
  const totalBultos = f.articulos.reduce((s, a) => s + (Number(a.bultositem) || 0), 0)
  const totalCantidad = f.articulos.reduce((s, a) => s + (Number(a.cantidad) || 0), 0)

  // QR: URL devuelta por SUNAT en el CDR, o el formato de contingencia
  const qr =
    detalle.qrUrl ||
    [
      empresa.ruc,
      esT ? '09' : '31',
      serie,
      correlativo,
      f.codmotivo,
      fecha(f.fechtraslado).replaceAll('/', '-'),
      f.tipodocdesti,
      f.nrodesti,
      ...(['08', '09'].includes(f.codmotivo) ? [totalBultos] : []),
      totalCantidad,
      '',
    ].join('|')

  const modalidad = f.codtrans === '01' ? 'PÚBLICO' : f.codtrans === '02' ? 'PRIVADO' : ''
  const chofer = `${f.nomchofer}  ${f.apechofer}`.trim()
  const tdocChofer = textoDe(catalogos.tiposDoc, f.tipodocchofer)
  const vehiculo = f.mvehiculo || f.nplaca ? `${f.mvehiculo}  -  ${f.nplaca}` : ''
  const esCompra = f.codmotivo === '02'

  const cols =
    formato === '02'
      ? ['Código', 'Artículo', 'U.M.2', 'Cantidad', 'UM', 'Cantidad']
      : formato === '09'
        ? ['Código', 'Artículo', 'UM', 'Cantidad']
        : ['Código', 'Artículo', 'UM', 'Bultos', 'Cantidad']
  const filas = f.articulos.map((a) =>
    formato === '02'
      ? [a.codigo, a.descripcion, a.unidad2, fmt(a.bultositem), a.unidad, fmt(a.cantidad)]
      : formato === '09'
        ? [a.codigo, a.descripcion, a.unidad, fmt(a.cantidad)]
        : [a.codigo, a.descripcion, a.unidad, fmt(a.bultositem), fmt(a.cantidad)],
  )
  const totales: [string, number][] =
    formato === '02'
      ? [['Total:', totalCantidad], ['Total Bultos:', totalBultos]]
      : formato === '09'
        ? [['Peso Total:', totalCantidad], ['Total Bultos:', totalBultos]]
        : [['Total Peso:', totalCantidad], ['Total Bultos:', totalBultos]]

  return (
    <article id="print-area" className="gpdf">
      <style>{CSS}</style>

      <div className="enc">
        <div className="logo">
          <img src={`${import.meta.env.BASE_URL}logos/${empresa.codigo}.png`} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
          <div className="datos">
            <h3>{empresa.razon}</h3>
            <p>{empresa.direccion}</p>
          </div>
        </div>
        <div className="dg">
          <div className="datos">
            <p>GUIA DE REMISIÓN</p>
            <p>{esT ? 'ELECTRONICA - REMITENTE' : 'ELECTRONICA TRANSPORTISTA'}</p>
            <p className="ruc">
              R.U.C: <span>{empresa.ruc}</span>
            </p>
            <p className="nro">{numero}</p>
          </div>
        </div>
      </div>

      <div className="data">
        {formato === '02' && (
          <>
            <div>
              <div className="fila der">
                <div><P l="Fecha Emision" v={fecha(f.fecregistro)} /></div>
                <div><P l="Fecha Traslado" v={fecha(f.fechtraslado)} /></div>
                <div><P l="Ubigeo" v={f.codubigeop} /></div>
              </div>
              <div className="motivo">
                <div><P l="Motivo Traslado" v={textoDe(catalogos.motivos, f.codmotivo).toUpperCase()} b /></div>
                {f.descmotivo && (
                  <>
                    <div><p><span className="b">-</span></p></div>
                    <div><P l="Descripcion " v={f.descmotivo} b /></div>
                  </>
                )}
              </div>
              <P l="Punto de Partida" v={f.dirpartida} />
              {esCompra && (
                <div className="fila ancha">
                  <div><P l="Proveedor" v={f.nomdesti} /></div>
                  <div><P l="Nro doc" v={f.nrodesti} /></div>
                </div>
              )}
            </div>
            <div>
              <div className="fila ancha der">
                <div><P l="Nro doc destinatario" v={esCompra ? empresa.ruc : f.nrodesti} /></div>
                <div><P l="ubigeo" v={f.codubigeof} /></div>
              </div>
              <P l="Destinatario" v={esCompra ? empresa.razon : f.nomdesti} />
              <P l="Punto de llegada" v={f.dirllegada} />
            </div>
            <div>
              <h4>Transporte</h4>
              <P l="modalidad de traslado" v={modalidad} />
              <P l="nombre / denominacion" v={f.nomtrans} />
              <div className="fila">
                <div><P l="nro doc transporte" v={f.ructrans} /></div>
                <div><P l="certificado mtc" v={f.mtc} /></div>
              </div>
              <P l="nombre del chofer" v={chofer} />
              <div className="fila">
                <div><P l="tipo documento chofer" v={tdocChofer} /></div>
                <div><P l="nro doc chofer" v={f.docchofer} /></div>
                <div><P l="licencia" v={f.brevete} /></div>
              </div>
              <P l="marca y placa vehiculo" v={vehiculo} />
              <P l="placa carreta" v={f.nplaca2} />
              <P l="certificado mtc carreta" v={f.mtc2} />
            </div>
          </>
        )}

        {formato === '09' && (
          <>
            <div>
              <div className="fila">
                <div><P l="Fecha Emision" v={fecha(f.fecregistro)} /></div>
                <div><P l="Fecha Traslado" v={fecha(f.fechtraslado)} /></div>
                <div><P l="Motivo Traslado" v="EXPORTACION" b /></div>
              </div>
              <div className="fila ancha">
                <div><P l="Punto de Partida" v={f.dirpartida} /></div>
                <div><P l="Ubigeo" v={f.codubigeop} /></div>
              </div>
              <div className="fila ancha">
                <div><P l="Punto de llegada" v={f.dirllegada} /></div>
                <div><P l="ubigeo" v={f.codubigeof} /></div>
              </div>
              <div className="fila ancha">
                <div><P l="destinatario" v={f.nomdesti} /></div>
                <div><P l="RUC Destinatario" v={f.nrodesti} /></div>
              </div>
            </div>
            <div>
              <h4>DATOS DEL TRANSPORTISTA</h4>
              <div className="fila">
                <div><P l="RUC" v={f.ructrans} /></div>
                <div><P l="certificado MTC" v={f.mtc} /></div>
              </div>
              <P l="Denominacion" v={f.nomtrans} />
              <P l="nombre del chofer" v={chofer} />
              <div className="fila">
                <div><P l="tipo documento chofer" v={tdocChofer} /></div>
                <div><P l="nro doc chofer" v={f.docchofer} /></div>
                <div><P l="licencia" v={f.brevete} /></div>
              </div>
              <div className="fila">
                <div><p>marca <span>{f.mvehiculo}</span></p></div>
                <div><P l="placa vehiculo|carreta" v={[f.nplaca, f.nplaca2].filter(Boolean).join(' | ')} /></div>
                <div><P l="certificado MTC carreta" v={f.mtc2} /></div>
              </div>
            </div>
            <div>
              <div className="fila">
                <div><P l="transporte" v={modalidad} /></div>
                <div><P l="peso bruto" v={f.pesobrutot && fmt(f.pesobrutot)} /></div>
              </div>
              <div className="fila">
                <div><P l="precinto" v={f.nprecinto} /></div>
                <div><P l="puerto" v={f.codpuerto && textoDe(catalogos.puertos, f.codpuerto)} /></div>
                <div><P l="contenedor" v={f.ncontenedor} /></div>
              </div>
              <div className="fila">
                <div><P l="documento relacionado" v={f.docrel ? textoDe(docRelacionados(catalogos.docRelacionados, f.tipoguia), f.tdocrel) : ''} /></div>
                <div><P l="Nro documento" v={f.docrel ? f.ndocrel : ''} /></div>
              </div>
            </div>
          </>
        )}

        {formato === 'VV' && (
          <>
            <div>
              <div className="fila">
                <div><P l="Fecha Emision" v={fecha(f.fecregistro)} /></div>
                <div><P l="Fecha Traslado" v={fecha(f.fechtraslado)} /></div>
                <div><P l="Ubigeo" v={f.codubigeop} /></div>
              </div>
              <P l="Nro doc Remitente" v={f.nrorem} />
              <P l="Remitente" v={f.nomrem} />
              <P l="Punto de Partida" v={f.dirpartida} />
            </div>
            <div>
              <div className="fila ancha">
                <div><P l="Nro doc destinatario" v={f.nrodesti} /></div>
                <div><P l="ubigeo" v={f.codubigeof} /></div>
              </div>
              <P l="Destinatario" v={f.nomdesti} />
              <P l="Punto de llegada" v={f.dirllegada} />
            </div>
            <div>
              <h4>unidad de transporte y conductor</h4>
              <div className="fila">
                <div><P l="marca y placa vehiculo" v={vehiculo} /></div>
                <div><P l="certificado mtc" v={f.mtc} /></div>
                <div><P l="placa carreta" v={f.nplaca2} /></div>
                <div><P l="certificado mtc carreta" v={f.mtc2} /></div>
              </div>
              <P l="nombre del chofer" v={chofer} />
              <div className="fila">
                <div><P l="documento chofer" v={tdocChofer} /></div>
                <div><P l="nro doc chofer" v={f.docchofer} /></div>
                <div><P l="licencia" v={f.brevete} /></div>
              </div>
              <P l="Nro Documento Sub-contrata" v={f.ructrans || empresa.ruc} />
            </div>
          </>
        )}
      </div>

      <div className="tabla">
        <table>
          <thead>
            <tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {filas.map((r, i) => (
              <tr key={f.articulos[i].key}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
            ))}
            {totales.map(([l, v]) => (
              <tr key={l} className="tot">
                <td colSpan={cols.length - 1} style={{ textAlign: 'right' }}>{l}</td>
                <td>{fmt(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="obs">
        <div><p>Observaciones:</p></div>
        {formato !== '09' && (
          <div className="peso"><p>Peso Bruto: <span style={{ fontWeight: 400 }}>{f.pesobrutot && fmt(f.pesobrutot)}</span></p></div>
        )}
        <div className="caja">{f.obs}</div>
      </div>

      <div className="qr">
        <QRCodeSVG value={qr} size={128} />
      </div>
    </article>
  )
}
