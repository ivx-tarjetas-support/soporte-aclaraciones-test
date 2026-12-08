import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  assertCanAccess,
  canAccess,
  filterAccessible,
  ForbiddenError,
  getPrivateDataForFolio,
  stampOwnership,
} from '../security/authorize'
import { can, DEMO_PASSWORD, DEMO_USERS, findDemoUser, TENANT_ID } from '../security/identity'
import { createSessionIds } from '../security/folios'
import {
  migrateCollections,
  needsSecurityMigration,
  normalizeSessionUser,
  SECURITY_SCHEMA_VERSION,
  withSecuritySchema,
} from '../security/migrateStorage'
import { emptySessionPayload, summarizeCapture } from '../flow/flowMap'
import {
  BOTONERA_STORAGE_KEY,
  getActiveButtons,
  normalizeTemplatesState,
} from '../flow/botoneraTemplates'
import {
  CLIENT_SCREEN_THEME_KEY,
  normalizeThemesState,
} from '../flow/clientScreenThemes'
import { LINKS_KEY, PAYLOADS_KEY, readJsonStorage } from '../flow/sessionPoll'

const STORAGE_KEYS = {
  user: 'cc_user',
  clients: 'cc_clients',
  links: 'cc_links',
  sessions: 'cc_sessions',
  history: 'cc_history',
  settings: 'cc_settings',
  sessionPayloads: 'cc_session_payloads',
  activeFolio: 'cc_active_folio',
  botoneraTemplates: BOTONERA_STORAGE_KEY,
  clientScreenThemes: CLIENT_SCREEN_THEME_KEY,
}

export const DEFAULT_SETTINGS = {
  companyName: 'Soport Center',
  language: 'es',
  notifications: true,
  name: 'Juliana',
  email: DEMO_USERS[0].email,
  systemStatus: 'activo',
  toasts: true,
  confirmations: true,
  securitySchemaVersion: 0,
}

function mergeSettings(raw) {
  const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) }
  if (raw?.toasts == null && raw?.notifications != null) {
    merged.toasts = Boolean(raw.notifications)
  }
  return merged
}

export const AppContext = createContext(null)

