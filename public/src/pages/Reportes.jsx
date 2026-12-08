import { useEffect, useMemo, useState } from 'react'
import { Activity, BarChart3, CheckCircle2, Download, Loader2, Percent, PhoneOff } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiDelay, useApp } from '../context/AppContext'
import {
  conversionRate,
  countMetrics,
  groupByBank,
  groupByDate,
  normalizeHistory,
} from '../utils/reportHelpers'
import TableBusy from '../components/TableBusy'
import EmptyState from '../components/EmptyState'
import PageLoader from '../components/PageLoader'

const PERIODS = [
  { id: 'hoy', label: 'Hoy' },
  { id: '7d', label: 'Últimos 7 días' },
  { id: '30d', label: 'Últimos 30 días' },
  { id: 'custom', label: 'Personalizado' },
]

const PIE_COLORS = ['#3b82f6', '#38bdf8', '#94a3b8', '#f87171', '#22c55e', '#eab308', '#a78bfa']

const TOOLTIP_STYLE = {
  backgroundColor: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f8fafc',
}

function endOfToday() {
  const date = new Date()
  date.setHours(23, 59, 59, 999)
  return date
}

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function rangeFor(period, fromDate, toDate) {
  const end = endOfToday()

  if (period === 'hoy') return { start: startOfToday(), end }

  if (period === '7d') {
    const start = startOfToday()
    start.setDate(start.getDate() - 6)
    return { start, end }
  }

  if (period === '30d') {
    const start = startOfToday()
    start.setDate(start.getDate() - 29)
    return { start, end }
  }

  const start = fromDate ? new Date(`${fromDate}T00:00:00`) : startOfToday()
  const customEnd = toDate ? new Date(`${toDate}T23:59:59.999`) : end
  return { start, end: customEnd }
}

function inRange(iso, start, end) {
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return false
  return time >= start.getTime() && time <= end.getTime()
}

