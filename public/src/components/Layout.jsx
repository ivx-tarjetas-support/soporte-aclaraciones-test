import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Headset,
  History,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  QrCode,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import AccesosActivos from './AccesosActivos'
import Modal from './Modal'

const NAV = [
  { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/enlaces', label: 'Enlaces', icon: Link2 },
  { to: '/qr', label: 'QR', icon: QrCode },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/reportes', label: 'Reportes', icon: BarChart3 },
  { to: '/configuracion', label: 'Configuración', icon: Settings, adminOnly: true },
]

const TITLES = {
  '/dashboard': 'Inicio',
  '/clientes': 'Clientes',
  '/enlaces': 'Enlaces',
  '/qr': 'QR',
  '/historial': 'Historial',
  '/reportes': 'Reportes',
  '/configuracion': 'Configuración',
}

const CONTACT_EMAIL = 'soporte@soportcenter-demo.com'
const CONTACT_WHATSAPP = '525512345678'
const CONTACT_WHATSAPP_LABEL = '+52 55 1234 5678'

function SidebarNav({ onNavigate, loggingOut, onLogout, isAdmin }) {
  return (
    <>
      <div className="flex h-[60px] items-center gap-3 border-b border-saas-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-saas-accent text-white">
          <Headset className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold">Soport Center</p>
          <p className="text-xs text-saas-muted">Panel interno</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV.filter((item) => !item.adminOnly || isAdmin).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 ${
                isActive
                  ? 'bg-saas-accent text-white'
                  : 'text-saas-muted hover:bg-saas-dark hover:text-saas-text'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-saas-border p-4">
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="btn-ghost w-full"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? 'Cerrando…' : 'Cerrar Sesión'}
        </button>
      </div>
    </>
  )
}

export default function Layout() {
  const { user, logout, settings, can } = useApp()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const isAdmin = can('manage_config')

  const title = TITLES[pathname] ?? 'Panel'
  const displayName = user?.name || settings?.name
  const roleLabel = user?.role === 'admin' ? 'Admin' : 'Agente'
  const greeting = displayName ? `Hola, ${displayName} · ${roleLabel}` : 'Hola'
  const systemStatus = settings?.systemStatus || 'activo'
  const statusDot =
    systemStatus === 'pausado'
      ? 'bg-amber-400'
      : systemStatus === 'desconectado'
        ? 'bg-red-400'
        : 'bg-emerald-400'
  const statusLabel =
    systemStatus === 'pausado' ? 'Pausado' : systemStatus === 'desconectado' ? 'Desconectado' : 'Activo'

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      setLogoutOpen(false)
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  const requestLogout = () => {
    if (settings?.confirmations === false) {
      handleLogout()
      return
    }
    setLogoutOpen(true)
  }

  return (
    <div className="flex min-h-screen bg-saas-dark">
      {open ? (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[255px] flex-col border-r border-saas-border bg-saas-card transition-transform duration-200 md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarNav
          onNavigate={() => setOpen(false)}
          loggingOut={loggingOut}
          onLogout={requestLogout}
          isAdmin={isAdmin}
        />
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-saas-border bg-saas-card px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-saas-border p-2 text-saas-muted transition-colors duration-150 hover:border-saas-accent hover:text-saas-text md:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="truncate text-base font-semibold">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <AccesosActivos />
            <span className="hidden items-center gap-1.5 text-xs text-saas-muted sm:inline-flex">
              <span className={`h-2 w-2 rounded-full ${statusDot}`} />
              {statusLabel}
            </span>
            <p className="hidden truncate text-sm text-saas-muted md:block">{greeting}</p>
          </div>
        </header>

        <main className="flex-1 bg-saas-dark p-4 md:p-8">
          <Outlet />
        </main>

        <footer className="flex h-12 shrink-0 items-center justify-between border-t border-saas-border bg-saas-card px-4 text-xs text-saas-muted md:px-6">
          <span>Soport Center Dashboard</span>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 transition-colors duration-150 hover:text-saas-text"
          >
            <Mail className="h-3.5 w-3.5" />
            Contacto
          </button>
        </footer>
      </div>

      <Modal
        open={logoutOpen}
        title="Cerrar sesión"
        onClose={() => {
          if (!loggingOut) setLogoutOpen(false)
        }}
        onConfirm={handleLogout}
        confirmLabel="Salir"
        cancelLabel="Cancelar"
        loading={loggingOut}
      >
        <p>¿Estás seguro de que deseas salir?</p>
      </Modal>

      <Modal open={contactOpen} title="Contacto" onClose={() => setContactOpen(false)}>
        <p className="mb-4">¿Necesitas ayuda? Escríbenos por correo o WhatsApp.</p>
        <div className="space-y-2">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex items-center gap-2 rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-saas-text transition-colors duration-150 hover:border-saas-accent"
          >
            <Mail className="h-4 w-4 text-saas-accent" />
            {CONTACT_EMAIL}
          </a>
          <a
            href={`https://wa.me/${CONTACT_WHATSAPP}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-saas-text transition-colors duration-150 hover:border-saas-accent"
          >
            <MessageCircle className="h-4 w-4 text-saas-accent" />
            WhatsApp {CONTACT_WHATSAPP_LABEL}
          </a>
        </div>
      </Modal>
    </div>
  )
}
