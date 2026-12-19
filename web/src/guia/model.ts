import type { Articulo, Errores, GuiaForm, Serie, TipoGuia } from '../types'

const local = (d = new Date()) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
  return x.toISOString()
}
export const ahoraLocal = () => local().slice(0, 16) // YYYY-MM-DDTHH:mm
export const hoyLocal = () => local().slice(0, 10)

let seq = 0
export const nuevoArticulo = (a: Partial<Articulo> = {}): Articulo => ({
  key: `a${++seq}`,
  codigo: '',
  descripcion: '',
  cantidad: '',
  unidad: 'KG',
  unidad2: '',
  bultositem: '',
  dam: '',
  ...a,
})

export const nuevaGuia = (tipo: TipoGuia): GuiaForm => ({
  tipoguia: tipo,
  numguia: '',
  serieguia: '',
  fecregistro: ahoraLocal(),
  codmotivo: tipo === 'V' ? 'VV' : '',
  descmotivo: '',
  codtrans: '',
  codcliente: '',
  tipodoccliente: '',
  nrocliente: '',
  nomcliente: '',
  codrem: '',
  tipodocrem: '',
  nrorem: '',
  nomrem: '',
  coddesti: '',
  tipodocdesti: '',
  nrodesti: '',
  nomdesti: '',
  docrel: false,
  tdocrel: '',
  ndocrel: '',
  rucrel: '',
  fechtraslado: hoyLocal(),
  fechentrega: '',
  pesobrutot: '',
  pesobrutom: 'KGM',
  codpuerto: '',
  ncontenedor: '',
  nprecinto: '',
  codtransp: '',
  tipodoctrans: '',
  ructrans: '',
  nomtrans: '',
  mvehiculo: '',
  nplaca: '',
  mtc: '',
  nplaca2: '',
  mtc2: '',
  tipodocchofer: '',
  docchofer: '',
  brevete: '',
  nomchofer: '',
  apechofer: '',
  codubigeop: '',
  dirpartida: '',
  codubigeof: '',
  dirllegada: '',
  obs: '',
  articulos: [nuevoArticulo()],
})

/** Reglas de visibilidad (las mismas que valida la API). */
export const reglas = (f: GuiaForm) => {
  const esT = f.tipoguia === 'T'
  const publico = esT && f.codtrans === '01'
  return {
    esT,
    publico,
    /** Compra / recojo: el destinatario se llama "proveedor". */
    esCompra: f.codmotivo === '02' || f.codmotivo === '07',
    requiereDescMotivo: esT && f.codmotivo === '13',
    requiereFechaEntrega: publico ,
    requiereDam: esT && (f.codmotivo === '08' || f.codmotivo === '09'),
    destinoExtranjero: esT && f.codmotivo === '09',
    /** Sin modalidad elegida aún no se sabe: no se exige (F3). En la guía transportista siempre. */
    sinModalidad: esT && !f.codtrans,
    requiereVehiculoConductor: esT ? f.codtrans === '02' : true,
  }
}

/** Limpia los datos que no aplican antes de enviar a la API. */
export const payload = (f: GuiaForm): GuiaForm => {
  const r = reglas(f)
  const p = { ...f }
  if (!r.requiereDescMotivo) p.descmotivo = ''
  if (!r.requiereFechaEntrega) p.fechentrega = ''
  if (!r.requiereDam) p.articulos = p.articulos.map((a) => ({ ...a, dam: '' }))
  if (!p.docrel) p.tdocrel = p.ndocrel = p.rucrel = ''
  // Transportista y conductor se conservan aunque sean opcionales (el SP de XML los usa si vienen)
  return p
}

/** Campos de cada sección, para contar errores y desplazarse al primero. */
export const SECCIONES: Record<string, string[]> = {
  'sec-datos': ['serieguia', 'fecregistro', 'codmotivo', 'descmotivo', 'codtrans'],
  'sec-participantes': ['nrocliente', 'nrorem', 'nrodesti', 'nomdesti', 'tipodocdesti'],
  'sec-docrel': ['tdocrel', 'ndocrel', 'rucrel'],
  'sec-bienes': ['articulos'],
  'sec-traslado': ['fechtraslado', 'fechentrega', 'pesobrutot', 'pesobrutom', 'codpuerto', 'ncontenedor', 'nprecinto'],
  'sec-transporte': ['ructrans', 'mvehiculo', 'nplaca', 'mtc', 'nplaca2', 'mtc2'],
  'sec-conductor': ['tipodocchofer', 'docchofer', 'brevete', 'nomchofer', 'apechofer'],
  'sec-puntos': ['codubigeop', 'dirpartida', 'codubigeof', 'dirllegada'],
}

