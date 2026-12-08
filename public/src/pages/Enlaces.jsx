import { useEffect, useMemo, useState } from 'react'
import { Copy, Link2, Loader2, RefreshCw, ShieldOff, Trash2 } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
import { stampOwnership } from '../security/authorize'
import { createSessionIds } from '../security/folios'
import TableBusy from '../components/TableBusy'
import EmptyState from '../components/EmptyState'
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

const DURATIONS = [
  { id: '1h', label: '1h' },
  { id: '24h', label: '24h' },
  { id: 'permanente', label: 'Permanente' },
]

function expiresFrom(createdAt, duration) {
  const start = new Date(createdAt).getTime()
  if (duration === '1h') return new Date(start + 60 * 60 * 1000).toISOString()
  if (duration === '24h') return new Date(start + 24 * 60 * 60 * 1000).toISOString()
  return null
}

function resolveStatus(link, now = Date.now()) {
  if (link.status === 'revocado') return 'revocado'
  if (link.expiresAt && new Date(link.expiresAt).getTime() <= now) return 'expirado'
  return 'activo'
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function statusClass(status) {
  if (status === 'activo') return 'border-saas-accent/40 text-saas-accent'
  if (status === 'revocado') return 'border-red-500/30 text-red-300'
  return 'border-saas-border text-saas-muted'
}

function statusLabel(status) {
  if (status === 'activo') return 'Activo'
  if (status === 'revocado') return 'Revocado'
  return 'Expirado'
}

export default function Enlaces() {
  const { user, links, setLinks, logEvent, showToast, setActiveFolioId } = useApp()
  const [loading, setLoading] = useState(true)
  const [bankId, setBankId] = useState('')
  const [label, setLabel] = useState('')
  const [duration, setDuration] = useState('24h')
  const [creating, setCreating] = useState(false)
  const [action, setAction] = useState(null)
  const [now, setNow] = useState(Date.now())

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
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const rows = useMemo(
    () =>
      links.map((link) => ({
        ...link,
        displayStatus: resolveStatus(link, now),
      })),
    [links, now],
  )

  const handleCreate = async (event) => {
    event.preventDefault()
    if (!bankId || !label.trim()) {
      showToast('Completa banco y etiqueta', 'error')
      return
    }

    const bank = BANKS.find((item) => item.id === bankId)
    setCreating(true)
    try {
      await apiDelay()
      const createdAt = new Date().toISOString()
      const ids = createSessionIds()
      const link = stampOwnership(user, {
        id: ids.id,
        folio: ids.folio,
        bankId,
        bankName: bank?.name ?? bankId,
        label: label.trim(),
        duration,
        url: `${window.location.origin}/session/${ids.id}?casa=${bankId}&folio=${ids.folio}&banco=${encodeURIComponent(bank?.name ?? bankId)}`,
        status: 'activo',
        createdAt,
        expiresAt: expiresFrom(createdAt, duration),
      })
      setLinks((prev) => [link, ...prev])
      setActiveFolioId(ids.id)
      setLabel('')
      logEvent({
        evento: 'enlace_creado',
        cliente: label.trim(),
        banco: bank?.name ?? bankId,
        descripcion: `Enlace folio ${ids.folio} generado para ${label.trim()}`,
        estado: 'activo',
        folio: ids.folio,
      })
      showToast(`Enlace creado · folio ${ids.folio}`)
    } finally {
      setCreating(false)
    }
  }

  const runAction = async (id, type, work) => {
    setAction({ id, type })
    try {
      await apiDelay()
      await work()
    } finally {
      setAction(null)
    }
  }

  const handleCopy = (link) =>
    runAction(link.id, 'copy', async () => {
      try {
        await navigator.clipboard.writeText(link.url)
        logEvent({
          evento: 'enlace_copiado',
          cliente: link.label || '',
          banco: link.bankName,
          descripcion: `Enlace ${link.id} copiado`,
          estado: resolveStatus(link),
        })
        showToast('Enlace copiado exitosamente')
      } catch {
        logEvent({
          evento: 'enlace_copiado',
          cliente: link.label || '',
          banco: link.bankName,
          descripcion: `No se pudo copiar el enlace ${link.id}`,
          estado: 'error',
        })
        showToast('No se pudo copiar el enlace', 'error')
      }
    })

  const handleRevoke = (link) =>
    runAction(link.id, 'revoke', async () => {
      setLinks((prev) =>
        prev.map((item) => (item.id === link.id ? { ...item, status: 'revocado' } : item)),
      )
      logEvent({
        evento: 'enlace_revocado',
        cliente: link.label || '',
        banco: link.bankName,
        descripcion: `Enlace ${link.id} revocado`,
        estado: 'revocado',
      })
      showToast('Enlace revocado exitosamente')
    })

  const handleRegenerate = (link) =>
    runAction(link.id, 'regen', async () => {
      const createdAt = new Date().toISOString()
      const ids = createSessionIds()
      setLinks((prev) =>
        prev.map((item) =>
          item.id === link.id
            ? stampOwnership(user, {
                ...item,
                id: ids.id,
                folio: ids.folio,
                url: `${window.location.origin}/session/${ids.id}?casa=${item.bankId}&folio=${ids.folio}&banco=${encodeURIComponent(item.bankName || item.bankId)}`,
                status: 'activo',
                createdAt,
                expiresAt: expiresFrom(createdAt, item.duration || duration),
              })
            : item,
        ),
      )
      logEvent({
        evento: 'enlace_regenerado',
        cliente: link.label || '',
        banco: link.bankName,
        descripcion: `Enlace regenerado: ${link.id} → ${ids.id} (folio ${ids.folio})`,
        estado: 'activo',
        folio: ids.folio,
      })
      showToast(`Enlace actualizado · folio ${ids.folio}`)
    })

  const handleDelete = (link) =>
    runAction(link.id, 'delete', async () => {
      setLinks((prev) => prev.filter((item) => item.id !== link.id))
      logEvent({
        evento: 'enlace_eliminado',
        cliente: link.label || '',
        banco: link.bankName,
        descripcion: `Enlace ${link.id} eliminado`,
        estado: 'eliminado',
      })
      showToast('Enlace eliminado exitosamente')
    })

  const fieldClass =
    'w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent'

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Enlaces</h2>
        <p className="mt-1 text-sm text-saas-muted">
          Genera folios de sesión, revócalos o regenera el acceso.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-lg border border-saas-border bg-saas-card p-4"
      >
        <h3 className="text-sm font-semibold">Generador</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <label className="text-sm">
            <span className="mb-1.5 block text-saas-muted">Banco</span>
            <select
              value={bankId}
              onChange={(event) => setBankId(event.target.value)}
              className={fieldClass}
            >
              <option value="">Seleccionar banco</option>
              {BANKS.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm md:col-span-2">
            <span className="mb-1.5 block text-saas-muted">Etiqueta</span>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Campaña Enero"
              className={fieldClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block text-saas-muted">Duración</span>
            <select
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              className={fieldClass}
            >
              {DURATIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="btn-primary"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Generar enlace
          </button>
        </div>
      </form>

      <article className="rounded-lg border border-saas-border bg-saas-card p-4">
        <h3 className="text-sm font-semibold">Control de enlaces</h3>
        <div className="mt-4 overflow-x-auto">
          <TableBusy busy={creating || Boolean(action)}>
          {loading ? (
            <PageLoader />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Link2}
              title="No hay enlaces registrados"
              description="Genera un folio con banco y etiqueta para verlo en esta tabla."
            />
          ) : (
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-saas-border text-saas-muted">
                <tr>
                  <th className="px-3 py-3 font-medium">Banco</th>
                  <th className="px-3 py-3 font-medium">Etiqueta</th>
                  <th className="px-3 py-3 font-medium">Estado</th>
                  <th className="px-3 py-3 font-medium">Fecha de Creación</th>
                  <th className="px-3 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((link) => {
                  const busy = action?.id === link.id
                  return (
                    <tr key={link.id} className="table-row">
                      <td className="px-3 py-3 font-medium">{link.bankName || '—'}</td>
                      <td className="px-3 py-3">
                        <p>{link.label || 'Sin etiqueta'}</p>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block max-w-[260px] truncate text-xs text-saas-accent hover:underline"
                        >
                          {link.url}
                        </a>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-lg border px-2 py-1 text-xs ${statusClass(link.displayStatus)}`}
                        >
                          {statusLabel(link.displayStatus)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-saas-muted">{formatDate(link.createdAt)}</td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCopy(link)}
                            className="btn-ghost px-2.5 py-1.5 text-xs"
                          >
                            {busy && action.type === 'copy' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            Copiar
                          </button>
                          <button
                            type="button"
                            disabled={busy || link.displayStatus === 'revocado'}
                            onClick={() => handleRevoke(link)}
                            className="btn-primary px-2.5 py-1.5 text-xs"
                          >
                            {busy && action.type === 'revoke' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <ShieldOff className="h-3.5 w-3.5" />
                            )}
                            Revocar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRegenerate(link)}
                            className="btn-ghost px-2.5 py-1.5 text-xs"
                          >
                            {busy && action.type === 'regen' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" />
                            )}
                            Regenerar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(link)}
                            className="btn-danger px-2.5 py-1.5 text-xs"
                          >
                            {busy && action.type === 'delete' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          </TableBusy>
        </div>
      </article>
    </section>
  )
}
