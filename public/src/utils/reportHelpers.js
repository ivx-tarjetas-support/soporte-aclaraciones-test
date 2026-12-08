const COMPLETED_STATES = new Set(['completado', 'completed', 'finalizado'])
const ABANDONED_STATES = new Set(['abandonado', 'abandoned', 'error', 'movido', 'revocado'])
const ACCESS_STATES = new Set(['activo', 'active'])
const ACCESS_EVENTS = new Set(['qr_escaneado', 'enlace_generado', 'enlace_creado', 'cliente_creado'])
const COMPLETED_EVENTS = new Set(['sesion_finalizada', 'cliente_finalizado'])
const ABANDONED_EVENTS = new Set(['sesion_movida', 'cliente_eliminado'])

function asText(value) {
  return String(value ?? '').trim()
}

function asState(value) {
  return asText(value).toLowerCase()
}

export function normalizeHistory(history = []) {
  return history
    .map((item) => {
      if (!item) return null

      if (item.evento) {
        return {
          id: item.id,
          timestamp: item.timestamp,
          evento: item.evento,
          cliente: asText(item.cliente),
          banco: asText(item.banco) || 'Sin banco',
          descripcion: asText(item.descripcion),
          estado: asState(item.estado),
        }
      }

      const moved = item.status === 'moved'
      return {
        id: item.id,
        timestamp: item.closedAt || item.createdAt,
        evento: moved ? 'sesion_movida' : 'sesion_finalizada',
        cliente: asText(item.clientName),
        banco: asText(item.bankName) || 'Sin banco',
        descripcion: moved
          ? `Sesión ${item.id || ''} movida al historial`
          : `Sesión ${item.id || ''} finalizada`,
        estado: moved ? 'movido' : 'completado',
      }
    })
    .filter((item) => item?.timestamp)
}

export function isAccessEvent(event) {
  return ACCESS_STATES.has(event.estado) || ACCESS_EVENTS.has(event.evento)
}

export function isCompletedEvent(event) {
  return COMPLETED_STATES.has(event.estado) || COMPLETED_EVENTS.has(event.evento)
}

export function isAbandonedEvent(event) {
  return ABANDONED_STATES.has(event.estado) || ABANDONED_EVENTS.has(event.evento)
}

export function countMetrics(history = []) {
  const events = normalizeHistory(history)
  let accesos = 0
  let completadas = 0
  let abandonadas = 0

  events.forEach((event) => {
    if (isAccessEvent(event)) accesos += 1
    if (isCompletedEvent(event)) completadas += 1
    if (isAbandonedEvent(event)) abandonadas += 1
  })

  return {
    totalEventos: events.length,
    accesos,
    completadas,
    abandonadas,
  }
}

export function conversionRate(history = []) {
  const { accesos, completadas, abandonadas } = countMetrics(history)
  const totales = completadas + abandonadas
  const base = totales > 0 ? totales : accesos
  if (base <= 0) return 0
  return Number(((completadas / base) * 100).toFixed(1))
}

export function groupByBank(history = []) {
  const events = normalizeHistory(history)
  const byBank = new Map()

  events.forEach((event) => {
    const name = event.banco || 'Sin banco'
    if (!byBank.has(name)) {
      byBank.set(name, { name, completadas: 0, abandonadas: 0, accesos: 0 })
    }
    const row = byBank.get(name)
    if (isAccessEvent(event)) row.accesos += 1
    if (isCompletedEvent(event)) row.completadas += 1
    if (isAbandonedEvent(event)) row.abandonadas += 1
  })

  return [...byBank.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

function toDayKey(iso) {
  const date = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function fillDays(byDay, start, end) {
  const cursor = new Date(start)
  cursor.setHours(0, 0, 0, 0)
  const last = new Date(end)
  last.setHours(0, 0, 0, 0)

  while (cursor.getTime() <= last.getTime()) {
    const key = toDayKey(cursor)
    if (key && !byDay.has(key)) {
      byDay.set(key, {
        date: key,
        name: dayLabel(key),
        total: 0,
        accesos: 0,
        completadas: 0,
        abandonadas: 0,
      })
    }
    cursor.setDate(cursor.getDate() + 1)
  }
}

function dayLabel(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
  })
}

export function groupByDate(history = [], options = {}) {
  const events = normalizeHistory(history)
  const days = Number(options.days) > 0 ? Number(options.days) : null
  const byDay = new Map()

  if (options.start && options.end) {
    fillDays(byDay, options.start, options.end)
  } else if (days) {
    const end = new Date()
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - (days - 1))
    fillDays(byDay, start, end)
  }

  events.forEach((event) => {
    const key = toDayKey(event.timestamp)
    if (!key) return
    if ((days || (options.start && options.end)) && !byDay.has(key)) return
    if (!byDay.has(key)) {
      byDay.set(key, {
        date: key,
        name: dayLabel(key),
        total: 0,
        accesos: 0,
        completadas: 0,
        abandonadas: 0,
      })
    }
    const row = byDay.get(key)
    row.total += 1
    if (isAccessEvent(event)) row.accesos += 1
    if (isCompletedEvent(event)) row.completadas += 1
    if (isAbandonedEvent(event)) row.abandonadas += 1
  })

  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))
}