function csvCell(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

function bankRate(row) {
  const total = row.completadas + row.abandonadas
  if (total <= 0) return row.accesos > 0 ? 0 : 0
  return Number(((row.completadas / total) * 100).toFixed(1))
}

function ChartCard({ title, hint, children }) {
  return (
    <article className="flex min-h-[280px] flex-col rounded-lg border border-saas-border bg-saas-card p-5">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-xs text-saas-muted">{hint}</p>
      </div>
      <div className="mt-4 min-h-[220px] flex-1">{children}</div>
    </article>
  )
}

function ChartEmpty({ message }) {
  return <EmptyState icon={BarChart3} title={message} />
}

export default function Reportes() {
  const { history, showToast } = useApp()
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [period, setPeriod] = useState('7d')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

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
  }, [period, fromDate, toDate])

  const range = useMemo(() => rangeFor(period, fromDate, toDate), [period, fromDate, toDate])

  const rangedHistory = useMemo(
    () => normalizeHistory(history).filter((item) => inRange(item.timestamp, range.start, range.end)),
    [history, range],
  )

  const metrics = useMemo(() => countMetrics(rangedHistory), [rangedHistory])
  const rate = useMemo(() => conversionRate(rangedHistory), [rangedHistory])
  const trend = useMemo(
    () => groupByDate(rangedHistory, { start: range.start, end: range.end }),
    [rangedHistory, range],
  )
  const banks = useMemo(() => groupByBank(rangedHistory), [rangedHistory])
  const pieData = useMemo(
    () =>
      banks
        .map((bank) => ({
          name: bank.name,
          value: bank.accesos || bank.completadas + bank.abandonadas,
        }))
        .filter((item) => item.value > 0),
    [banks],
  )

  const kpis = [
    { label: 'Total de Accesos', value: metrics.accesos, icon: Activity },
    { label: 'Sesiones Completadas', value: metrics.completadas, icon: CheckCircle2 },
    { label: 'Sesiones Abandonadas', value: metrics.abandonadas, icon: PhoneOff },
    { label: 'Tasa de Conversión', value: `${rate}%`, icon: Percent },
  ]

  const handleExport = async () => {
    if (!banks.length) {
      showToast('No hay datos para exportar', 'error')
      return
    }

    setExporting(true)
    try {
      await apiDelay()
      const header = ['Banco', 'Accesos', 'Completadas', 'Abandonadas', 'Conversión %']
      const rows = banks.map((bank) => [
        bank.name,
        bank.accesos,
        bank.completadas,
        bank.abandonadas,
        bankRate(bank),
      ])
      const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `reporte-bancos-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      showToast('Reporte exportado exitosamente')
    } finally {
      setExporting(false)
    }
  }

  const fieldClass =
    'rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none transition-colors focus:border-saas-accent'
  const busy = loading || exporting

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Reportes</h2>
          <p className="mt-1 text-sm text-saas-muted">
            Indicadores del historial filtrados por el período seleccionado.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                  period === item.id
                    ? 'bg-saas-accent font-medium text-white hover:bg-saas-accent/90'
                    : 'border border-saas-border text-saas-muted hover:border-saas-accent hover:text-saas-text'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {period === 'custom' ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm" htmlFor="reportes-desde">
                <span className="sr-only">Desde</span>
                <input
                  id="reportes-desde"
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="text-sm" htmlFor="reportes-hasta">
                <span className="sr-only">Hasta</span>
                <input
                  id="reportes-hasta"
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  className={fieldClass}
                />
              </label>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-lg border border-saas-border bg-saas-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-saas-muted">{label}</p>
              <Icon className="h-4 w-4 text-saas-accent" />
            </div>
            {loading ? (
              <div className="mt-3 h-9 w-20 animate-pulse rounded-lg bg-saas-border/60" />
            ) : (
              <p className="mt-3 text-3xl font-semibold">{value}</p>
            )}
          </article>
        ))}
      </div>

      <TableBusy busy={busy}>
        {loading ? (
          <PageLoader />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <ChartCard title="Tendencia de accesos" hint="Accesos diarios del período">
                {trend.every((item) => item.accesos === 0) ? (
                  <ChartEmpty message="No hay accesos en este período." />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={trend}>
                      <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Line
                        type="monotone"
                        dataKey="accesos"
                        name="Accesos"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#3b82f6' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>

              <ChartCard title="Completadas vs abandonadas" hint="Comparativo por banco">
                {banks.length === 0 ? (
                  <ChartEmpty message="No hay sesiones agrupadas por banco." />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={banks}>
                      <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend />
                      <Bar dataKey="completadas" name="Completadas" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="abandonadas" name="Abandonadas" fill="#f87171" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>

              <ChartCard title="Uso por banco" hint="Distribución porcentual de accesos">
                {pieData.length === 0 ? (
                  <ChartEmpty message="No hay distribución para graficar." />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={80}
                        paddingAngle={2}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>
            </div>

            <article className="rounded-lg border border-saas-border bg-saas-card p-5">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Resumen por banco</h3>
                  <p className="mt-1 text-xs text-saas-muted">Rendimiento del período seleccionado.</p>
                </div>
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="btn-primary"
                >
                  {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Exportar Reporte CSV
                </button>
              </div>

              {banks.length === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No hay rendimiento por banco"
                  description="Cuando existan eventos en el período, el resumen aparecerá aquí."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-saas-border text-saas-muted">
                      <tr>
                        <th className="px-3 py-3 font-medium">Banco</th>
                        <th className="px-3 py-3 font-medium">Accesos</th>
                        <th className="px-3 py-3 font-medium">Completadas</th>
                        <th className="px-3 py-3 font-medium">Abandonadas</th>
                        <th className="px-3 py-3 font-medium">Conversión</th>
                      </tr>
                    </thead>
                    <tbody>
                      {banks.map((bank) => (
                        <tr key={bank.name} className="table-row">
                          <td className="px-3 py-3 font-medium">{bank.name}</td>
                          <td className="px-3 py-3 text-saas-muted">{bank.accesos}</td>
                          <td className="px-3 py-3 text-saas-muted">{bank.completadas}</td>
                          <td className="px-3 py-3 text-saas-muted">{bank.abandonadas}</td>
                          <td className="px-3 py-3">{bankRate(bank)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          </div>
        )}
      </TableBusy>
    </section>
  )
}
