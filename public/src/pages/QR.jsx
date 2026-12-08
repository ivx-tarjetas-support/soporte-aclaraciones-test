import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { Camera, CameraOff, Loader2, QrCode, ScanLine } from 'lucide-react'
import { apiDelay, useApp } from '../context/AppContext'
import { stampOwnership } from '../security/authorize'
import { createSessionIds } from '../security/folios'
import TableBusy from '../components/TableBusy'
import EmptyState from '../components/EmptyState'
import PageLoader from '../components/PageLoader'

const READER_ID = 'qr-reader'

function parseFolio(raw) {
  const value = String(raw || '').trim()
  if (!value) return createSessionIds().id

  try {
    const url = new URL(value)
    const parts = url.pathname.split('/').filter(Boolean)
    const sessionAt = parts.indexOf('session')
    if (sessionAt >= 0 && parts[sessionAt + 1]) return parts[sessionAt + 1]
    if (parts[0] === 'l' && parts.length >= 3) return parts[parts.length - 1]
    if (parts.length) return parts[parts.length - 1]
  } catch {
    /* texto plano */
  }

  const compact = value.replace(/[^a-zA-Z0-9]/g, '')
  if (compact.length >= 6) return compact.slice(0, 16)
  return createSessionIds().id
}

function cameraMessage(error) {
  const text = String(error?.message || error || '')
  const lower = text.toLowerCase()
  if (lower.includes('notallowed') || lower.includes('permission') || lower.includes('denied')) {
    return 'Permiso de cámara denegado. Actívalo en el navegador o usa Simular Escaneo.'
  }
  if (lower.includes('notfound') || lower.includes('no camera') || lower.includes('requested device not found')) {
    return 'No se detectó ninguna cámara en este dispositivo.'
  }
  if (lower.includes('notreadable') || lower.includes('trackstart')) {
    return 'La cámara está ocupada por otra aplicación.'
  }
  return text || 'No se pudo iniciar el escáner de cámara.'
}

