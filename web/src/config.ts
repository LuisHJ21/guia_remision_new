/** Configuración de public/config.js (editable en el servidor sin recompilar). */
declare global {
  interface Window {
    APP_CONFIG?: { listaConductores?: boolean }
  }
}

export const appConfig = {
  // Si config.js falta o no lo define, se mantiene la lista (comportamiento original)
  listaConductores: window.APP_CONFIG?.listaConductores !== false,
}