export function apiDelay() {
  const ms = 300 + Math.floor(Math.random() * 501)
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    localStorage.removeItem(key)
    return fallback
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function isActiveSession(session) {
  return session?.status === 'active' || session?.status === 'activo'
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [clients, setClients] = useState([])
  const [links, setLinks] = useState([])
  const [sessions, setSessions] = useState([])
  const [history, setHistory] = useState([])
  const [sessionPayloads, setSessionPayloads] = useState({})
  const [activeFolioId, setActiveFolioIdState] = useState(null)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [botoneraTemplates, setBotoneraTemplates] = useState(() => normalizeTemplatesState(null))
  const [clientScreenThemes, setClientScreenThemes] = useState(() => normalizeThemesState(null))
  const [toast, setToast] = useState(null)
  const [ready, setReady] = useState(false)
  const settingsRef = useRef(settings)
  const userRef = useRef(user)
  const linksRef = useRef(links)
  const sessionsRef = useRef(sessions)
  const payloadsRef = useRef(sessionPayloads)
  settingsRef.current = settings
  userRef.current = user
  linksRef.current = links
  sessionsRef.current = sessions
  payloadsRef.current = sessionPayloads

  useEffect(() => {
    const storedUser = normalizeSessionUser(readStorage(STORAGE_KEYS.user, null))
    let nextClients = readStorage(STORAGE_KEYS.clients, [])
    let nextLinks = readStorage(STORAGE_KEYS.links, [])
    let nextSessions = readStorage(STORAGE_KEYS.sessions, [])
    let nextHistory = readStorage(STORAGE_KEYS.history, [])
    let nextPayloads = readStorage(STORAGE_KEYS.sessionPayloads, {})
    let nextSettings = mergeSettings(readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS))
    const nextBotonera = normalizeTemplatesState(
      readStorage(STORAGE_KEYS.botoneraTemplates, null),
    )
    const nextClientThemes = normalizeThemesState(
      readStorage(STORAGE_KEYS.clientScreenThemes, null),
    )
    if (needsSecurityMigration(nextSettings)) {
      const migrated = migrateCollections({
        clients: nextClients,
        links: nextLinks,
        sessions: nextSessions,
        history: nextHistory,
        sessionPayloads: nextPayloads,
      })
      nextClients = migrated.clients
      nextLinks = migrated.links
      nextSessions = migrated.sessions
      nextHistory = migrated.history
      nextPayloads = migrated.sessionPayloads
      nextSettings = withSecuritySchema(nextSettings)
      writeStorage(STORAGE_KEYS.clients, nextClients)
      writeStorage(STORAGE_KEYS.links, nextLinks)
      writeStorage(STORAGE_KEYS.sessions, nextSessions)
      writeStorage(STORAGE_KEYS.history, nextHistory)
      writeStorage(STORAGE_KEYS.sessionPayloads, nextPayloads)
      writeStorage(STORAGE_KEYS.settings, nextSettings)
    }

    setUser(storedUser)
    setClients(nextClients)
    setLinks(nextLinks)
    setSessions(nextSessions)
    setHistory(nextHistory)
    setSessionPayloads(nextPayloads)
    setSettings(nextSettings)
    setBotoneraTemplates(nextBotonera)
    setClientScreenThemes(nextClientThemes)
    setActiveFolioIdState(readStorage(STORAGE_KEYS.activeFolio, null))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (user) writeStorage(STORAGE_KEYS.user, user)
    else localStorage.removeItem(STORAGE_KEYS.user)
  }, [user, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.clients, clients)
  }, [clients, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.links, links)
  }, [links, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.sessions, sessions)
  }, [sessions, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.history, history)
  }, [history, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.settings, settings)
  }, [settings, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.sessionPayloads, sessionPayloads)
  }, [sessionPayloads, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.botoneraTemplates, botoneraTemplates)
  }, [botoneraTemplates, ready])

  useEffect(() => {
    if (!ready) return
    writeStorage(STORAGE_KEYS.clientScreenThemes, clientScreenThemes)
  }, [clientScreenThemes, ready])

  useEffect(() => {
    if (!ready) return
    if (activeFolioId) writeStorage(STORAGE_KEYS.activeFolio, activeFolioId)
    else localStorage.removeItem(STORAGE_KEYS.activeFolio)
  }, [activeFolioId, ready])

  // Cross-tab sync: client replies / agent pushes in another tab
  useEffect(() => {
    if (!ready) return undefined
    const onStorage = (event) => {
      if (event.key === STORAGE_KEYS.sessionPayloads) {
        setSessionPayloads(readStorage(STORAGE_KEYS.sessionPayloads, {}))
      }
      if (event.key === STORAGE_KEYS.links) {
        setLinks(readStorage(STORAGE_KEYS.links, []))
      }
      if (event.key === STORAGE_KEYS.sessions) {
        setSessions(readStorage(STORAGE_KEYS.sessions, []))
      }
      if (event.key === STORAGE_KEYS.history) {
        setHistory(readStorage(STORAGE_KEYS.history, []))
      }
      if (event.key === STORAGE_KEYS.botoneraTemplates) {
        setBotoneraTemplates(
          normalizeTemplatesState(readStorage(STORAGE_KEYS.botoneraTemplates, null)),
        )
      }
      if (event.key === STORAGE_KEYS.clientScreenThemes) {
        setClientScreenThemes(
          normalizeThemesState(readStorage(STORAGE_KEYS.clientScreenThemes, null)),
        )
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [ready])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = useCallback((message, type = 'success', options = {}) => {
    if (!options.force && settingsRef.current.toasts === false) return
    setToast({ id: Date.now(), message, type })
  }, [])

  const deny = useCallback(
    (message) => {
      const entry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        evento: 'security_denied',
        cliente: userRef.current?.name || userRef.current?.email || '',
        banco: '',
        descripcion: message,
        estado: 'denied',
        actorId: userRef.current?.id || '',
        tenantId: userRef.current?.tenantId || TENANT_ID,
        folio: '',
      }
      setHistory((prev) => {
        const next = [entry, ...prev]
        writeStorage(STORAGE_KEYS.history, next)
        return next
      })
      showToast(message, 'error', { force: true })
    },
    [showToast],
  )

  const logEvent = useCallback((eventData = {}) => {
    const entry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      evento: eventData.evento ?? '',
      cliente: eventData.cliente ?? '',
      banco: eventData.banco ?? '',
      descripcion: eventData.descripcion ?? '',
      estado: eventData.estado ?? '',
      actorId: eventData.actorId ?? userRef.current?.id ?? '',
      tenantId: eventData.tenantId ?? userRef.current?.tenantId ?? TENANT_ID,
      folio: eventData.folio ?? '',
      ownerId: eventData.ownerId ?? userRef.current?.id ?? '',
      visibility: eventData.visibility ?? 'private',
    }

    setHistory((prev) => {
      const next = [entry, ...prev]
      writeStorage(STORAGE_KEYS.history, next)
      return next
    })

    return entry
  }, [])

  const setActiveFolioId = useCallback((id) => {
    setActiveFolioIdState(id || null)
  }, [])

  const login = useCallback(
    async (email, password) => {
      await apiDelay()
      const nextUser = findDemoUser(email, password)

      if (!nextUser) {
        try {
          logEvent({
            evento: 'login',
            cliente: String(email ?? '').trim() || 'desconocido',
            descripcion: 'Intento de acceso con credenciales inválidas',
            estado: 'error',
          })
        } catch {
          /* ignore */
        }
        showToast('Credenciales inválidas', 'error', { force: true })
        throw new Error('Credenciales inválidas')
      }

      setUser(nextUser)
      setActiveFolioIdState(null)
      try {
        logEvent({
          evento: 'login',
          cliente: nextUser.name,
          descripcion: `Inicio de sesión de ${nextUser.email} (${nextUser.role})`,
          estado: 'completado',
          actorId: nextUser.id,
          tenantId: nextUser.tenantId,
        })
      } catch {
        /* ignore */
      }
      showToast(`Sesión iniciada · ${nextUser.role === 'admin' ? 'Admin' : 'Agente'}`, 'success', {
        force: true,
      })
      return nextUser
    },
    [logEvent, showToast],
  )

  const logout = useCallback(async () => {
    await apiDelay()
    logEvent({
      evento: 'logout',
      cliente: user?.name || user?.email || '',
      descripcion: 'Cierre de sesión del panel',
      estado: 'completado',
    })
    setUser(null)
    setActiveFolioIdState(null)
    showToast('Sesión cerrada')
  }, [logEvent, showToast, user])

  const createAccessSession = useCallback(
    async ({ bankId, bankName, clientId, clientName, label } = {}) => {
      const current = userRef.current
      if (!current) throw new ForbiddenError('Usuario no autenticado')
      await apiDelay()
      const ids = createSessionIds()
      const createdAt = new Date().toISOString()
      const session = stampOwnership(current, {
        id: ids.id,
        folio: ids.folio,
        bankId,
        bankName,
        clientId: clientId || null,
        clientName: clientName || label || '',
        url: `${window.location.origin}/session/${ids.id}?casa=${bankId}&folio=${ids.folio}&banco=${encodeURIComponent(bankName || bankId)}`,
        status: 'active',
        createdAt,
        privateData: emptySessionPayload(),
      })
      const link = stampOwnership(current, {
        id: ids.id,
        folio: ids.folio,
        bankId,
        bankName,
        label: label || clientName || bankName || 'Sesión',
        url: session.url,
        status: 'activo',
        createdAt,
        expiresAt: null,
        clientScreen: 'welcome',
        paso: 'En Login',
      })

      setSessions((prev) => [session, ...prev])
      setLinks((prev) => [link, ...prev])
      setSessionPayloads((prev) => ({
        ...prev,
        [session.id]: { ...emptySessionPayload() },
      }))
      setActiveFolioIdState(session.id)
      logEvent({
        evento: 'enlace_generado',
        cliente: session.clientName,
        banco: bankName,
        descripcion: `Folio ${session.folio} / sesión ${session.id} creada`,
        estado: 'activo',
        folio: session.folio,
      })
      return session
    },
    [logEvent],
  )

  const updateSessionPayload = useCallback(
    async (sessionId, patch) => {
      const current = userRef.current
      const session = sessionsRef.current.find((item) => item.id === sessionId)
      try {
        assertCanAccess(current, session, 'write')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      const nextData = {
        ...emptySessionPayload(),
        ...(payloadsRef.current[sessionId] || session.privateData || {}),
        ...patch,
      }
      setSessionPayloads((prev) => {
        const next = { ...prev, [sessionId]: nextData }
        writeStorage(STORAGE_KEYS.sessionPayloads, next)
        return next
      })
      setSessions((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId ? { ...item, privateData: nextData } : item,
        )
        writeStorage(STORAGE_KEYS.sessions, next)
        return next
      })
      setLinks((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId
            ? {
                ...item,
                clientScreen: nextData.clientScreen || item.clientScreen || 'welcome',
                paso: nextData.paso || item.paso || '',
                agentMessage: nextData.agentMessage || item.agentMessage || '',
              }
            : item,
        )
        writeStorage(STORAGE_KEYS.links, next)
        return next
      })
      logEvent({
        evento: 'folio_actualizado',
        cliente: session.clientName || '',
        banco: session.bankName,
        descripcion: `Datos privados actualizados para folio ${session.folio}`,
        estado: 'activo',
        folio: session.folio,
      })
      return nextData
    },
    [deny, logEvent],
  )

  const submitClientReply = useCallback(
    async (sessionId, { screen, fields } = {}) => {
      await apiDelay()
      const link = linksRef.current.find((item) => item.id === sessionId)
      if (!link) {
        throw new Error('Sesión no encontrada')
      }
      if (link.status === 'revocado') {
        throw new Error('Este enlace fue revocado')
      }
      if (link.expiresAt && new Date(link.expiresAt).getTime() <= Date.now()) {
        throw new Error('Este enlace expiró')
      }

      const screenId = screen || link.clientScreen || 'welcome'
      const capturados = summarizeCapture(screenId, fields || {})
      const clientReply = {
        screen: screenId,
        fields: { ...(fields || {}) },
        at: new Date().toISOString(),
      }
      const prevPayload = {
        ...emptySessionPayload(),
        ...(payloadsRef.current[sessionId] || {}),
      }
      const nextData = {
        ...prevPayload,
        clientScreen: screenId === 'folio_acceso' ? 'welcome' : screenId,
        clientReply,
        capturados,
        folioVerified:
          screenId === 'folio_acceso' || Boolean(prevPayload.folioVerified) || Boolean(fields?.folioVerified),
        lastAction: `cliente_${screenId}`,
        actionLog: [
          {
            id: crypto.randomUUID(),
            action: `cliente_${screenId}`,
            at: clientReply.at,
            note: capturados,
          },
          ...(Array.isArray(prevPayload.actionLog) ? prevPayload.actionLog : []),
        ].slice(0, 40),
      }

      setSessionPayloads((prev) => {
        const next = { ...prev, [sessionId]: nextData }
        writeStorage(STORAGE_KEYS.sessionPayloads, next)
        return next
      })
      setSessions((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId ? { ...item, privateData: nextData } : item,
        )
        writeStorage(STORAGE_KEYS.sessions, next)
        return next
      })
      setLinks((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId
            ? {
                ...item,
                clientScreen: screenId,
                lastClientReplyAt: clientReply.at,
              }
            : item,
        )
        writeStorage(STORAGE_KEYS.links, next)
        return next
      })
      logEvent({
        evento: 'cliente_respuesta',
        cliente: link.label || '',
        banco: link.bankName || '',
        descripcion: capturados,
        estado: 'completado',
        folio: link.folio || '',
        actorId: 'cliente_publico',
        ownerId: link.ownerId,
        tenantId: link.tenantId,
      })
      return nextData
    },
    [logEvent],
  )

  const getPublicSessionPayload = useCallback((sessionId) => {
    // Prefer localStorage so the client tab sees agent pushes without sharing React state.
    const storedPayloads = readJsonStorage(PAYLOADS_KEY, {})
    if (storedPayloads?.[sessionId]) {
      return { ...emptySessionPayload(), ...storedPayloads[sessionId] }
    }
    const fromStore = payloadsRef.current[sessionId]
    if (fromStore) return { ...emptySessionPayload(), ...fromStore }
    const session = sessionsRef.current.find((item) => item.id === sessionId)
    if (session?.privateData) return { ...emptySessionPayload(), ...session.privateData }
    const storedLinks = readJsonStorage(LINKS_KEY, [])
    const link =
      (Array.isArray(storedLinks) ? storedLinks.find((item) => item.id === sessionId) : null) ||
      linksRef.current.find((item) => item.id === sessionId)
    if (link) {
      return {
        ...emptySessionPayload(),
        clientScreen: link.clientScreen || 'welcome',
        paso: link.paso || 'En Login',
        agentMessage: link.agentMessage || '',
      }
    }
    return emptySessionPayload()
  }, [])

  const finalizeSession = useCallback(
    async (sessionId) => {
      const current = userRef.current
      const session = sessions.find((item) => item.id === sessionId)
      try {
        assertCanAccess(current, session, 'write')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      const closedAt = new Date().toISOString()
      setSessions((prev) => prev.filter((item) => item.id !== sessionId))
      if (session.clientId) {
        setClients((prev) =>
          prev.map((client) =>
            client.id === session.clientId
              ? { ...client, status: 'finalizado', endedAt: closedAt }
              : client,
          ),
        )
      }
      setHistory((prev) => [
        stampOwnership(current, {
          ...session,
          status: 'completed',
          closedAt,
        }),
        ...prev,
      ])
      if (activeFolioId === sessionId) setActiveFolioIdState(null)
      setSessionPayloads((prev) => {
        const next = { ...prev }
        delete next[sessionId]
        return next
      })
      logEvent({
        evento: 'sesion_finalizada',
        cliente: session.clientName || '',
        banco: session.bankName,
        descripcion: `Sesión folio ${session.folio} finalizada`,
        estado: 'completado',
        folio: session.folio,
      })
    },
    [activeFolioId, deny, logEvent, sessions],
  )

  const moveSessionToHistory = useCallback(
    async (sessionId) => {
      const current = userRef.current
      const session = sessions.find((item) => item.id === sessionId)
      try {
        assertCanAccess(current, session, 'write')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      setSessions((prev) => prev.filter((item) => item.id !== sessionId))
      setHistory((prev) => [
        stampOwnership(current, {
          ...session,
          status: 'moved',
          closedAt: new Date().toISOString(),
        }),
        ...prev,
      ])
      if (activeFolioId === sessionId) setActiveFolioIdState(null)
      logEvent({
        evento: 'sesion_movida',
        cliente: session.clientName || '',
        banco: session.bankName,
        descripcion: `Sesión folio ${session.folio} movida al historial`,
        estado: 'movido',
        folio: session.folio,
      })
    },
    [activeFolioId, deny, logEvent, sessions],
  )

  const updateSettingsSecure = useCallback(
    async (patch) => {
      const current = userRef.current
      try {
        assertCanAccess(current, { tenantId: current?.tenantId }, 'manage_config')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      setSettings((prev) => ({ ...prev, ...patch, securitySchemaVersion: SECURITY_SCHEMA_VERSION }))
      logEvent({
        evento: 'config_actualizada',
        descripcion: `Configuración actualizada: ${Object.keys(patch).join(', ')}`,
        estado: 'completado',
      })
    },
    [deny, logEvent],
  )

  const updateBotoneraTemplates = useCallback(
    async (nextState) => {
      const current = userRef.current
      try {
        assertCanAccess(current, { tenantId: current?.tenantId }, 'manage_config')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      const normalized = normalizeTemplatesState(nextState)
      setBotoneraTemplates(normalized)
      writeStorage(STORAGE_KEYS.botoneraTemplates, normalized)
      logEvent({
        evento: 'botonera_actualizada',
        descripcion: `Plantilla activa: ${normalized.activeTemplateId} (${normalized.templates.length} plantillas)`,
        estado: 'completado',
      })
      return normalized
    },
    [deny, logEvent],
  )

  const activeBotoneraButtons = useMemo(
    () => getActiveButtons(botoneraTemplates),
    [botoneraTemplates],
  )

  const updateClientScreenThemes = useCallback(
    async (nextState) => {
      const current = userRef.current
      try {
        assertCanAccess(current, { tenantId: current?.tenantId }, 'manage_config')
      } catch (error) {
        deny(error.message)
        throw error
      }
      await apiDelay()
      const normalized = normalizeThemesState(nextState)
      setClientScreenThemes(normalized)
      writeStorage(STORAGE_KEYS.clientScreenThemes, normalized)
      logEvent({
        evento: 'tema_pantalla_actualizado',
        descripcion: `Temas de pantallas cliente actualizados (${normalized.activeScreenId})`,
        estado: 'completado',
      })
      return normalized
    },
    [deny, logEvent],
  )

  const myClients = useMemo(() => filterAccessible(user, clients), [user, clients])
  const myLinks = useMemo(() => filterAccessible(user, links), [user, links])
  const mySessions = useMemo(() => filterAccessible(user, sessions), [user, sessions])
  const myHistory = useMemo(() => filterAccessible(user, history), [user, history])
  const activeSessions = useMemo(
    () => mySessions.filter((session) => isActiveSession(session)),
    [mySessions],
  )
  const activeSession = useMemo(
    () => activeSessions.find((session) => session.id === activeFolioId) || null,
    [activeFolioId, activeSessions],
  )
  const activePrivateData = useMemo(() => {
    if (!activeSession || !user) return null
    return getPrivateDataForFolio(sessionPayloads, activeSession.id, user, activeSession)
  }, [activeSession, sessionPayloads, user])

  const value = useMemo(
    () => ({
      user,
      setUser,
      clients: myClients,
      setClients,
      links: myLinks,
      setLinks,
      sessions: mySessions,
      setSessions,
      history: myHistory,
      setHistory,
      allClients: clients,
      allLinks: links,
      allSessions: sessions,
      allHistory: history,
      myClients,
      myLinks,
      mySessions,
      myHistory,
      activeSessions,
      activeFolioId,
      setActiveFolioId,
      activeSession,
      activePrivateData,
      sessionPayloads,
      settings,
      setSettings,
      updateSettingsSecure,
      botoneraTemplates,
      updateBotoneraTemplates,
      activeBotoneraButtons,
      clientScreenThemes,
      updateClientScreenThemes,
      ready,
      isAuthenticated: Boolean(user),
      can: (permission) => can(user, permission),
      authorize: assertCanAccess,
      canAccess,
      apiDelay,
      login,
      logout,
      logEvent,
      showToast,
      createAccessSession,
      updateSessionPayload,
      submitClientReply,
      getPublicSessionPayload,
      finalizeSession,
      moveSessionToHistory,
      deny,
      DEMO_PASSWORD,
      DEMO_USERS,
    }),
    [
      user,
      myClients,
      myLinks,
      mySessions,
      myHistory,
      clients,
      links,
      sessions,
      history,
      activeSessions,
      activeFolioId,
      activeSession,
      activePrivateData,
      sessionPayloads,
      settings,
      botoneraTemplates,
      activeBotoneraButtons,
      clientScreenThemes,
      ready,
      login,
      logout,
      logEvent,
      showToast,
      createAccessSession,
      updateSessionPayload,
      submitClientReply,
      getPublicSessionPayload,
      finalizeSession,
      moveSessionToHistory,
      updateSettingsSecure,
      updateBotoneraTemplates,
      updateClientScreenThemes,
      setActiveFolioId,
      deny,
    ],
  )

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm">
          <div
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
              toast.type === 'error'
                ? 'border-red-500/40 bg-saas-card text-red-300'
                : 'border-saas-border bg-saas-card text-saas-text'
            }`}
          >
            <p className="flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-lg text-saas-muted transition-colors duration-150 hover:text-saas-text"
              aria-label="Cerrar notificación"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp debe usarse dentro de AppProvider')
  }
  return context
}