function formatStamp(iso) {
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function QR() {
  const { user, history, setSessions, setLinks, logEvent, showToast, setActiveFolioId } = useApp()
  const scannerRef = useRef(null)
  const registerRef = useRef(null)
  const lastScanRef = useRef({ folio: '', at: 0 })
  const [loading, setLoading] = useState(true)
  const [cameraStatus, setCameraStatus] = useState('idle')
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)
  const [cameraNonce, setCameraNonce] = useState(0)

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

  const registerScan = useCallback(
    async (raw, origen) => {
      const ids = origen === 'demo' ? createSessionIds() : { id: parseFolio(raw), folio: createSessionIds().folio }
      const sessionKey = ids.id
      const now = Date.now()
      if (
        lastScanRef.current.folio === sessionKey &&
        now - lastScanRef.current.at < 2500
      ) {
        return
      }
      lastScanRef.current = { folio: sessionKey, at: now }

      setBusy(true)
      try {
        await apiDelay()
        const createdAt = new Date().toISOString()
        const session = stampOwnership(user, {
          id: sessionKey,
          folio: ids.folio,
          bankId: 'qr',
          bankName: 'QR',
          url: `${window.location.origin}/session/${sessionKey}`,
          status: 'active',
          source: origen,
          createdAt,
          privateData: {
            celular: '',
            paso: 'En Login',
            capturados: 'Sin credenciales aún',
          },
        })
        const link = stampOwnership(user, {
          id: sessionKey,
          folio: ids.folio,
          bankId: 'qr',
          bankName: 'QR',
          label: `QR ${ids.folio}`,
          url: session.url,
          status: 'activo',
          createdAt,
          expiresAt: null,
        })

        setSessions((prev) => {
          if (prev.some((item) => item.id === sessionKey && item.status === 'active')) return prev
          return [session, ...prev]
        })
        setLinks((prev) => {
          if (prev.some((item) => item.id === sessionKey)) return prev
          return [link, ...prev]
        })
        setActiveFolioId(sessionKey)

        logEvent({
          evento: 'qr_escaneado',
          cliente: ids.folio,
          banco: 'QR',
          descripcion: `Folio ${ids.folio} registrado (${origen === 'demo' ? 'simulación' : 'cámara'})`,
          estado: 'activo',
          folio: ids.folio,
        })
        showToast(`Sesión QR · folio ${ids.folio}`)
      } finally {
        setBusy(false)
      }
    },
    [logEvent, setActiveFolioId, setLinks, setSessions, showToast, user],
  )

  registerRef.current = registerScan

  useEffect(() => {
    let cancelled = false
    const scanner = new Html5Qrcode(READER_ID)
    scannerRef.current = scanner
    setCameraError('')
    setCameraStatus('starting')

    const release = async () => {
      try {
        const state = scanner.getState()
        if (
          state === Html5QrcodeScannerState.SCANNING ||
          state === Html5QrcodeScannerState.PAUSED
        ) {
          await scanner.stop()
        }
      } catch {
        /* ya detenido */
      }
    }

    const start = async () => {
      try {
        const cameras = await Html5Qrcode.getCameras()
        if (cancelled) return
        if (!cameras?.length) {
          setCameraStatus('error')
          setCameraError('No se detectó ninguna cámara en este dispositivo.')
          return
        }

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 8, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            registerRef.current?.(decodedText, 'camara')
          },
          () => {},
        )

        if (cancelled) {
          await release()
          return
        }
        setCameraStatus('running')
      } catch (error) {
        if (cancelled) return
        setCameraStatus('error')
        setCameraError(cameraMessage(error))
      }
    }

    start()

    return () => {
      cancelled = true
      release()
      if (scannerRef.current === scanner) scannerRef.current = null
    }
  }, [cameraNonce])

  const recentScans = useMemo(
    () => history.filter((item) => item.evento === 'qr_escaneado').slice(0, 5),
    [history],
  )

  const handleSimulate = () => {
    registerScan('', 'demo')
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">QR</h2>
        <p className="mt-1 text-sm text-saas-muted">
          Escanea un código para abrir una sesión activa o simula un folio de demostración.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="rounded-lg border border-saas-border bg-saas-card p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <ScanLine className="h-4 w-4 text-saas-accent" />
              Escáner en vivo
            </div>
            <span
              className={`rounded-lg border px-2 py-1 text-xs ${
                cameraStatus === 'running'
                  ? 'border-saas-accent/40 text-saas-accent'
                  : cameraStatus === 'error'
                    ? 'border-red-500/30 text-red-300'
                    : 'border-saas-border text-saas-muted'
              }`}
            >
              {cameraStatus === 'running'
                ? 'Cámara activa'
                : cameraStatus === 'starting'
                  ? 'Solicitando permiso…'
                  : cameraStatus === 'error'
                    ? 'Sin cámara'
                    : 'En espera'}
            </span>
          </div>

          <div className="relative overflow-hidden rounded-lg border border-saas-border bg-saas-dark">
            <div id={READER_ID} className="qr-reader min-h-[240px]" />
            {cameraStatus !== 'running' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-saas-dark/90 p-6 text-center">
                {cameraStatus === 'starting' ? (
                  <Loader2 className="h-7 w-7 animate-spin text-saas-accent" />
                ) : cameraStatus === 'error' ? (
                  <CameraOff className="h-7 w-7 text-red-300" />
                ) : (
                  <Camera className="h-7 w-7 text-saas-muted" />
                )}
                <p className="text-sm text-saas-muted">
                  {cameraError || 'Preparando el acceso a la cámara…'}
                </p>
              </div>
            ) : null}
          </div>

          {cameraError ? (
            <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {cameraError}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCameraNonce((value) => value + 1)}
              disabled={cameraStatus === 'starting'}
              className="btn-ghost"
            >
              <Camera className="h-4 w-4" />
              Reintentar cámara
            </button>
            <button
              type="button"
              onClick={handleSimulate}
              disabled={busy}
              className="btn-primary"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
              Simular Escaneo
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-saas-border bg-saas-card p-4">
          <h3 className="text-sm font-medium">Cómo funciona</h3>
          <p className="mt-2 text-sm text-saas-muted">
            Un QR válido (o una simulación) crea una sesión activa, deja el evento en el historial y
            confirma con un toast.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-saas-muted">
            <li>Permiso de cámara requerido para el modo real.</li>
            <li>El folio se toma del código o se genera al azar en demo.</li>
            <li>La sesión aparece de inmediato en el Dashboard.</li>
          </ul>
        </div>
      </div>

      <div className="rounded-lg border border-saas-border bg-saas-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium">Historial reciente</h3>
          <p className="text-xs text-saas-muted">Últimos 5 escaneos</p>
        </div>
        <TableBusy busy={busy}>
          {loading ? (
            <PageLoader />
          ) : recentScans.length === 0 ? (
            <EmptyState
              icon={QrCode}
              title="Aún no hay escaneos"
              description="Usa la cámara o Simular Escaneo para registrar el primer folio."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-saas-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Folio</th>
                    <th className="px-3 py-2 font-medium">Origen</th>
                    <th className="px-3 py-2 font-medium">Estado</th>
                    <th className="px-3 py-2 font-medium">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {recentScans.map((item) => (
                    <tr key={item.id} className="table-row">
                      <td className="px-3 py-2.5 font-medium">{item.cliente || '—'}</td>
                      <td className="px-3 py-2.5 text-saas-muted">
                        {item.descripcion?.includes('simulación') ? 'Demo' : 'Cámara'}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-lg border border-saas-accent/40 px-2 py-0.5 text-xs text-saas-accent">
                          {item.estado || 'activo'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-saas-muted">{formatStamp(item.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TableBusy>
      </div>
    </section>
  )
}
