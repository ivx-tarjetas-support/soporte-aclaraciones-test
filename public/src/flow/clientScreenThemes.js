import { CLIENT_SCREENS } from './flowMap'

export const CLIENT_SCREEN_THEME_KEY = 'cc_client_screen_themes'

export const DEFAULT_THEME_COLORS = {
  pageBg: '#0f172a',
  headerBg: '#0f172a',
  accentBand: '#1e293b',
  cardBg: '#1e293b',
  titleColor: '#f8fafc',
  textColor: '#f8fafc',
  mutedColor: '#94a3b8',
  inputBg: '#0f172a',
  inputBorder: '#334155',
  inputText: '#f8fafc',
  buttonBg: '#3b82f6',
  buttonText: '#ffffff',
  linkColor: '#94a3b8',
  fabBg: '#3b82f6',
}

export const DEFAULT_RADIUS = {
  card: 12,
  input: 8,
  button: 8,
}

function fieldMetaFromBase(baseField) {
  return {
    label: baseField.label || '',
    placeholder: baseField.placeholder || `Ingrese ${String(baseField.label || '').toLowerCase()}`,
  }
}

/** Visual reference look for folio gate (editable on canvas). */
export const FOLIO_REFERENCE_COLORS = {
  pageBg: '#ffffff',
  headerBg: '#ffffff',
  accentBand: '#e3182d',
  cardBg: '#ffffff',
  titleColor: '#111827',
  textColor: '#111827',
  mutedColor: '#6b7280',
  inputBg: '#ffffff',
  inputBorder: '#d1d5db',
  inputText: '#111827',
  buttonBg: '#e3182d',
  buttonText: '#ffffff',
  linkColor: '#6b7280',
  fabBg: '#e3182d',
}

export function createScreenThemeFromBase(screenId) {
  const base = CLIENT_SCREENS[screenId] || CLIENT_SCREENS.welcome
  const fields = {}
  for (const field of base.fields || []) {
    fields[field.name] = fieldMetaFromBase(field)
  }

  const isFolio = screenId === 'folio_acceso'
  return {
    screenId: base.id,
    title: isFolio ? 'Folio de soporte:' : base.title || '',
    description: base.description || '',
    submitLabel: base.submitLabel || '',
    headerText: isFolio ? '30 de octubre de 2026' : '',
    showPasswordToggle: screenId === 'credenciales',
    passwordToggleLabel: 'Mostrar',
    footerLinks: [
      { id: 'aprende', label: 'Aprende más' },
      { id: 'ayuda', label: 'Ayuda' },
      { id: 'terminos', label: 'Términos y condiciones' },
      { id: 'seguridad', label: 'Seguridad en linea' },
    ],
    showFooter: isFolio,
    showFab: isFolio,
    colors: { ...(isFolio ? FOLIO_REFERENCE_COLORS : DEFAULT_THEME_COLORS) },
    radius: { card: isFolio ? 16 : DEFAULT_RADIUS.card, input: 8, button: 8 },
    fields,
  }
}

export function createDefaultThemesState() {
  const screens = {}
  for (const screenId of Object.keys(CLIENT_SCREENS)) {
    screens[screenId] = createScreenThemeFromBase(screenId)
  }
  return {
    activeScreenId: 'folio_acceso',
    screens,
  }
}

function normalizeColors(raw) {
  return {
    ...DEFAULT_THEME_COLORS,
    ...(raw && typeof raw === 'object' ? raw : {}),
  }
}

function normalizeRadius(raw) {
  const next = { ...DEFAULT_RADIUS, ...(raw && typeof raw === 'object' ? raw : {}) }
  return {
    card: Number(next.card) || DEFAULT_RADIUS.card,
    input: Number(next.input) || DEFAULT_RADIUS.input,
    button: Number(next.button) || DEFAULT_RADIUS.button,
  }
}

function normalizeFooterLinks(raw, fallback) {
  if (!Array.isArray(raw) || raw.length === 0) return fallback.map((item) => ({ ...item }))
  return raw.map((item, index) => ({
    id: String(item?.id || `link_${index + 1}`),
    label: String(item?.label || `Enlace ${index + 1}`),
  }))
}

export function normalizeScreenTheme(screenId, raw) {
  const base = createScreenThemeFromBase(screenId)
  const fields = { ...base.fields }
  const rawFields = raw?.fields && typeof raw.fields === 'object' ? raw.fields : {}
  for (const name of Object.keys(fields)) {
    fields[name] = {
      label: String(rawFields[name]?.label ?? fields[name].label),
      placeholder: String(rawFields[name]?.placeholder ?? fields[name].placeholder),
    }
  }
  return {
    screenId,
    title: String(raw?.title ?? base.title),
    description: String(raw?.description ?? base.description),
    submitLabel: raw?.submitLabel == null ? base.submitLabel : String(raw.submitLabel),
    headerText: String(raw?.headerText ?? base.headerText),
    showPasswordToggle: Boolean(raw?.showPasswordToggle ?? base.showPasswordToggle),
    passwordToggleLabel: String(raw?.passwordToggleLabel ?? base.passwordToggleLabel),
    showFooter: Boolean(raw?.showFooter ?? base.showFooter),
    showFab: Boolean(raw?.showFab ?? base.showFab),
    footerLinks: normalizeFooterLinks(raw?.footerLinks, base.footerLinks),
    colors: normalizeColors(raw?.colors),
    radius: normalizeRadius(raw?.radius),
    fields,
  }
}

