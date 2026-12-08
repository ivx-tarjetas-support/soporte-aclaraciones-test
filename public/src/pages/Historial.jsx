import { useEffect, useMemo, useState } from 'react'
import { Download, Eraser, History, Loader2, Search } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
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
  { id: 'platacard', name: 'PlataCard' },
  { id: 'bancoppel', name: 'BanCoppel' },
  { id: 'scotiabank', name: 'Scotiabank' },
  { id: 'qr', name: 'QR' },
]

const EVENT_TYPES = [
  { id: 'todos', label: 'Todos los tipos' },
  { id: 'qr', label: 'QR' },
  { id: 'sesion', label: 'Sesión' },
  { id: 'enlace', label: 'Enlace' },
  { id: 'cliente', label: 'Cliente' },
]

const EVENT_LABELS = {
  login: 'Inicio de sesión',
  logout: 'Cierre de sesión',
  qr_escaneado: 'QR escaneado',
  cliente_creado: 'Cliente creado',
  cliente_actualizado: 'Cliente actualizado',
  cliente_finalizado: 'Cliente finalizado',
  cliente_eliminado: 'Cliente eliminado',
  enlace_creado: 'Enlace creado',
  enlace_copiado: 'Enlace copiado',
  enlace_revocado: 'Enlace revocado',
  enlace_regenerado: 'Enlace regenerado',
  enlace_eliminado: 'Enlace eliminado',
  enlace_generado: 'Enlace generado',
  sesion_finalizada: 'Sesión finalizada',
  sesion_movida: 'Sesión movida',
}

const PAGE_SIZE = 10

function eventTypeOf(evento) {
  const value = String(evento || '')
  if (value.startsWith('qr')) return 'qr'
  if (value.startsWith('sesion')) return 'sesion'
  if (value.startsWith('enlace')) return 'enlace'
  if (value.startsWith('cliente')) return 'cliente'
  return 'otro'
}

function eventLabel(evento) {
  return EVENT_LABELS[evento] || evento || 'Evento'
}

function normalizeEvent(item) {
  if (item?.evento) {
    return {
      id: item.id,
      timestamp: item.timestamp,
      evento: item.evento,
      cliente: item.cliente || '',
      banco: item.banco || '',
      descripcion: item.descripcion || '',
      estado: item.estado || '',
    }
  }

  const evento = item?.status === 'moved' ? 'sesion_movida' : 'sesion_finalizada'
  return {
    id: item?.id,
    timestamp: item?.closedAt || item?.createdAt,
    evento,
    cliente: item?.clientName || '',
    banco: item?.bankName || '',
    descripcion:
      item?.status === 'moved'
        ? `Sesión ${item?.id || ''} movida al historial`
        : `Sesión ${item?.id || ''} finalizada`,
    estado: item?.status === 'moved' ? 'movido' : 'completado',
  }
}

