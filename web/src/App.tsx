import { useState } from 'react'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { LoginPage } from './auth/LoginPage'
import { Spinner } from './components/ui'
import { ToastProvider } from './components/Toast'
import { GuiaPage } from './guia/GuiaPage'
import { AppShell } from './layout/AppShell'
import { CatalogosProvider } from './lib/CatalogosContext'
import type { TipoGuia } from './types'

function Root() {
  const { user, loading } = useAuth()
  const [tipo, setTipo] = useState<TipoGuia>(() => (localStorage.getItem('gre_tipo') === 'V' ? 'V' : 'T'))

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner className="size-8" />
      </div>
    )
  }
  if (!user) return <LoginPage />

  const cambiar = (t: TipoGuia) => {
    localStorage.setItem('gre_tipo', t)
    setTipo(t)
  }

  return (
    <AppShell tipo={tipo} onTipo={cambiar}>
      <CatalogosProvider>
        {/* key: cada tipo de guía tiene su propio estado de formulario */}
        <GuiaPage key={tipo} tipo={tipo} />
      </CatalogosProvider>
    </AppShell>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ToastProvider>
  )
}