export function normalizeThemesState(raw) {
  const defaults = createDefaultThemesState()
  const screens = {}
  for (const screenId of Object.keys(CLIENT_SCREENS)) {
    screens[screenId] = normalizeScreenTheme(screenId, raw?.screens?.[screenId])
  }
  let activeScreenId = String(raw?.activeScreenId || 'folio_acceso')
  if (!screens[activeScreenId]) activeScreenId = 'folio_acceso'
  return {
    activeScreenId,
    screens: { ...defaults.screens, ...screens },
  }
}

export function getScreenTheme(state, screenId) {
  const normalized = normalizeThemesState(state)
  return (
    normalized.screens[screenId] ||
    normalized.screens.credenciales ||
    createScreenThemeFromBase(screenId)
  )
}

export function upsertScreenTheme(state, screenTheme) {
  const normalized = normalizeThemesState(state)
  const screenId = screenTheme?.screenId || normalized.activeScreenId
  if (!CLIENT_SCREENS[screenId]) return normalized
  return {
    ...normalized,
    screens: {
      ...normalized.screens,
      [screenId]: normalizeScreenTheme(screenId, screenTheme),
    },
  }
}

export function mergeScreenDefinition(screenId, themeState) {
  const base = CLIENT_SCREENS[screenId] || CLIENT_SCREENS.welcome
  const theme = getScreenTheme(themeState, screenId)
  return {
    ...base,
    title: theme.title || base.title,
    description: theme.description || base.description,
    submitLabel: theme.submitLabel === '' ? null : theme.submitLabel ?? base.submitLabel,
    fields: (base.fields || []).map((field) => ({
      ...field,
      label: theme.fields?.[field.name]?.label || field.label,
      placeholder: theme.fields?.[field.name]?.placeholder || field.placeholder,
    })),
    theme,
  }
}

export const THEME_COLOR_FIELDS = [
  { key: 'pageBg', label: 'Fondo página' },
  { key: 'headerBg', label: 'Fondo encabezado' },
  { key: 'accentBand', label: 'Banda inferior' },
  { key: 'cardBg', label: 'Fondo tarjeta' },
  { key: 'titleColor', label: 'Color título' },
  { key: 'textColor', label: 'Color texto' },
  { key: 'mutedColor', label: 'Color secundario' },
  { key: 'inputBg', label: 'Fondo inputs' },
  { key: 'inputBorder', label: 'Borde inputs' },
  { key: 'inputText', label: 'Texto inputs' },
  { key: 'buttonBg', label: 'Fondo botón' },
  { key: 'buttonText', label: 'Texto botón' },
  { key: 'linkColor', label: 'Color enlaces' },
  { key: 'fabBg', label: 'Botón flotante' },
]

export const CASAS_PREDEFINIDAS = {
  bbva: {
    id: 'bbva',
    nombre: 'BBVA',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#00285c',
      buttonBg: '#1365a5',
      buttonText: '#FFFFFF',
      linkColor: '#1365a5',
      fabBg: '#1365a5',
    },
    icons: {
      logo: '/iconos/bbva-logo.png',
      icono: '/iconos/bbva-icono.png',
    },
  },

  santander: {
    id: 'santander',
    nombre: 'Santander',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#ec0002',
      buttonBg: '#ec0002',
      buttonText: '#FFFFFF',
      linkColor: '#ec0002',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/santander-logo.png',
      icono: '/iconos/santander-icono.png',
    },
  },

  banorte: {
    id: 'banorte',
    nombre: 'Banorte',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#e50329',
      buttonBg: '#e50329',
      buttonText: '#FFFFFF',
      linkColor: '#e50329',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/banorte-logo.png',
      icono: '/iconos/banorte-icono.png',
    },
  },

  citibanamex: {
    id: 'citibanamex',
    nombre: 'Citibanamex',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#056cae',
      buttonBg: '#f10039',
      buttonText: '#FFFFFF',
      linkColor: '#056cae',
      fabBg: '#003746',
    },
    icons: {
      logo: '/iconos/citibanamex-logo.png',
      icono: '/iconos/citibanamex-icono.png',
    },
  },

  hsbc: {
    id: 'hsbc',
    nombre: 'HSBC',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#e50329',
      buttonBg: '#e50329',
      buttonText: '#FFFFFF',
      linkColor: '#e50329',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/hsbc-logo.png',
      icono: '/iconos/hsbc-icono.png',
    },
  },

  platacard: {
    id: 'platacard',
    nombre: 'PlataCard',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#e8410a',
      buttonBg: '#e8410a',
      buttonText: '#FFFFFF',
      linkColor: '#e8410a',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/platacard-logo.png',
      icono: '/iconos/platacard-icono.png',
    },
  },

  bancoppel: {
    id: 'bancoppel',
    nombre: 'BanCoppel',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#05297a',
      buttonBg: '#05297a',
      buttonText: '#FFFFFF',
      linkColor: '#05297a',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/bancoppel-logo.png',
      icono: '/iconos/bancoppel-icono.png',
    },
  },

  scotiabank: {
    id: 'scotiabank',
    nombre: 'Scotiabank',
    colors: {
      ...FOLIO_REFERENCE_COLORS,
      accentBand: '#ec0002',
      buttonBg: '#ec0002',
      buttonText: '#FFFFFF',
      linkColor: '#ec0002',
      fabBg: '#FFFFFF',
    },
    icons: {
      logo: '/iconos/scotiabank-logo.png',
      icono: '/iconos/scotiabank-icono.png',
    },
  },
}
