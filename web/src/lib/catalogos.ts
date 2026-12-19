import catalogos from '../data/catalogos.json'
import ubigeosRaw from '../data/ubigeos.json'
import type { Catalogos, Opcion, TipoGuia } from '../types'

export const PUERTOS: Opcion[] = catalogos.puertos

/** Tipos de documento para formularios: nombres llanos y los más usados primero (la impresión usa el texto de la BD). */
const NOMBRE_DOC: Record<string, string> = {
  '1': 'DNI',
  '6': 'RUC',
  '4': 'Carnet de extranjería',
  '7': 'Pasaporte',
  F: 'Permiso Temporal de Permanencia (PTP)',
  A: 'Cédula diplomática',
  E: 'Tarjeta Andina de Migración (TAM)',
  G: 'Salvoconducto',
  B: 'Documento de identidad del país de residencia',
  C: 'TIN: identificación tributaria de persona natural extranjera',
  D: 'IN: identificación tributaria de empresa extranjera',
  '0': 'Documento tributario de no domiciliado sin RUC',
}
export const tiposDocForm = (tiposDoc: Opcion[]): Opcion[] =>
  Object.entries(NOMBRE_DOC)
    .filter(([id]) => tiposDoc.some((t) => t.id === id))
    .map(([id, text]) => ({ id, text }))
export const UBIGEOS: Opcion[] = (ubigeosRaw as [string, string][]).map(([id, text]) => ({ id, text }))

/** Documentos relacionados permitidos según el tipo de guía (catálogo 61). */
export const docRelacionados = (lista: Catalogos['docRelacionados'], tipo: TipoGuia): Opcion[] =>
  lista.filter((d) => d.tipos.includes(tipo))

export const TIPOS_PROVEEDOR: Opcion[] = [
  { id: '01', text: 'Bienes' },
  { id: '02', text: 'Servicios' },
  { id: '03', text: 'Bienes y servicios' },
  { id: '04', text: 'Materia prima' },
  { id: '05', text: 'Insumos' },
  { id: '06', text: 'Cliente' },
]

export const textoDe = (lista: Opcion[], id: string) => lista.find((o) => o.id === id)?.text ?? ''

/** Abreviatura legible del tipo de documento de identidad. */
export const siglaDoc = (tipo: string) =>
  ({ '0': 'DOC', '1': 'DNI', '4': 'CE', '6': 'RUC', '7': 'PAS' })[tipo] ?? 'DOC'
