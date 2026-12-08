import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  Loader2,
  MessageCircle,
  MessageSquare,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { emptySessionPayload, getClientScreen, STEPS } from '../flow/flowMap'

const ACTION_ICONS = {
  UserRound,
  AlertTriangle,
  Clock3,
  MessageSquare,
  CreditCard,
  TriangleAlert,
  Calculator,
  FileText,
  MessageCircle,
  Check,
}

export default function FolioWorkspace({ onFinalize }) {
  const {
    activeSession,
    activePrivateData,
    setActiveFolioId,
    updateSessionPayload,
    showToast,
    activeBotoneraButtons,
  } = useApp()

  const [celular, setCelular] = useState('')
  const [paso, setPaso] = useState('En Login')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatDraft, setChatDraft] = useState('')
  const [busyAction, setBusyAction] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const data = { ...emptySessionPayload(), ...(activePrivateData || {}) }
    setCelular(data.celular || '')
    setPaso(data.paso || 'En Login')
    setChatOpen(Boolean(data.chatOpen))
    setChatDraft('')
  }, [activePrivateData, activeSession?.id])

  if (!activeSession) return null

  const data = { ...emptySessionPayload(), ...(activePrivateData || {}) }
  const folio = activeSession.folio || activeSession.id.slice(0, 8)
  const clientScreenMeta = getClientScreen(data.clientScreen || 'welcome')

  const persist = async (patch, actionId = 'save') => {
    setBusyAction(actionId)
    setSaving(true)
    try {
      const nextLog = [
        {
          id: crypto.randomUUID(),
          action: actionId,
          at: new Date().toISOString(),
          note: patch.lastAction || actionId,
        },
        ...(Array.isArray(data.actionLog) ? data.actionLog : []),
      ].slice(0, 40)

      await updateSessionPayload(activeSession.id, {
        ...data,
        celular,
        paso,
        ...patch,
        actionLog: nextLog,
      })
    } finally {
      setBusyAction(null)
      setSaving(false)
    }
  }

  const handleSaveFields = async (event) => {
    event.preventDefault()
    try {
      await persist(
        {
          celular: celular.trim(),
          paso,
          capturados: celular.trim()
            ? `Celular ${celular.trim()}${data.credenciales ? ' · credenciales solicitadas' : ''}`
            : data.credenciales
              ? 'Credenciales solicitadas'
              : 'Sin credenciales aún',
          lastAction: 'guardar_campos',
        },
        'guardar',
      )
      showToast('Datos del folio actualizados')
    } catch {
      /* deny toast */
    }
  }

  const runFlowAction = async (action) => {
    try {
      const screen = getClientScreen(action.clientScreen || 'welcome')
      const patch = {
        lastAction: action.id,
        clientScreen: action.clientScreen || screen.id,
        paso: action.paso || paso,
        agentMessage: screen.description || '',
      }
      if (action.clientScreen === 'credenciales' || action.id === 'credenciales') {
        patch.credenciales = true
        patch.capturados = celular.trim()
          ? `Celular ${celular.trim()} · esperando usuario/contraseña`
          : 'Esperando usuario/contraseña'
        patch.paso = action.paso || 'En Login'
        setPaso(action.paso || 'En Login')
      }
      if (action.clientScreen === 'mensaje' || action.id === 'mensaje') {
        setChatOpen(true)
        patch.chatOpen = true
        patch.agentMessage = data.chatMessages?.at(-1)?.text || screen.description
      }
      if (action.paso) setPaso(action.paso)
      await persist(patch, action.id)
      showToast(`${action.label} → pantalla cliente «${screen.title}»`)
    } catch {
      /* deny toast */
    }
  }

  const sendChat = async (event) => {
    event.preventDefault()
    const text = chatDraft.trim()
    if (!text) return
    try {
      const message = {
        id: crypto.randomUUID(),
        from: 'agente',
        text,
        at: new Date().toISOString(),
      }
      await persist(
        {
          chatOpen: true,
          chatMessages: [...(data.chatMessages || []), message],
          lastAction: 'chat',
        },
        'chat',
      )
      setChatDraft('')
      setChatOpen(true)
      showToast('Mensaje registrado en el folio')
    } catch {
      /* deny toast */
    }
  }

  return (
    <article className="overflow-hidden rounded-lg border border-saas-border bg-saas-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-saas-border bg-saas-dark/60 px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <p className="text-sm font-semibold text-saas-text">
            Accesos Activos · <span className="text-saas-accent">{folio}</span>
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-saas-muted">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {activeSession.bankName || 'Banco'}
          </span>
          <span className="rounded-lg border border-saas-border px-2 py-0.5 text-[11px] text-emerald-300">
            {paso}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Finalizar folio"
            aria-label="Finalizar folio"
            disabled={saving}
            onClick={() => onFinalize?.(activeSession)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 text-emerald-300 transition-colors hover:bg-emerald-500/10"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Cerrar panel"
            aria-label="Cerrar panel del folio"
            onClick={() => setActiveFolioId(null)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/40 text-red-300 transition-colors hover:bg-red-500/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="space-y-4 p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-2xl font-semibold tracking-wide text-saas-text">{folio}</p>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-saas-border px-2.5 py-1 text-xs text-saas-muted">
            <span className="h-2 w-2 rounded-full bg-red-400" />
            {activeSession.bankName || 'Sesión'}
          </span>
        </div>

        <div className="rounded-lg border border-saas-border bg-saas-dark px-3 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-saas-muted">
            Datos capturados
          </p>
          <p className="mt-1 text-sm text-saas-text">{data.capturados || 'Sin credenciales aún'}</p>
          {data.clientReply ? (
            <p className="mt-1 text-xs text-emerald-300">
              Última respuesta cliente · {new Date(data.clientReply.at).toLocaleTimeString('es-MX')}
            </p>
          ) : null}
          {data.lastAction ? (
            <p className="mt-1 text-xs text-saas-muted">
              Última acción agente: {data.lastAction}
              {data.clientScreen ? ` · pantalla ${data.clientScreen}` : ''}
            </p>
          ) : null}
          {clientScreenMeta ? (
            <p className="mt-1 text-xs text-saas-muted">Cliente ve: {clientScreenMeta.title}</p>
          ) : null}
        </div>

        <form onSubmit={handleSaveFields} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <label className="block text-sm">
            <span className="mb-1.5 block text-saas-muted">Celular</span>
            <input
              value={celular}
              onChange={(event) => setCelular(event.target.value)}
              placeholder="10 dígitos"
              maxLength={15}
              className="w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm outline-none focus:border-saas-accent"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-saas-muted">Paso actual</span>
            <select
              value={paso}
              onChange={(event) => setPaso(event.target.value)}
              className="w-full rounded-lg border border-saas-border bg-saas-dark px-3 py-2.5 text-sm text-emerald-300 outline-none focus:border-saas-accent"
            >
              {STEPS.map((step) => (
                <option key={step} value={step}>
                  {step}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={saving} className="btn-primary w-full md:w-auto">
              {busyAction === 'guardar' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar
            </button>
          </div>
        </form>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-saas-muted">
            Flujo de interacción
          </p>
          <div className="flex flex-wrap gap-2">
            {(activeBotoneraButtons || []).map((action) => {
              const active = data.lastAction === action.id
              const Icon = action.icon ? ACTION_ICONS[action.icon] : null
              const screenTitle = getClientScreen(action.clientScreen || 'welcome').title
              return (
                <button
                  key={action.id}
                  type="button"
                  title={`${action.label} → ${screenTitle}`}
                  aria-label={action.label}
                  disabled={saving}
                  onClick={() => runFlowAction(action)}
                  className={`inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 ${
                    action.showLabel ? 'min-w-[148px]' : ''
                  } ${action.tone} ${active ? 'ring-2 ring-white/80' : ''}`}
                >
                  {busyAction === action.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : Icon ? (
                    <Icon className="h-4 w-4" />
                  ) : (
                    <span>{action.short || action.label.slice(0, 2)}</span>
                  )}
                  {action.showLabel ? <span>{action.label}</span> : null}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setChatOpen(true)
                try {
                  await persist({ chatOpen: true, lastAction: 'chat_open' }, 'chat_open')
                } catch {
                  /* deny toast */
                }
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-pink-600 text-white transition-opacity hover:opacity-90"
              title="Abrir chat"
              aria-label="Abrir chat"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                try {
                  await persist(
                    {
                      lastAction: 'nota',
                      capturados: `${data.capturados || 'Sin credenciales aún'} · nota registrada`,
                    },
                    'nota',
                  )
                  showToast('Nota registrada en el folio')
                } catch {
                  /* deny toast */
                }
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500 text-white transition-opacity hover:opacity-90"
              title="Registrar nota"
              aria-label="Registrar nota"
            >
              <FileText className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onFinalize?.(activeSession)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white transition-opacity hover:opacity-90"
              title="Completar folio"
              aria-label="Completar folio"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-saas-border">
          <button
            type="button"
            onClick={() => setChatOpen((value) => !value)}
            className="flex w-full items-center justify-between bg-saas-dark px-3 py-2.5 text-left text-sm transition-colors hover:bg-saas-dark/80"
            aria-expanded={chatOpen}
          >
            <span className="inline-flex items-center gap-2 text-saas-text">
              <MessageCircle className="h-4 w-4 text-saas-accent" />
              Chat con Cliente · Folio {folio}
            </span>
            <span className="text-xs text-saas-muted">{chatOpen ? 'Ocultar' : 'Mostrar'}</span>
          </button>

          {chatOpen ? (
            <div className="space-y-3 border-t border-saas-border bg-saas-card p-3">
              <ul className="max-h-40 space-y-2 overflow-y-auto">
                {(data.chatMessages || []).length === 0 ? (
                  <li className="text-xs text-saas-muted">Sin mensajes en este folio.</li>
                ) : (
                  (data.chatMessages || []).map((message) => (
                    <li
                      key={message.id}
                      className="rounded-lg border border-saas-border bg-saas-dark px-2.5 py-2 text-xs"
                    >
                      <p className="font-medium text-saas-accent">{message.from}</p>
                      <p className="mt-0.5 text-saas-text">{message.text}</p>
                    </li>
                  ))
                )}
              </ul>
              <form onSubmit={sendChat} className="flex gap-2">
                <input
                  value={chatDraft}
                  onChange={(event) => setChatDraft(event.target.value)}
                  placeholder="Escribe al cliente…"
                  className="min-w-0 flex-1 rounded-lg border border-saas-border bg-saas-dark px-3 py-2 text-sm outline-none focus:border-saas-accent"
                />
                <button type="submit" disabled={saving || !chatDraft.trim()} className="btn-primary">
                  Enviar
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}
