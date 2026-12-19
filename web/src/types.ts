export type TipoGuia = 'T' | 'V' // T = remitente (09), V = transportista (31)

export interface Empresa {
  codigo: string
  nombre: string
  razon: string
  ruc: string
  direccion: string
}

export interface Usuario {
  id: string
  nombre: string
  /** false: las guías van al entorno de prueba del OSE, no a SUNAT. */
  produccion: boolean
  empresa: Empresa
}

export interface Articulo {
  key: string // solo frontend (clave de React)
  nroItem?: string
  codigo: string
  descripcion: string
  cantidad: string
  unidad: string
  unidad2: string
  bultositem: string
  dam: string
  bd?: boolean // ya registrado en BD
}

/** Mismos nombres de campo que espera la API (heredados del formulario PHP). */
export interface GuiaForm {
  tipoguia: TipoGuia
  numguia: string
  serieguia: string
  prefijoguia?: string // solo guías nuevas: prefijo_doc de la serie elegida
  fecregistro: string
  codmotivo: string
  descmotivo: string
  codtrans: string

  codcliente: string
  tipodoccliente: string
  nrocliente: string
  nomcliente: string

  codrem: string
  tipodocrem: string
  nrorem: string
  nomrem: string

  coddesti: string
  tipodocdesti: string
  nrodesti: string
  nomdesti: string

  docrel: boolean
  tdocrel: string
  ndocrel: string
  rucrel: string

  fechtraslado: string
  fechentrega: string
  pesobrutot: string
  pesobrutom: string
  codpuerto: string
  ncontenedor: string
  nprecinto: string

  codtransp: string
  tipodoctrans: string
  ructrans: string
  nomtrans: string
  mvehiculo: string
  nplaca: string
  mtc: string
  nplaca2: string
  mtc2: string

  tipodocchofer: string
  docchofer: string
  brevete: string
  nomchofer: string
  apechofer: string

  codubigeop: string
  dirpartida: string
  codubigeof: string
  dirllegada: string
  obs: string

  articulos: Articulo[]
}

export interface GuiaDetalle {
  form: GuiaForm
  enviado: boolean
  ticket: string
  qrUrl: string
}

export interface Serie {
  serie: string
  prefijo: string // prefijo_doc; vacío = se usa la letra del tipo de guía
}

export interface GuiaResumen {
  numguia: string
  tipo: TipoGuia
  fechaRegistro: string
  fechaEmision: string
  enviado: boolean
  ticket: string
  motivo: string
  destinatario: string
}

export interface Entidad {
  codigo: string
  tipoDoc: string
  nroDoc: string
  nombre: string
  extranjero?: boolean
}

/** Artículo registrado en la base de datos de la empresa. */
export type ArticuloCatalogo = Pick<Articulo, 'codigo' | 'descripcion'>

export interface Opcion {
  id: string
  text: string
}

/** Catálogos de la base de datos de la empresa. */
export interface Catalogos {
  tiposTransporte: Opcion[]
  tiposDoc: Opcion[]
  motivos: Opcion[]
  docRelacionados: (Opcion & { tipos: TipoGuia[] })[]
  unidades: Opcion[]
  puertos: Opcion[]
  ubigeos: Opcion[]
  /** Nombres de los catálogos sin datos. */
  vacios: string[]
}

export interface Chofer {
  tipoDoc: string
  nroDoc: string
  apellidos: string
  nombres: string
  brevete: string
}

export interface ResultadoTicket {
  estado: 'proceso' | 'aceptado' | 'rechazado' | 'duplicado'
  codigo: string
  mensaje: string
  error?: { numError: string; descripcion: string; detalle: string; cdr: boolean }
}

export type Errores = Record<string, string>
