import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Headset } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function AccesosActivos() {
  const { activeSessions, activeFolioId, setActiveFolioId, activeSession } = useApp()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [])

  const label = activeSession
    ? `Folio ${activeSession.folio || activeSession.id.slice(0, 8)} · ${activeSession.bankName || 'Sesión'}`
    : activeSessions.length
      ? `${activeSessions.length} acceso${activeSessions.length === 1 ? '' : 's'} activo${activeSessions.length === 1 ? '' : 's'}`
      : 'Sin accesos activos'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex max-w-[240px] items-center gap-2 rounded-lg border border-saas-border bg-saas-dark px-3 py-1.5 text-xs text-saas-text transition-colors duration-150 hover:border-saas-accent"
      >
        <Headset className="h-3.5 w-3.5 shrink-0 text-saas-accent" />
        <span className="truncate">{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-saas-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Accesos activos"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-lg border border-saas-border bg-saas-card shadow-lg"
        >
          <div className="border-b border-saas-border px-3 py-2">
            <p className="text-xs font-semibold text-saas-text">Accesos Activos</p>
            <p className="text-[11px] text-saas-muted">Sesiones privadas por folio · sin cruce entre usuarios</p>
          </div>
          <ul className="max-h-64 overflow-y-auto py-1">
            {activeSessions.length === 0 ? (
              <li className="px-3 py-3 text-xs text-saas-muted">No hay folios activos para tu usuario.</li>
            ) : (
              activeSessions.map((session) => {
                const selected = session.id === activeFolioId
                return (
                  <li key={session.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveFolioId(session.id)
                        setOpen(false)
                      }}
                      className={`flex w-full flex-col gap-0.5 px-3 py-2 text-left transition-colors duration-150 ${
                        selected ? 'bg-saas-accent/20 text-saas-text' : 'text-saas-muted hover:bg-saas-dark hover:text-saas-text'
                      }`}
                    >
                      <span className="text-xs font-medium text-saas-text">
                        Folio {session.folio || session.id.slice(0, 8)}
                      </span>
                      <span className="text-[11px]">
                        {session.bankName || 'Banco'}
                        {session.clientName ? ` · ${session.clientName}` : ''}
                      </span>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
          {activeFolioId ? (
            <div className="border-t border-saas-border p-2">
              <button
                type="button"
                onClick={() => {
                  setActiveFolioId(null)
                  setOpen(false)
                }}
                className="btn-ghost w-full px-2 py-1.5 text-xs"
              >
                Limpiar selección
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
