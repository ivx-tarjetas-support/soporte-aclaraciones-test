import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
import Modal from '../components/Modal'
import BotoneraTemplatesPanel from './BotoneraTemplatesPanel'
import ClientScreenThemeEditor from './ClientScreenThemeEditor'

const STATUSES = [
  { id: 'activo', label: 'Activo', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  { id: 'pausado', label: 'Pausado', dot: 'bg-amber-400', text: 'text-amber-300' },
  { id: 'desconectado', label: 'Desconectado', dot: 'bg-red-400', text: 'text-red-300' },
]

function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
        checked ? 'bg-saas-accent' : 'bg-saas-border'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          checked ? 'left-5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

export default function Configuracion() {
  const { user, setUser, settings, updateSettingsSecure, showToast, logEvent, can } = useApp()
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingSystem, setSavingSystem] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [name, setName] = useState(settings.name || user?.name || '')
  const [email, setEmail] = useState(settings.email || user?.email || '')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      await apiDelay()
      if (active) setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setName(settings.name || user?.name || '')
    setEmail(settings.email || user?.email || '')
  }, [settings.name, settings.email, user?.name, user?.email])

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    if (!can('manage_config')) {
      showToast('Solo administradores pueden cambiar la configuración', 'error')
      return
    }
    const nextName = name.trim()
    const nextEmail = email.trim()
    if (!nextName || !nextEmail || !nextEmail.includes('@')) {
      showToast('Completa un nombre y un correo válidos', 'error')
      return
    }

    setSavingProfile(true)
    try {
      await updateSettingsSecure({ name: nextName, email: nextEmail })
      setUser((prev) => (prev ? { ...prev, name: nextName } : prev))
      logEvent({
        evento: 'perfil_actualizado',
        cliente: nextName,
        banco: '',
        descripcion: `Perfil actualizado (${nextEmail})`,
        estado: 'completado',
      })
      showToast('Perfil actualizado exitosamente')
    } catch {
      /* deny toast */
    } finally {
      setSavingProfile(false)
    }
  }

  const handleStatus = async (systemStatus) => {
    if (systemStatus === settings.systemStatus) return
    setSavingSystem(true)
    try {
      await updateSettingsSecure({ systemStatus })
      logEvent({
        evento: 'sistema_actualizado',
        cliente: settings.name || user?.name || '',
        banco: '',
        descripcion: `Estado del sistema: ${systemStatus}`,
        estado: systemStatus,
      })
      showToast('Estado del sistema actualizado')
    } catch {
      /* deny toast */
    } finally {
      setSavingSystem(false)
    }
  }

  const handlePreference = async (key, value) => {
    setSavingSystem(true)
    try {
      await updateSettingsSecure({
        [key]: value,
        notifications: key === 'toasts' ? value : settings.notifications,
      })
      showToast('Preferencias actualizadas')
    } catch {
      /* deny toast */
    } finally {
      setSavingSystem(false)
    }
  }

  const handleResetDemo = async () => {
    setResetting(true)
    try {
      await apiDelay()
      showToast('Datos demo restablecidos. Recargando…', 'success', { force: true })
      await new Promise((resolve) => setTimeout(resolve, 900))
      localStorage.clear()
      window.location.reload()
    } finally {
      setResetting(false)
    }
  }

  const fieldClass =
    'mt-1.5 w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent'
  const currentStatus = STATUSES.find((item) => item.id === settings.systemStatus) || STATUSES[0]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-7 w-7 animate-spin text-saas-accent" />
      </div>
    )
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Configuración</h2>
        <p className="mt-1 text-sm text-saas-muted">
          Actualiza tu perfil y el estado operativo del panel.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-saas-border bg-saas-card p-5">
          <h3 className="text-sm font-semibold">Perfil</h3>
          <p className="mt-1 text-xs text-saas-muted">Nombre y correo se guardan en settings.</p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <label className="block text-sm" htmlFor="config-nombre">
              Nombre
              <input
                id="config-nombre"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={fieldClass}
                placeholder="Nombre visible"
              />
            </label>
            <label className="block text-sm" htmlFor="config-email">
              Correo electrónico
              <input
                id="config-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClass}
                placeholder="correo@empresa.com"
              />
            </label>
            <button
              type="submit"
              disabled={savingProfile}
              className="btn-primary"
            >
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar perfil
            </button>
          </form>
        </article>

        <article className="rounded-lg border border-saas-border bg-saas-card p-5">
          <h3 className="text-sm font-semibold">Ajustes del sistema</h3>
          <p className="mt-1 text-xs text-saas-muted">Estado global, toasts y confirmaciones.</p>

          <div className="mt-5">
            <p className="text-sm text-saas-muted">Estado del sistema</p>
            <div className="mt-2 flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${currentStatus.dot}`} />
              <span className={`text-sm font-medium ${currentStatus.text}`}>{currentStatus.label}</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {STATUSES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={savingSystem}
                  onClick={() => handleStatus(item.id)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors duration-150 disabled:opacity-50 ${
                    settings.systemStatus === item.id
                      ? 'border-saas-accent bg-saas-dark'
                      : 'border-saas-border text-saas-muted hover:border-saas-accent hover:text-saas-text'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4 border-t border-saas-border pt-5">
            <p className="text-sm text-saas-muted">Preferencias</p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Toasts</p>
                <p className="text-xs text-saas-muted">Mostrar notificaciones de acciones.</p>
              </div>
              <Switch
                label="Toasts"
                checked={settings.toasts !== false}
                disabled={savingSystem}
                onChange={(value) => handlePreference('toasts', value)}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Confirmaciones de modales</p>
                <p className="text-xs text-saas-muted">Pedir confirmación antes de salir o borrar.</p>
              </div>
              <Switch
                label="Confirmaciones de modales"
                checked={settings.confirmations !== false}
                disabled={savingSystem}
                onChange={(value) => handlePreference('confirmations', value)}
              />
            </div>
          </div>
        </article>
      </div>

      <BotoneraTemplatesPanel />

      <ClientScreenThemeEditor />

      <article className="rounded-lg border border-red-500/40 bg-red-500/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-red-200">Zona de peligro</h3>
            <p className="mt-1 text-sm text-red-200/80">
              Restablece clientes, enlaces, sesiones, historial y ajustes. Volverás al estado inicial
              de la demo.
            </p>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-red-500"
            >
              Restablecer Datos Demo
            </button>
          </div>
        </div>
      </article>

      <Modal
        open={resetOpen}
        danger
        title="Restablecer datos demo"
        confirmLabel="Restablecer"
        loading={resetting}
        onClose={() => {
          if (!resetting) setResetOpen(false)
        }}
        onConfirm={handleResetDemo}
      >
        <p>
          Esta acción borra todo el almacenamiento local y recarga la aplicación. No se puede
          deshacer.
        </p>
      </Modal>
    </section>
  )
}
