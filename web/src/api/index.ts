import type {
  ArticuloCatalogo,
  Catalogos,
  Chofer,
  Entidad,
  GuiaDetalle,
  GuiaForm,
  GuiaResumen,
  ResultadoTicket,
  Serie,
  TipoGuia,
  Usuario,
} from "../types";
import { http } from "./client";

// El interceptor ya devuelve `data`, por eso los genéricos indican el tipo final.
const get = <T>(url: string, params?: object) =>
  http.get<T, T>(url, { params });
const post = <T>(url: string, body?: object) => http.post<T, T>(url, body);
const put = <T>(url: string, body?: object) => http.put<T, T>(url, body);

const g = (tipo: TipoGuia, numguia: string) =>
  `/guias/${tipo}/${encodeURIComponent(numguia)}`;

export const api = {
  empresas: () =>
    get<{ codigo: string; nombre: string; razon: string }[]>("/empresas"),
  login: (body: { empresa: string; usuario: string; password: string }) =>
    post<{ token: string; user: Usuario }>("/auth/login", body),
  me: () => get<Usuario>("/auth/me"),

  series: () => get<{ series: Serie[]; aviso: string | null }>("/series"),
  guias: (tipo: TipoGuia) => get<GuiaResumen[]>("/guias", { tipo }),
  guia: (tipo: TipoGuia, numguia: string) => get<GuiaDetalle>(g(tipo, numguia)),
  crearGuia: (form: GuiaForm) =>
    post<{ numguia: string; tipo: TipoGuia }>("/guias", form),
  actualizarGuia: (form: GuiaForm) =>
    put<{ numguia: string; tipo: TipoGuia }>(
      g(form.tipoguia, form.numguia),
      form,
    ),

  generarXml: (tipo: TipoGuia, numguia: string) =>
    post<{ mensaje: string }>(`${g(tipo, numguia)}/xml`),
  enviarGuia: (tipo: TipoGuia, numguia: string) =>
    post<{ ticket: string }>(`${g(tipo, numguia)}/envio`),
  consultarTicket: (tipo: TipoGuia, numguia: string, ticket: string) =>
    post<ResultadoTicket>(`${g(tipo, numguia)}/ticket`, { ticket }),

  proveedores: (search: string) => get<Entidad[]>("/proveedores", { search }),
  direccion: (codigo: string) =>
    get<{ direccion: string; ubigeo: string } | null>(
      `/proveedores/${encodeURIComponent(codigo)}/direccion`,
    ),
  crearProveedor: (body: {
    tipoDoc: string;
    nroDoc: string;
    nombre: string;
    tipoProveedor: string;
  }) =>
    post<{ mensaje: string; entidad: Entidad | null }>("/proveedores", body),
  articulos: (search: string) =>
    get<ArticuloCatalogo[]>("/articulos", { search }),
  catalogos: () => get<Catalogos>("/catalogos"),
  choferes: () => get<Chofer[]>("/choferes"),
  documento: (numero: string) =>
    get<{ existe: boolean; nombre: string; tipoDoc: string }>(
      `/documentos/${numero}`,
    ),
};
