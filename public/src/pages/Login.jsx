import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Headset, Loader2, Lock, Mail } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Login() {
  const { isAuthenticated, login, ready } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-saas-dark">
        <Loader2 className="h-7 w-7 animate-spin text-saas-accent" />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-saas-dark">
      <aside className="hidden w-[42%] flex-col justify-between border-r border-saas-border bg-saas-card p-10 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-saas-accent text-white">
            <Headset className="h-5 w-5" />
          </div>
          <span className="text-sm font-semibold tracking-wide">Soport Center</span>
        </div>

        <div>
          <p className="text-sm font-medium text-saas-accent">Acceso seguro</p>
          <h1 className="mt-3 max-w-sm text-3xl font-semibold leading-tight text-saas-text">
            Panel de operaciones del Soport Center
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-saas-muted">
            Clientes, enlaces, QR, historial y reportes en un entorno restringido.
          </p>
        </div>

        <p className="text-xs text-saas-muted">SaaS Dark · solo personal autorizado</p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-saas-border bg-saas-card p-8">
          {loading ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-saas-card/90">
              <Loader2 className="h-8 w-8 animate-spin text-saas-accent" />
              <p className="text-sm text-saas-muted">Validando acceso…</p>
            </div>
          ) : null}

          <div className="mb-8 lg:hidden">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-saas-accent text-white">
              <Headset className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-semibold">Soport Center</h1>
          </div>

          <h2 className="text-xl font-semibold">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-saas-muted">Usa tu cuenta autorizada para entrar.</p>

          <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Correo
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-saas-muted" />
                <input
                  id="email"
                  type="text"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  disabled={loading}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-lg border border-saas-border bg-saas-dark py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-saas-muted focus:border-saas-accent disabled:opacity-60"
                  placeholder="userpanel6.8@gmail.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-saas-muted" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-saas-border bg-saas-dark py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-saas-muted focus:border-saas-accent disabled:opacity-60"
                  placeholder="demo123"
                />
              </div>
            </div>

            {error ? (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? 'Verificando…' : 'Entrar al panel'}
            </button>
            <div className="space-y-1 text-center text-xs text-saas-muted">
              <p>
                Admin: <span className="text-saas-text">userpanel6.8@gmail.com</span> /{' '}
                <span className="text-saas-text">demo123</span>
              </p>
              <p>
                Agente: <span className="text-saas-text">agente.demo@soportcenter.com</span> /{' '}
                <span className="text-saas-text">demo123</span>
              </p>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
