import { CLIENT_SCREENS, FLOW_ACTIONS, STEPS } from './flowMap'

export const BOTONERA_STORAGE_KEY = 'cc_botonera_templates'

export const BOTONERA_TONES = [
  'bg-saas-accent',
  'bg-sky-600',
  'bg-red-600',
  'bg-orange-500',
  'bg-violet-600',
  'bg-blue-700',
  'bg-slate-500',
  'bg-rose-600',
  'bg-emerald-600',
  'bg-fuchsia-600',
  'bg-amber-600',
  'bg-indigo-600',
  'bg-teal-600',
  'bg-red-700',
  'bg-lime-700',
  'bg-cyan-700',
  'bg-pink-600',
]

export const BOTONERA_ICONS = [
  'UserRound',
  'AlertTriangle',
  'Clock3',
  'MessageSquare',
  'CreditCard',
  'TriangleAlert',
  'Calculator',
  'FileText',
  'MessageCircle',
  'Check',
]

export const CLIENT_SCREEN_OPTIONS = Object.keys(CLIENT_SCREENS)
export const PASO_OPTIONS = [...STEPS]

function cloneButtonsFromFlowActions() {
  return FLOW_ACTIONS.map((action) => ({
    id: action.id,
    label: action.label,
    short: action.short || null,
    icon: action.icon || null,
    tone: action.tone || 'bg-saas-accent',
    paso: action.paso || null,
    clientScreen: action.clientScreen || 'welcome',
    enabled: true,
    showLabel: action.id === 'credenciales',
  }))
}

export function createDefaultTemplate(now = new Date().toISOString()) {
  return {
    id: 'default',
    name: 'Plantilla por defecto',
    updatedAt: now,
    buttons: cloneButtonsFromFlowActions(),
  }
}

export function createEmptyTemplate(id, name, now = new Date().toISOString()) {
  return {
    id: id || crypto.randomUUID(),
    name: name || 'Nueva plantilla',
    updatedAt: now,
    buttons: [
      {
        id: 'btn_welcome',
        label: 'Bienvenida',
        short: 'OK',
        icon: null,
        tone: 'bg-saas-accent',
        paso: null,
        clientScreen: 'welcome',
        enabled: true,
        showLabel: true,
      },
    ],
  }
}

export function validateButton(button) {
  if (!button || typeof button !== 'object') {
    return { ok: false, error: 'Botón inválido' }
  }
  const id = String(button.id || '').trim()
  if (!id) return { ok: false, error: 'El botón necesita un id' }
  const label = String(button.label || '').trim()
  if (!label) return { ok: false, error: 'El botón necesita una etiqueta' }
  const screen = String(button.clientScreen || '').trim()
  if (!CLIENT_SCREENS[screen]) {
    return { ok: false, error: `Pantalla cliente inválida: ${screen || '(vacía)'}` }
  }
  return { ok: true, error: null }
}

function normalizeButton(raw, index = 0) {
  const fallback = FLOW_ACTIONS[index] || FLOW_ACTIONS[0]
  const button = {
    id: String(raw?.id || fallback?.id || `btn_${index + 1}`).trim(),
    label: String(raw?.label || fallback?.label || `Botón ${index + 1}`).trim(),
    short: raw?.short == null || raw?.short === '' ? null : String(raw.short),
    icon: raw?.icon == null || raw?.icon === '' ? null : String(raw.icon),
    tone: String(raw?.tone || fallback?.tone || 'bg-saas-accent'),
    paso: raw?.paso == null || raw?.paso === '' ? null : String(raw.paso),
    clientScreen: String(raw?.clientScreen || fallback?.clientScreen || 'welcome'),
    enabled: raw?.enabled !== false,
    showLabel: Boolean(raw?.showLabel),
  }
  if (!CLIENT_SCREENS[button.clientScreen]) {
    button.clientScreen = 'welcome'
  }
  return button
}

function normalizeTemplate(raw, fallbackName = 'Plantilla') {
  const base = createDefaultTemplate()
  const id = String(raw?.id || base.id).trim() || base.id
  const buttonsRaw = Array.isArray(raw?.buttons) ? raw.buttons : base.buttons
  const seen = new Set()
  const buttons = []
  for (let index = 0; index < buttonsRaw.length; index += 1) {
    const button = normalizeButton(buttonsRaw[index], index)
    if (seen.has(button.id)) {
      button.id = `${button.id}_${index + 1}`
    }
    seen.add(button.id)
    buttons.push(button)
  }
  if (buttons.length === 0) {
    buttons.push(...cloneButtonsFromFlowActions())
  }
  if (!buttons.some((button) => button.enabled)) {
    buttons[0] = { ...buttons[0], enabled: true }
  }
  return {
    id,
    name: String(raw?.name || fallbackName).trim() || fallbackName,
    updatedAt: String(raw?.updatedAt || new Date().toISOString()),
    buttons,
  }
}

