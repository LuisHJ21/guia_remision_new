import axios, { AxiosError } from 'axios'
import type { Errores } from '../types'

const TOKEN_KEY = 'gre_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const http = axios.create({
  // build: /guia_remision/api; desarrollo: /api (proxy de Vite)
  baseURL: import.meta.env.VITE_API_URL ?? `${import.meta.env.BASE_URL}api`,
  timeout: 90_000, // el envío a SUNAT puede tardar
})

http.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Error normalizado de la API: mensaje + errores por campo. */
export class ApiError extends Error {
  status: number
  errors: Errores

  constructor(message: string, status: number, errors: Errores = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

http.interceptors.response.use(
  (res) => res.data.data, // { ok, data } -> data
  (err: AxiosError<{ message?: string; errors?: Errores }>) => {
    const status = err.response?.status ?? 0
    const message =
      err.response?.data?.message ??
      (status === 0 ? 'No hay conexión con el servidor' : `Error ${status}`)

    if (status === 401 && tokenStore.get()) {
      tokenStore.clear()
      window.dispatchEvent(new Event('session-expired'))
    }
    return Promise.reject(new ApiError(message, status, err.response?.data?.errors ?? {}))
  },
)
