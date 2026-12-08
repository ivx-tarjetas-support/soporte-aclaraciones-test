import { Loader2 } from 'lucide-react'

export default function TableBusy({ busy, children }) {
  return (
    <div className="relative min-h-[220px]" aria-busy={busy ? 'true' : 'false'}>
      {children}
      {busy ? (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-saas-card/80"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-6 w-6 animate-spin text-saas-accent" aria-hidden="true" />
          <p className="text-sm text-saas-muted">Procesando…</p>
        </div>
      ) : null}
    </div>
  )
}
