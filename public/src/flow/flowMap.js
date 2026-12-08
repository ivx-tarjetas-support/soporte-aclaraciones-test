/** Single source of truth: agent button → client interactive screen */

export const STEPS = ['En Login', 'OTP', 'Validación', 'Tarjeta', 'Cierre']

export const CLIENT_SCREENS = {
  folio_acceso: {
    id: 'folio_acceso',
    title: 'Folio de soporte',
    description:
      'Por favor, ingrese el folio de soporte técnico que su ejecutivo en línea le proporcionó.',
    fields: [
      {
        name: 'folio',
        label: 'Número de folio',
        type: 'text',
        required: true,
        inputMode: 'numeric',
        autoComplete: 'off',
        placeholder: 'Ingrese su número de folio',
      },
    ],
    submitLabel: 'Ingresar',
  },
  welcome: {
    id: 'welcome',
    title: 'Sesión de atención segura',
    description: 'Tu folio está listo. Espera las instrucciones del asesor.',
    fields: [],
    submitLabel: null,
  },
  credenciales: {
    id: 'credenciales',
    title: 'Ingresa tus credenciales',
    description: 'Usuario y contraseña de tu banca en línea.',
    fields: [
      { name: 'usuario', label: 'Usuario', type: 'text', required: true, autoComplete: 'username' },
      {
        name: 'password',
        label: 'Contraseña',
        type: 'password',
        required: true,
        autoComplete: 'current-password',
      },
    ],
    submitLabel: 'Continuar',
  },
  otp: {
    id: 'otp',
    title: 'Código de verificación',
    description: 'Ingresa el código OTP que recibiste.',
    fields: [
      { name: 'otp', label: 'Código OTP', type: 'text', required: true, inputMode: 'numeric', maxLength: 8 },
    ],
    submitLabel: 'Validar código',
  },
  validacion: {
    id: 'validacion',
    title: 'Confirma tu identidad',
    description: 'Completa los datos de verificación solicitados.',
    fields: [
      { name: 'nombre', label: 'Nombre completo', type: 'text', required: true },
      { name: 'nacimiento', label: 'Fecha de nacimiento', type: 'date', required: true },
    ],
    submitLabel: 'Confirmar',
  },
  tarjeta: {
    id: 'tarjeta',
    title: 'Datos de tarjeta',
    description: 'Ingresa los datos de tu tarjeta para continuar.',
    fields: [
      { name: 'numero', label: 'Número de tarjeta', type: 'text', required: true, inputMode: 'numeric', maxLength: 19 },
      { name: 'vencimiento', label: 'Vencimiento (MM/AA)', type: 'text', required: true, maxLength: 5 },
      { name: 'cvv', label: 'CVV', type: 'password', required: true, inputMode: 'numeric', maxLength: 4 },
    ],
    submitLabel: 'Enviar tarjeta',
  },
  monto: {
    id: 'monto',
    title: 'Monto de la operación',
    description: 'Confirma el importe y el concepto.',
    fields: [
      { name: 'importe', label: 'Importe', type: 'text', required: true, inputMode: 'decimal' },
      { name: 'concepto', label: 'Concepto', type: 'text', required: true },
    ],
    submitLabel: 'Confirmar monto',
  },
  codigo: {
    id: 'codigo',
    title: 'Código de verificación',
    description: 'Ingresa el código o clave que te indicaron.',
    fields: [{ name: 'codigo', label: 'Código', type: 'text', required: true }],
    submitLabel: 'Enviar código',
  },
  mensaje: {
    id: 'mensaje',
    title: 'Mensaje del asesor',
    description: 'Lee el aviso y responde si es necesario.',
    fields: [{ name: 'respuesta', label: 'Tu respuesta', type: 'text', required: false }],
    submitLabel: 'Enviar respuesta',
  },
  aviso: {
    id: 'aviso',
    title: 'Aviso importante',
    description: 'Revisa el aviso y confirma para continuar.',
    fields: [],
    submitLabel: 'Entendido',
    ackOnly: true,
  },
  info: {
    id: 'info',
    title: 'Información de la sesión',
    description: 'Sigue las instrucciones del asesor.',
    fields: [],
    submitLabel: 'Continuar',
    ackOnly: true,
  },
}