function formatStamp(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function startOfDay(value) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function endOfDay(value) {
  const date = new Date(`${value}T23:59:59.999`)
  return Number.isNaN(date.getTime()) ? null : date
}

function csvCell(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

function statusClass(estado) {
  const value = String(estado || '').toLowerCase()
  if (value === 'activo' || value === 'completado') return 'border-saas-accent/40 text-saas-accent'
  if (value === 'error' || value === 'eliminado' || value === 'revocado') {
    return 'border-red-500/30 text-red-300'
  }
  return 'border-saas-border text-saas-muted'
}

export default function Historial() {
  const { user, history, allHistory, setHistory, showToast, settings, canAccess } = useApp()
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [bankFilter, setBankFilter] = useState('todos')
  const [typeFilter, setTypeFilter] = useState('todos')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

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

  const events = useMemo(() => history.map(normalizeEvent).filter((item) => item.timestamp), [history])

  const banks = useMemo(() => {
    const names = new Set(BANKS.map((bank) => bank.name))
    events.forEach((item) => {
      if (item.banco) names.add(item.banco)
    })
    return [...names].sort((a, b) => a.localeCompare(b, 'es'))
  }, [events])

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    const from = fromDate ? startOfDay(fromDate) : null
    const to = toDate ? endOfDay(toDate) : null

    return events.filter((item) => {
      const stamp = new Date(item.timestamp)
      if (from && stamp < from) return false
      if (to && stamp > to) return false
      if (bankFilter !== 'todos' && item.banco !== bankFilter) return false
      if (typeFilter !== 'todos' && eventTypeOf(item.evento) !== typeFilter) return false
      if (search) {
        const haystack = [
          formatStamp(item.timestamp),
          eventLabel(item.evento),
          item.evento,
          item.cliente,
          item.banco,
          item.descripcion,
          item.estado,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(search)) return false
      }
      return true
    })
  }, [events, query, fromDate, toDate, bankFilter, typeFilter])

  useEffect(() => {
    setPage(1)
  }, [query, fromDate, toDate, bankFilter, typeFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const handleExport = async () => {
    if (!filtered.length) {
      showToast('No hay eventos para exportar', 'error')
      return
    }

    setExporting(true)
    try {
      await apiDelay()
      const header = ['Fecha/Hora', 'Evento', 'Cliente', 'Banco', 'Descripción', 'Estado']
      const rows = filtered.map((item) => [
        formatStamp(item.timestamp),
        eventLabel(item.evento),
        item.cliente,
        item.banco,
        item.descripcion,
        item.estado,
      ])
      const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `historial-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      showToast('Historial exportado exitosamente')
    } finally {
      setExporting(false)
    }
  }

  const handleClear = async () => {
    setClearing(true)
    try {
      await apiDelay()
      setHistory((prev) =>
        (Array.isArray(allHistory) ? allHistory : prev).filter((item) => !canAccess(user, item, 'write')),
      )
      setClearOpen(false)
      showToast('Historial limpiado exitosamente')
    } finally {
      setClearing(false)
    }
  }

  const fieldClass =
    'w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent'
  const tableBusy = exporting || clearing

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Historial</h2>
          <p className="mt-1 text-sm text-saas-muted">
            Consulta, filtra y exporta los eventos registrados en el panel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="btn-primary"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Exportar a CSV
          </button>
          <button
            type="button"
            onClick={() => {
              if (settings.confirmations === false) handleClear()
              else setClearOpen(true)
            }}
            className="btn-danger"
          >
            <Eraser className="h-4 w-4" />
            Limpiar Historial
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-saas-border bg-saas-card p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="relative text-sm xl:col-span-1" htmlFor="historial-buscar">
            <span className="sr-only">Buscar en el historial</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-saas-muted" />
            <input
              id="historial-buscar"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en el historial"
              className="w-full rounded-lg border border-saas-border bg-saas-dark py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-saas-accent"
            />
          </label>
          <label className="text-sm" htmlFor="historial-desde">
            <span className="mb-1.5 block text-saas-muted">Desde</span>
            <input
              id="historial-desde"
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="text-sm" htmlFor="historial-hasta">
            <span className="mb-1.5 block text-saas-muted">Hasta</span>
            <input
              id="historial-hasta"
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="text-sm" htmlFor="historial-banco">
            <span className="mb-1.5 block text-saas-muted">Banco</span>
            <select
            id="historial-banco"
            value={bankFilter}
            onChange={(event) => setBankFilter(event.target.value)}
            className={fieldClass}
          >
            <option value="todos">Todos los bancos</option>
            {banks.map((bank) => (
              <option key={bank} value={bank}>
                {bank}
              </option>
            ))}
            </select>
          </label>
          <label className="text-sm" htmlFor="historial-tipo">
            <span className="mb-1.5 block text-saas-muted">Tipo</span>
            <select
              id="historial-tipo"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className={fieldClass}
            >
              {EVENT_TYPES.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 overflow-x-auto">
          <TableBusy busy={tableBusy}>
            {loading ? (
              <PageLoader />
            ) : events.length === 0 ? (
              <EmptyState
                icon={History}
                title="No hay eventos registrados"
                description="Las acciones del panel aparecerán aquí cuando se registren con logEvent."
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Sin coincidencias"
                description="No hay eventos con esos filtros. Cambia el rango, el banco o el tipo."
              />
            ) : (
              <>
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="border-b border-saas-border text-saas-muted">
                    <tr>
                      <th className="px-3 py-3 font-medium">Fecha/Hora</th>
                      <th className="px-3 py-3 font-medium">Evento</th>
                      <th className="px-3 py-3 font-medium">Cliente</th>
                      <th className="px-3 py-3 font-medium">Banco</th>
                      <th className="px-3 py-3 font-medium">Descripción</th>
                      <th className="px-3 py-3 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={`${item.id}-${item.evento}-${item.timestamp}`} className="table-row">
                        <td className="whitespace-nowrap px-3 py-3 text-saas-muted">
                          {formatStamp(item.timestamp)}
                        </td>
                        <td className="px-3 py-3 font-medium">{eventLabel(item.evento)}</td>
                        <td className="px-3 py-3">{item.cliente || '—'}</td>
                        <td className="px-3 py-3">{item.banco || '—'}</td>
                        <td className="px-3 py-3 text-saas-muted">{item.descripcion || '—'}</td>
                        <td className="px-3 py-3">
                          <span className={`rounded-lg border px-2 py-1 text-xs capitalize ${statusClass(item.estado)}`}>
                            {item.estado || '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-between text-sm text-saas-muted">
                  <p>
                    {filtered.length} evento{filtered.length === 1 ? '' : 's'} · página {currentPage} de {totalPages}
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
        open={clearOpen}
        title="Limpiar historial"
        onClose={() => {
          if (!clearing) setClearOpen(false)
        }}
        onConfirm={handleClear}
        confirmLabel="Limpiar"
        loading={clearing}
      >
        <p>
          ¿Borrar todos los registros del historial? Esta acción no se puede deshacer y también
          elimina los cierres de sesión usados en el Dashboard.
        </p>
      </Modal>
    </section>
  )
}