export function normalizeTemplatesState(raw) {
  const defaultTemplate = createDefaultTemplate()
  const templatesRaw = Array.isArray(raw?.templates) ? raw.templates : []
  const templates = templatesRaw.map((item, index) =>
    normalizeTemplate(item, `Plantilla ${index + 1}`),
  )
  if (!templates.some((item) => item.id === 'default')) {
    templates.unshift(defaultTemplate)
  }
  if (templates.length === 0) {
    templates.push(defaultTemplate)
  }
  let activeTemplateId = String(raw?.activeTemplateId || 'default')
  if (!templates.some((item) => item.id === activeTemplateId)) {
    activeTemplateId = templates[0].id
  }
  return {
    activeTemplateId,
    templates: templates.map((template) => ({
      ...template,
      buttons: template.buttons.map((button) => ({ ...button })),
    })),
  }
}

export function getActiveTemplate(state) {
  const normalized = normalizeTemplatesState(state)
  return (
    normalized.templates.find((item) => item.id === normalized.activeTemplateId) ||
    normalized.templates[0]
  )
}

export function getActiveButtons(state) {
  const template = getActiveTemplate(state)
  return (template?.buttons || []).filter((button) => button.enabled).map((button) => ({ ...button }))
}

export function upsertTemplate(state, template) {
  const normalized = normalizeTemplatesState(state)
  const nextTemplate = normalizeTemplate(template, template?.name || 'Plantilla')
  const nextTemplateWithStamp = {
    ...nextTemplate,
    updatedAt: new Date().toISOString(),
  }
  const exists = normalized.templates.some((item) => item.id === nextTemplateWithStamp.id)
  const templates = exists
    ? normalized.templates.map((item) =>
        item.id === nextTemplateWithStamp.id ? nextTemplateWithStamp : item,
      )
    : [...normalized.templates, nextTemplateWithStamp]
  return {
    ...normalized,
    templates,
  }
}

export function setActiveTemplate(state, templateId) {
  const normalized = normalizeTemplatesState(state)
  if (!normalized.templates.some((item) => item.id === templateId)) {
    return normalized
  }
  return {
    ...normalized,
    activeTemplateId: templateId,
  }
}

export function removeTemplate(state, templateId) {
  const normalized = normalizeTemplatesState(state)
  if (templateId === 'default') return normalized
  const templates = normalized.templates.filter((item) => item.id !== templateId)
  const activeTemplateId =
    normalized.activeTemplateId === templateId ? 'default' : normalized.activeTemplateId
  return normalizeTemplatesState({ activeTemplateId, templates })
}

export function duplicateTemplate(state, templateId, newId = crypto.randomUUID()) {
  const normalized = normalizeTemplatesState(state)
  const source = normalized.templates.find((item) => item.id === templateId)
  if (!source) return normalized
  const copy = {
    ...source,
    id: newId,
    name: `${source.name} (copia)`,
    updatedAt: new Date().toISOString(),
    buttons: source.buttons.map((button) => ({ ...button })),
  }
  return upsertTemplate(normalized, copy)
}

export function moveButton(template, fromIndex, toIndex) {
  const buttons = Array.isArray(template?.buttons) ? [...template.buttons] : []
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= buttons.length ||
    toIndex >= buttons.length ||
    fromIndex === toIndex
  ) {
    return {
      ...template,
      buttons,
    }
  }
  const next = [...buttons]
  const [item] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, item)
  return {
    ...template,
    buttons: next,
    updatedAt: new Date().toISOString(),
  }
}

export function createButtonDraft(partial = {}) {
  return normalizeButton(
    {
      id: partial.id || `btn_${crypto.randomUUID().slice(0, 8)}`,
      label: partial.label || 'Nuevo botón',
      short: partial.short ?? 'NB',
      icon: partial.icon ?? null,
      tone: partial.tone || 'bg-saas-accent',
      paso: partial.paso ?? null,
      clientScreen: partial.clientScreen || 'welcome',
      enabled: partial.enabled !== false,
      showLabel: Boolean(partial.showLabel),
    },
    0,
  )
}
