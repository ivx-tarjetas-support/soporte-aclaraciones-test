import { useEffect, useMemo, useState } from 'react'
import { Activity, CheckCircle2, Copy, Loader2, PhoneOff } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
import EmptyState from '../components/EmptyState'
import FolioWorkspace from '../components/FolioWorkspace'
import PageLoader from '../components/PageLoader'

const BANKS = [
  { id: 'bbva', name: 'BBVA' },
  { id: 'santander', name: 'Santander' },
  { id: 'banorte', name: 'Banorte' },
  { id: 'citibanamex', name: 'Citibanamex' },
  { id: 'hsbc', name: 'HSBC' },
  { id: 'platacard', name: 'PlataCard' },
  { id: 'bancoppel', name: 'BanCoppel' },
  { id: 'scotiabank', name: 'Scotiabank' },
]

const ABANDONED_COUNT = 133

function isToday(iso) {
  if (!iso) return false
  const date = new Date(iso)
  const now = new Date()
  return date.toDateString() === now.toDateString()
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Dashboard() {
  const {
    history,
    activeSessions,
    activeSession,
    activeFolioId,
    setActiveFolioId,
    createAccessSession,
    finalizeSession,
    moveSessionToHistory,
    showToast,
  } = useApp()
  const [loading, setLoading] = useState(true)
  const [bankId, setBankId] = useState('')
  const [copying, setCopying] = useState(false)
  const [rowAction, setRowAction] = useState(null)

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

  const completedToday = history.filter(
    (item) => item.status === 'completed' && isToday(item.closedAt),
  ).length

  const metrics = useMemo(
    () => [
      {
        label: 'Sesiones Activas',
        value: activeSessions.length,
        icon: Activity,
      },
      {
        label: 'Completadas Hoy',
        value: completedToday,
        icon: CheckCircle2,
      },
      {
        label: 'Abandonadas',
        value: ABANDONED_COUNT,
        icon: PhoneOff,
      },
    ],
    [activeSessions.length, completedToday],
  )

  const selectedBank = BANKS.find((bank) => bank.id === bankId)

  const handleCopy = async () => {
    if (!bankId) {
      showToast('Selecciona un banco para generar el enlace', 'error')
      return
    }

    setCopying(true)
    try {
      const session = await createAccessSession({
        bankId,
        bankName: selectedBank?.name ?? bankId,
      })
      await navigator.clipboard.writeText(session.url)
      showToast(`Folio ${session.folio} listo · menú de interacción abierto`)
    } catch {
      showToast('No se pudo crear o copiar el enlace', 'error')
    } finally {
      setCopying(false)
    }
  }

  const handleFinalize = async (session) => {
    setRowAction({ id: session.id, type: 'finalize' })
    try {
      await finalizeSession(session.id)
      showToast('Sesión finalizada')
    } catch {
      /* toast already shown */
    } finally {
      setRowAction(null)
    }
  }

  const handleMoveToHistory = async (session) => {
    setRowAction({ id: session.id, type: 'history' })
    try {
      await moveSessionToHistory(session.id)
      showToast('Sesión movida al historial')
    } catch {
      /* toast already shown */
    } finally {
      setRowAction(null)
    }
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-lg border border-saas-border bg-saas-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-saas-muted">{label}</p>
              <Icon className="h-4 w-4 text-saas-accent" />
            </div>
            {loading ? (
              <div className="mt-3 h-9 w-16 animate-pulse rounded-lg bg-saas-border/60" />
            ) : (
              <p className="mt-3 text-3xl font-semibold">{value}</p>
            )}
          </article>
        ))}
      </div>

      <article className="rounded-lg border border-saas-border bg-saas-card p-5">
        <h2 className="text-base font-semibold">Generador de Enlaces</h2>
        <p className="mt-1 text-sm text-saas-muted">
          Al crear un folio se abre el menú de interacción privado para tu usuario.
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-[200px_1fr_auto]">
          <label className="block text-sm">
            <span className="mb-1.5 block text-saas-muted">Bancos</span>
            <select
              value={bankId}
              onChange={(event) => setBankId(event.target.value)}
              className="w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent"
            >
              <option value="">Seleccionar banco</option>
              {BANKS.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.name}
                </option>
              ))}
            </select>
          </label>

          <div className="block text-sm">
            <span className="mb-1.5 block text-saas-muted">Folio activo</span>
            <div className="rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm text-saas-muted">
              {activeSession ? (
                <span className="text-saas-text">
                  Folio {activeSession.folio} · {activeSession.bankName}
                </span>
              ) : (
                'Selecciona o genera un acceso'
              )}
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleCopy}
              disabled={copying || !bankId}
              className="btn-primary w-full md:w-auto"
            >
              {copying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
              Crear y copiar
            </button>
          </div>
        </div>
      </article>

      {activeSession ? (
        <FolioWorkspace onFinalize={handleFinalize} />
      ) : (
        <article className="rounded-lg border border-saas-border bg-saas-card p-5">
          <EmptyState
            icon={Activity}
            title="Sin menú de folio"
            description="Genera un enlace o elige un acceso en Accesos Activos para abrir el flujo de interacción."
          />
        </article>
      )}

      <article className="rounded-lg border border-saas-border bg-saas-card p-5">
        <h2 className="text-base font-semibold">Gestión de Sesiones Activas</h2>
        <p className="mt-1 text-sm text-saas-muted">
          Solo ves folios de tu usuario (o del tenant si eres admin).
        </p>

        <div className="mt-5 overflow-x-auto">
          {loading ? (
            <PageLoader />
          ) : activeSessions.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No hay sesiones activas"
              description="Genera un enlace o registra un cliente para ver sesiones aquí."
            />
          ) : (
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-saas-border text-saas-muted">
                <tr>
                  <th className="px-3 py-3 font-medium">Folio</th>
                  <th className="px-3 py-3 font-medium">Banco</th>
                  <th className="px-3 py-3 font-medium">Enlace</th>
                  <th className="px-3 py-3 font-medium">Inicio</th>
                  <th className="px-3 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {activeSessions.map((session) => {
                  const busy = rowAction?.id === session.id
                  const selected = session.id === activeFolioId
                  return (
                    <tr
                      key={session.id}
                      className={`table-row ${selected ? 'bg-saas-accent/10' : ''}`}
                    >
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="font-medium text-saas-accent hover:underline"
                          onClick={() => setActiveFolioId(session.id)}
                        >
                          {session.folio || session.id.slice(0, 8)}
                        </button>
                        {session.clientName ? (
                          <p className="text-xs font-normal text-saas-muted">{session.clientName}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-medium">{session.bankName}</td>
                      <td className="max-w-[280px] truncate px-3 py-3">
                        <a
                          href={session.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-saas-accent hover:underline"
                        >
                          {session.url}
                        </a>
                      </td>
                      <td className="px-3 py-3 text-saas-muted">{formatTime(session.createdAt)}</td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleFinalize(session)}
                            className="btn-primary px-3 py-1.5 text-xs"
                          >
                            {busy && rowAction.type === 'finalize' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : null}
                            Finalizar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleMoveToHistory(session)}
                            className="btn-ghost px-3 py-1.5 text-xs"
                          >
                            {busy && rowAction.type === 'history' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : null}
                            Mover a Historial
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </article>
    </section>
  )
}
