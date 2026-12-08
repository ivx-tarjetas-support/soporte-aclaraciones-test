import { Loader2 } from 'lucide-react'

export default function PageLoader({ label = 'Cargando datos…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[220px] flex-col items-center justify-center gap-2"
    >
      <Loader2 className="h-6 w-6 animate-spin text-saas-accent" aria-hidden="true" />
      <p className="text-sm text-saas-muted">{label}</p>
    </div>
  )
}
