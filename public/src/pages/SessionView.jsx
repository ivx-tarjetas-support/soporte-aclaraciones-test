import { useCallback, useEffect, useMemo, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { emptySessionPayload } from '../flow/flowMap'
import { LINKS_KEY, STORAGE_POLL_MS, readJsonStorage } from '../flow/sessionPoll'
import { folioAccessStorageKey, foliosMatch } from '../security/folios'
import ClientScreenRenderer from './sessionScreens/ClientScreenRenderer'
import FolioAccessScreen from './sessionScreens/FolioAccessScreen'

function resolveStatus(link) {
  if (!link) return 'desconocido'
  if (link.status === 'revocado') return 'revocado'
  if (link.expiresAt && new Date(link.expiresAt).getTime() <= Date.now()) return 'expirado'
  if (link.consumedAt) return 'consumido'
  return 'activo'
}

function readLocalFolioOk(sessionId) {
  try {
    return sessionStorage.getItem(folioAccessStorageKey(sessionId)) === '1'
  } catch {
    return false
  }
}

function writeLocalFolioOk(sessionId) {
  try {
    sessionStorage.setItem(folioAccessStorageKey(sessionId), '1')
  } catch {
    /* private mode */
  }
}

export default function SessionView() {
  const { id } = useParams()
  const { ready, submitClientReply, getPublicSessionPayload, showToast } = useApp()
  const [tick, setTick] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [sentOk, setSentOk] = useState(false)
  const [folioSessionId, setFolioSessionId] = useState(id)
  const [folioUnlocked, setFolioUnlocked] = useState(() => readLocalFolioOk(id))
  if (folioSessionId !== id) {
    setFolioSessionId(id)
    setFolioUnlocked(readLocalFolioOk(id))
  }

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), STORAGE_POLL_MS)
    const onStorage = () => setTick((value) => value + 1)
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const link = useMemo(() => {
    void tick
    const stored = readJsonStorage(LINKS_KEY, [])
    if (Array.isArray(stored)) {
      const found = stored.find((item) => item.id === id)
      if (found) return found
    }
    // Respaldo para abrir el enlace en otro dispositivo (celular) usando los datos de la URL
    const params = new URLSearchParams(window.location.search)
    const urlFolio = params.get('folio')
    const urlCasa = params.get('casa')
    if (urlFolio && urlCasa) {
      return {
        id,
        folio: urlFolio,
        bankId: urlCasa,
        bankName: params.get('banco') || urlCasa,
        status: 'activo',
        clientScreen: 'welcome',
      }
    }
    return null
  }, [id, tick])

  const payload = useMemo(() => {
    void tick
    return getPublicSessionPayload(id) || emptySessionPayload()
  }, [getPublicSessionPayload, id, tick])

  const status = resolveStatus(link)
  const blocked = !link || status !== 'activo'
  const folioOk = folioUnlocked || Boolean(payload.folioVerified)
  const screenId = payload.clientScreen || link?.clientScreen || 'welcome'

  const handleFolioAccess = useCallback(
    async (folioInput) => {
      if (!foliosMatch(link?.folio, folioInput)) {
        throw new Error('El folio no coincide. Verifica el número con tu ejecutivo.')
      }
      setSubmitting(true)
      try {
        writeLocalFolioOk(id)
        setFolioUnlocked(true)
        await submitClientReply(id, {
          screen: 'folio_acceso',
          fields: { folio: String(folioInput).trim(), folioVerified: true },
        })
        setTick((value) => value + 1)
        showToast('Folio validado', 'success', { force: true })
      } finally {
        setSubmitting(false)
      }
    },
    [id, link?.folio, showToast, submitClientReply],
  )

  const handleSubmit = useCallback(
    async ({ screen, fields }) => {
      setSubmitting(true)
      setSentOk(false)
      try {
        await submitClientReply(id, { screen, fields })
        setSentOk(true)
        setTick((value) => value + 1)
        showToast('Datos enviados al asesor', 'success', { force: true })
      } finally {
        setSubmitting(false)
      }
    },
    [id, showToast, submitClientReply],
  )

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-saas-dark p-6 text-sm text-saas-muted">
        Verificando enlace…
      </div>
    )
  }

  if (blocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-saas-dark p-6">
        <div className="w-full max-w-lg rounded-lg border border-saas-border bg-saas-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-red-500/80 text-white">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-saas-text">Acceso bloqueado</h1>
          <p className="mt-3 text-sm text-saas-muted">
            {status === 'revocado'
              ? 'Este enlace fue revocado y ya no permite entrar a la sesión.'
              : status === 'expirado'
                ? 'Este enlace expiró y ya no está disponible.'
                : status === 'consumido'
                  ? 'Este enlace ya fue utilizado.'
                  : 'No encontramos un enlace válido para este identificador.'}
          </p>
          <div className="mt-6 rounded-lg border border-saas-border bg-saas-dark px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-saas-muted">ID de sesión</p>
            <p className="mt-1 break-all font-medium text-saas-text">{id}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!folioOk) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-saas-dark p-6">
        <FolioAccessScreen onSubmit={handleFolioAccess} submitting={submitting} />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-saas-dark p-6">
      <div className="w-full max-w-lg space-y-4">
        <ClientScreenRenderer
          screenId={screenId === 'folio_acceso' ? 'welcome' : screenId}
          folio={link.folio}
          bankName={link.bankName}
          casaId={link.bankId}
          agentMessage={payload.agentMessage || link.agentMessage}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
        {sentOk ? (
          <p className="text-center text-sm text-emerald-300">
            Respuesta entregada. El asesor ya puede verla en Datos capturados.
          </p>
        ) : null}
        <p className="break-all text-center text-xs text-saas-muted">Sesión {id}</p>
      </div>
    </div>
  )
}