export const TITULOS: Record<string, string> = {
  'sec-datos': 'Datos de la guía',
  'sec-participantes': 'Participantes',
  'sec-docrel': 'Documento relacionado',
  'sec-bienes': 'Bienes a trasladar',
  'sec-traslado': 'Datos del traslado',
  'sec-transporte': 'Transportista y vehículo',
  'sec-conductor': 'Conductor',
  'sec-puntos': 'Punto de partida y llegada',
}

/**
 * Datos obligatorios aún vacíos, por sección, en orden del formulario.
 * Solo guía al usuario mientras llena; la API sigue siendo quien valida.
 */
export type Faltante = { seccion: string; label: string; campo: string }
export const faltantes = (f: GuiaForm): Faltante[] => {
  const r = reglas(f)
  const out: Faltante[] = []
  const falta = (seccion: string, label: string, vacio: boolean, campo: string) => vacio && out.push({ seccion, label, campo })
  const v = (x: string) => !x.trim()

  falta('sec-datos', 'Serie', !f.numguia && v(f.serieguia), 'serieguia')
  falta('sec-datos', 'Fecha de emisión', v(f.fecregistro), 'fecregistro')
  falta('sec-datos', 'Motivo de traslado', r.esT && v(f.codmotivo), 'codmotivo')
  falta('sec-datos', 'Descripción del motivo', r.requiereDescMotivo && v(f.descmotivo), 'descmotivo')
  falta('sec-datos', 'Modalidad de transporte', r.esT && v(f.codtrans), 'codtrans')
  falta('sec-participantes', 'Remitente', !r.esT && v(f.nrorem), 'nrorem')
  falta('sec-participantes', r.esCompra ? 'Proveedor' : 'Destinatario', v(f.nomdesti), 'nrodesti')
  const docrel = f.docrel || r.requiereDam
  falta('sec-docrel', 'Tipo de documento', docrel && v(f.tdocrel), 'tdocrel')
  falta('sec-docrel', 'N° de documento', docrel && v(f.ndocrel), 'ndocrel')
  falta('sec-docrel', 'RUC del emisor', docrel && !['50', '52'].includes(f.tdocrel) && v(f.rucrel), 'rucrel')
  f.articulos.forEach((a, i) => {
    const n = f.articulos.length > 1 ? ` (bien ${i + 1})` : ''
    falta('sec-bienes', `Código${n}`, v(a.codigo), `articulos.${i}.codigo`)
    falta('sec-bienes', `Descripción${n}`, v(a.descripcion), `articulos.${i}.descripcion`)
    falta('sec-bienes', `Bultos${n}`, v(a.bultositem), `articulos.${i}.bultositem`)
    falta('sec-bienes', `Cantidad${n}`, v(a.cantidad), `articulos.${i}.cantidad`)
    falta('sec-bienes', `DAM${n}`, r.requiereDam && v(a.dam), `articulos.${i}.dam`)
  })
  falta('sec-traslado', 'Fecha de traslado', v(f.fechtraslado), 'fechtraslado')
  falta('sec-traslado', 'Entrega al transportista', r.requiereFechaEntrega && v(f.fechentrega), 'fechentrega')
  falta('sec-traslado', 'Peso bruto', v(f.pesobrutot), 'pesobrutot')
  falta('sec-traslado', 'N° de contenedor', !!f.codpuerto && v(f.ncontenedor), 'ncontenedor')
  falta('sec-transporte', 'Transportista', r.publico && v(f.ructrans), 'ructrans')
  falta('sec-transporte', 'Placa', r.requiereVehiculoConductor && v(f.nplaca), 'nplaca')
  if (r.requiereVehiculoConductor) {
    falta('sec-conductor', 'Documento del conductor', v(f.docchofer), 'docchofer')
    falta('sec-conductor', 'Licencia', v(f.brevete), 'brevete')
    falta('sec-conductor', 'Nombres del conductor', v(f.nomchofer), 'nomchofer')
    falta('sec-conductor', 'Apellidos del conductor', v(f.apechofer), 'apechofer')
  }
  falta('sec-puntos', 'Ubigeo de partida', v(f.codubigeop), 'codubigeop')
  falta('sec-puntos', 'Dirección de partida', v(f.dirpartida), 'dirpartida')
  falta('sec-puntos', 'Ubigeo de llegada', v(f.codubigeof), 'codubigeof')
  falta('sec-puntos', 'Dirección de llegada', v(f.dirllegada), 'dirllegada')
  return out
}

export const erroresDe =(errors: Errores, seccion: string) =>
  Object.keys(errors).filter((k) => SECCIONES[seccion].some((c) => k === c || k.startsWith(`${c}.`))).length

/** Series de este tipo de guía: se descartan las de prefijo que empieza con la letra del otro tipo (T/V). */
export const seriesDe = (tipo: TipoGuia, series: Serie[]) => series.filter((s) => !s.prefijo.startsWith(tipo === 'T' ? 'V' : 'T'))

export const numeroVisible = (tipo: string, numguia: string) => (numguia ? `${tipo}${numguia}` : '')