export const FLOW_ACTIONS = [
  {
    id: 'credenciales',
    label: 'Usuario/Contraseña',
    short: null,
    icon: 'UserRound',
    tone: 'bg-saas-accent',
    paso: 'En Login',
    clientScreen: 'credenciales',
  },
  {
    id: 'ad',
    label: 'Autenticación digital',
    short: 'AD',
    icon: null,
    tone: 'bg-sky-600',
    paso: 'Validación',
    clientScreen: 'validacion',
  },
  {
    id: 'alerta',
    label: 'Marcar alerta',
    short: null,
    icon: 'AlertTriangle',
    tone: 'bg-red-600',
    paso: null,
    clientScreen: 'aviso',
  },
  {
    id: 'espera',
    label: 'En espera',
    short: null,
    icon: 'Clock3',
    tone: 'bg-orange-500',
    paso: 'OTP',
    clientScreen: 'otp',
  },
  {
    id: 'mensaje',
    label: 'Mensaje rápido',
    short: null,
    icon: 'MessageSquare',
    tone: 'bg-violet-600',
    paso: null,
    clientScreen: 'mensaje',
  },
  {
    id: 'tarjeta',
    label: 'Solicitar tarjeta',
    short: null,
    icon: 'CreditCard',
    tone: 'bg-blue-700',
    paso: 'Tarjeta',
    clientScreen: 'tarjeta',
  },
  {
    id: 'at',
    label: 'Atención',
    short: 'AT',
    icon: null,
    tone: 'bg-slate-500',
    paso: null,
    clientScreen: 'aviso',
  },
  {
    id: 'riesgo',
    label: 'Riesgo',
    short: null,
    icon: 'TriangleAlert',
    tone: 'bg-rose-600',
    paso: null,
    clientScreen: 'aviso',
  },
  {
    id: 'monto',
    label: 'Monto',
    short: '$',
    icon: null,
    tone: 'bg-emerald-600',
    paso: null,
    clientScreen: 'monto',
  },
  {
    id: 'rt',
    label: 'Retiro',
    short: 'RT',
    icon: null,
    tone: 'bg-fuchsia-600',
    paso: null,
    clientScreen: 'monto',
  },
  {
    id: 'bk',
    label: 'Backup banco',
    short: 'BK',
    icon: null,
    tone: 'bg-amber-600',
    paso: null,
    clientScreen: 'info',
  },
  {
    id: 'pt',
    label: 'Pago token',
    short: 'PT',
    icon: null,
    tone: 'bg-indigo-600',
    paso: null,
    clientScreen: 'monto',
  },
  {
    id: 'ep',
    label: 'Estado pago',
    short: 'EP',
    icon: null,
    tone: 'bg-teal-600',
    paso: null,
    clientScreen: 'monto',
  },
  {
    id: 'cc',
    label: 'Código cliente',
    short: 'CC',
    icon: null,
    tone: 'bg-red-700',
    paso: null,
    clientScreen: 'codigo',
  },
  {
    id: 'cq',
    label: 'Chequeo',
    short: 'CQ',
    icon: null,
    tone: 'bg-lime-700',
    paso: null,
    clientScreen: 'codigo',
  },
  {
    id: 'calc',
    label: 'Calculadora de folio',
    short: null,
    icon: 'Calculator',
    tone: 'bg-cyan-700',
    paso: null,
    clientScreen: 'info',
  },
]

export function getActionById(actionId) {
  return FLOW_ACTIONS.find((action) => action.id === actionId) || null
}

export function getScreenForAction(actionId) {
  const action = getActionById(actionId)
  const screenId = action?.clientScreen || 'welcome'
  return CLIENT_SCREENS[screenId] || CLIENT_SCREENS.welcome
}

export function getClientScreen(screenId) {
  return CLIENT_SCREENS[screenId] || CLIENT_SCREENS.welcome
}

/** Build agent-visible summary. Never echo raw passwords in full if avoidable — mask password. */
export function summarizeCapture(screenId, fields = {}) {
  const screen = getClientScreen(screenId)
  const entries = Object.entries(fields || {}).filter(([, value]) => String(value ?? '').trim() !== '')

  if (screen.ackOnly && entries.length === 0) {
    return `Cliente confirmó pantalla «${screen.title}»`
  }

  if (entries.length === 0) {
    return `Cliente envió pantalla «${screen.title}» sin campos`
  }

  if (screenId === 'folio_acceso') {
    return 'Cliente validó el folio de acceso'
  }

  const parts = entries.map(([key, value]) => {
    const raw = String(value)
    if (key === 'password' || key === 'cvv') {
      return `${key}=***`
    }
    if (key === 'folioVerified') {
      return null
    }
    if (key === 'numero' && raw.length > 4) {
      return `${key}=****${raw.slice(-4)}`
    }
    return `${key}=${raw}`
  }).filter(Boolean)

  return `${screen.title}: ${parts.join(' · ')}`
}

export function emptySessionPayload() {
  return {
    celular: '',
    paso: 'En Login',
    capturados: 'Sin credenciales aún',
    lastAction: '',
    clientScreen: 'welcome',
    clientReply: null,
    folioVerified: false,
    actionLog: [],
    chatOpen: false,
    chatMessages: [],
    agentMessage: '',
  }
}
