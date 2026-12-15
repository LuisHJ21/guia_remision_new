import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo /api se redirige al backend PHP (php -S localhost:8000 index.php)
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  // Se publica como aplicación de IIS en /guia_remision (la API en /guia_remision/api)
  base: command === 'build' ? '/guia_remision/' : '/',
  server: {
    proxy: {
      '/api': {
        target: process.env.API_PROXY ?? 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
}))
