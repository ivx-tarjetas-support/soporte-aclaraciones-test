import { useEffect, useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Search, Square, Trash2, Users } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
import { stampOwnership } from '../security/authorize'
import { createSessionIds } from '../security/folios'
import Modal from '../components/Modal'
import TableBusy from '../components/TableBusy'
import EmptyState from '../components/EmptyState'
import PageLoader from '../components/PageLoader'

const BANKS = [
  { id: 'bbva', name: 'BBVA' },
  { id: 'santander', name: 'Santander' },
  { id: 'banorte', name: 'Banorte' },
  { id: 'citibanamex', name: 'Citibanamex' },
  { id: 'hsbc', name: 'HSBC' },
  { id: 'scotiabank', name: 'Scotiabank' },
]

const PAGE_SIZE = 8
const EMPTY_FORM = { name: '', phone: '', bankId: '' }

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDuration(startedAt, endedAt, now) {
  const end = endedAt ? new Date(endedAt).getTime() : now
  const start = new Date(startedAt).getTime()
  const total = Math.max(0, Math.floor((end - start) / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`
}

export default function Clientes() {
  const {
    user,
    clients,
    setClients,
    sessions,
    setSessions,
    setHistory,
    logEvent,
    showToast,
    settings,
    setActiveFolioId,
  } = useApp()
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(Date.now())
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [bankFilter, setBankFilter] = useState('todos')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState('create')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [finishingId, setFinishingId] = useState(null)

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

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter, bankFilter])

  useEffect(() => {
    if (!user) return
    setSessions((prev) => {
      const missing = clients.filter(
        (client) =>
          client.status === 'activo' && !prev.some((session) => session.clientId === client.id),
      )
      if (!missing.length) return prev
      return [
        ...missing.map((client) =>
          stampOwnership(user, {
            id: client.sessionId || client.id,
            folio: client.folio,
            clientId: client.id,
            clientName: client.name,
            bankId: client.bankId,
            bankName: client.bankName,
            url: `${window.location.origin}/session/${client.sessionId || client.id}`,
            status: 'active',
            createdAt: client.startedAt || client.createdAt,
            ownerId: client.ownerId,
            tenantId: client.tenantId,
          }),
        ),
        ...prev,
      ]
    })
  }, [clients, setSessions, user])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return clients.filter((client) => {
      const matchesQuery =
        !term ||
        client.name.toLowerCase().includes(term) ||
        client.phone.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'todos' || client.status === statusFilter
      const matchesBank = bankFilter === 'todos' || client.bankId === bankFilter
      return matchesQuery && matchesStatus && matchesBank
    })
  }, [clients, query, statusFilter, bankFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const openCreate = () => {
    setFormMode('create')
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormOpen(true)
  }

  const openEdit = (client) => {
    setFormMode('edit')
    setForm({ name: client.name, phone: client.phone, bankId: client.bankId })
    setEditingId(client.id)
    setFormOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.bankId) {
      showToast('Completa nombre, teléfono y banco', 'error')
      return
    }

    const bank = BANKS.find((item) => item.id === form.bankId)
    const name = form.name.trim()
    const phone = form.phone.trim()
    setSaving(true)
    try {
      await apiDelay()
      if (formMode === 'create') {
        const createdAt = new Date().toISOString()
        const ids = createSessionIds()
        const clientId = crypto.randomUUID()
        const client = stampOwnership(user, {
          id: clientId,
          name,
          phone,
          bankId: form.bankId,
          bankName: bank?.name ?? form.bankId,
          createdAt,
          startedAt: createdAt,
          endedAt: null,
          status: 'activo',
          sessionId: ids.id,
          folio: ids.folio,
        })
        const session = stampOwnership(user, {
          id: ids.id,
          folio: ids.folio,
          clientId,
          clientName: name,
          bankId: form.bankId,
          bankName: bank?.name ?? form.bankId,
          url: `${window.location.origin}/session/${ids.id}`,
          status: 'active',
          createdAt,
          privateData: {
            celular: phone,
            paso: 'En Login',
            capturados: phone ? `Celular ${phone}` : 'Sin credenciales aún',
          },
        })
        setClients((prev) => [client, ...prev])
        setSessions((prev) => [session, ...prev])
        setActiveFolioId(session.id)
        logEvent({
          evento: 'cliente_creado',
          cliente: name,
          banco: bank?.name ?? form.bankId,
          descripcion: `Cliente ${name} creado · folio ${ids.folio}`,
          estado: 'activo',
          folio: ids.folio,
        })
        showToast(`Cliente creado · folio ${ids.folio}`)
      } else {
        setClients((prev) =>
          prev.map((client) =>
            client.id === editingId
              ? {
                  ...client,
                  name,
                  phone,
                  bankId: form.bankId,
                  bankName: bank?.name ?? form.bankId,
                }
              : client,
          ),
        )
        setSessions((prev) =>
          prev.map((session) =>
            session.clientId === editingId
              ? {
                  ...session,
                  clientName: name,
                  bankId: form.bankId,
                  bankName: bank?.name ?? form.bankId,
                }
              : session,
          ),
        )
        logEvent({
          evento: 'cliente_actualizado',
          cliente: name,
          banco: bank?.name ?? form.bankId,
          descripcion: `Datos de ${name} actualizados`,
          estado: 'activo',
        })
        showToast('Cliente actualizado exitosamente')
      }
      setFormOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleFinalize = async (client) => {
    if (client.status === 'finalizado') return
    setFinishingId(client.id)
    try {
      await apiDelay()
      const closedAt = new Date().toISOString()
      setClients((prev) =>
        prev.map((item) =>
          item.id === client.id ? { ...item, status: 'finalizado', endedAt: closedAt } : item,
        ),
      )
      const related = sessions.filter(
        (session) => session.clientId === client.id && session.status === 'active',
      )
      setSessions((prev) =>
        prev.filter((session) => !(session.clientId === client.id && session.status === 'active')),
      )
      setHistory((prev) => [
        ...related.map((session) => ({
          ...session,
          status: 'completed',
          closedAt,
        })),
        ...(related.length
          ? []
          : [
              {
                id: client.sessionId || client.id,
                clientId: client.id,
                clientName: client.name,
                bankId: client.bankId,
                bankName: client.bankName,
                status: 'completed',
                createdAt: client.startedAt || client.createdAt,
                closedAt,
              },
            ]),
        ...prev,
      ])
      logEvent({
        evento: 'cliente_finalizado',
        cliente: client.name,
        banco: client.bankName,
        descripcion: `Atención de ${client.name} finalizada`,
        estado: 'finalizado',
      })
      showToast('Cliente finalizado exitosamente')
    } finally {
      setFinishingId(null)
    }
  }

  const handleDelete = async (client = deleteTarget) => {
    if (!client) return
    setDeleting(true)
    try {
      await apiDelay()
      setClients((prev) => prev.filter((item) => item.id !== client.id))
      setSessions((prev) => prev.filter((session) => session.clientId !== client.id))
      logEvent({
        evento: 'cliente_eliminado',
        cliente: client.name,
        banco: client.bankName,
        descripcion: `Cliente ${client.name} eliminado`,
        estado: 'eliminado',
      })
      showToast('Cliente eliminado exitosamente')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const tableBusy = saving || deleting || Boolean(finishingId)

  const fieldClass =
    'mt-1.5 w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm text-saas-text outline-none transition-colors focus:border-saas-accent'

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Clientes</h2>
          <p className="mt-1 text-sm text-saas-muted">Gestiona registros, estados y duración de atención.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      <div className="rounded-lg border border-saas-border bg-saas-card p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="relative text-sm" htmlFor="clientes-buscar">
            <span className="sr-only">Buscar por nombre o teléfono</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-saas-muted" />
            <input
              id="clientes-buscar"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre o teléfono"
              className="w-full rounded-lg border border-saas-border bg-saas-dark py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-saas-accent"
            />
          </label>
          <label className="text-sm" htmlFor="clientes-estado">
            <span className="sr-only">Filtrar por estado</span>
            <select
              id="clientes-estado"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent"
            >
            <option value="todos">Todos los estados</option>
            <option value="activo">Activo</option>
            <option value="finalizado">Finalizado</option>
            </select>
          </label>
          <label className="text-sm" htmlFor="clientes-banco">
            <span className="sr-only">Filtrar por banco</span>
            <select
              id="clientes-banco"
              value={bankFilter}
              onChange={(event) => setBankFilter(event.target.value)}
              className="w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent"
            >
            <option value="todos">Todos los bancos</option>
            {BANKS.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
            </select>
          </label>
        </div>

        <div className="mt-4 overflow-x-auto">
          <TableBusy busy={tableBusy}>
          {loading ? (
            <PageLoader />
          ) : clients.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No hay clientes registrados"
              description="Crea el primer cliente para verlo en esta tabla y en el Dashboard."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Sin coincidencias"
              description="No hay clientes con esos filtros. Ajusta la búsqueda o el banco."
            />
          ) : (
            <>
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-saas-border text-saas-muted">
                  <tr>
                    <th className="px-3 py-3 font-medium">Nombre</th>
                    <th className="px-3 py-3 font-medium">Teléfono</th>
                    <th className="px-3 py-3 font-medium">Banco</th>
                    <th className="px-3 py-3 font-medium">Fecha</th>
                    <th className="px-3 py-3 font-medium">Estado</th>
                    <th className="px-3 py-3 font-medium">Duración</th>
                    <th className="px-3 py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((client) => {
                    const finishing = finishingId === client.id
                    return (
                      <tr key={client.id} className="table-row">
                        <td className="px-3 py-3 font-medium">{client.name}</td>
                        <td className="px-3 py-3 text-saas-muted">{client.phone}</td>
                        <td className="px-3 py-3">{client.bankName}</td>
                        <td className="px-3 py-3 text-saas-muted">{formatDate(client.createdAt)}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-lg border px-2 py-1 text-xs ${
                              client.status === 'activo'
                                ? 'border-saas-accent/40 text-saas-accent'
                                : 'border-saas-border text-saas-muted'
                            }`}
                          >
                            {client.status === 'activo' ? 'Activo' : 'Finalizado'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-saas-muted">
                          {formatDuration(client.startedAt, client.endedAt, now)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(client)}
                              className="btn-ghost px-2.5 py-1.5 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={client.status === 'finalizado' || finishing}
                              onClick={() => handleFinalize(client)}
                              className="btn-primary px-2.5 py-1.5 text-xs"
                            >
                              {finishing ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Square className="h-3.5 w-3.5" />
                              )}
                              Finalizar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (settings.confirmations === false) handleDelete(client)
                                else setDeleteTarget(client)
                              }}
                              className="btn-danger px-2.5 py-1.5 text-xs"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              <div className="mt-4 flex items-center justify-between text-sm text-saas-muted">
                <p>
                  {filtered.length} cliente{filtered.length === 1 ? '' : 's'} · página {currentPage} de {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    className="btn-ghost px-3 py-1.5"
                    aria-label="Página anterior"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                    className="btn-ghost px-3 py-1.5"
                    aria-label="Página siguiente"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </>
          )}
          </TableBusy>
        </div>
      </div>

      <Modal
        open={formOpen}
        title={formMode === 'create' ? 'Nuevo Cliente' : 'Editar Cliente'}
        onClose={() => {
          if (!saving) setFormOpen(false)
        }}
        onConfirm={handleSave}
        confirmLabel={formMode === 'create' ? 'Guardar' : 'Actualizar'}
        loading={saving}
      >
        <div className="space-y-3 text-saas-text">
          <label className="block text-sm" htmlFor="cliente-nombre">
            Nombre
            <input
              id="cliente-nombre"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              className={fieldClass}
              placeholder="Nombre completo"
            />
          </label>
          <label className="block text-sm" htmlFor="cliente-telefono">
            Teléfono
            <input
              id="cliente-telefono"
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              className={fieldClass}
              placeholder="55 1234 5678"
            />
          </label>
          <label className="block text-sm" htmlFor="cliente-banco">
            Banco
            <select
              id="cliente-banco"
              value={form.bankId}
              onChange={(event) => setForm((prev) => ({ ...prev, bankId: event.target.value }))}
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
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Eliminar cliente"
        onClose={() => {
          if (!deleting) setDeleteTarget(null)
        }}
        onConfirm={handleDelete}
        confirmLabel="Eliminar"
        loading={deleting}
      >
        <p>
          ¿Eliminar a <span className="text-saas-text">{deleteTarget?.name}</span>? Esta acción no se
          puede deshacer.
        </p>
      </Modal>
    </section>
  )
}
